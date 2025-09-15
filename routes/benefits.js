const express = require('express');
const Benefit = require('../models/Benefit');
const User = require('../models/User');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const { 
  checkEligibility, 
  getAllEligibleBenefits, 
  updateBenefitRules, 
  getBenefitRules, 
  getAllBenefitRules,
  BENEFIT_TYPES 
} = require('../utils/benefitEngine');
const { sendEmailNotification, NOTIFICATION_TYPES } = require('../utils/notifications');

const router = express.Router();

// Get current user's benefits
router.get('/my-benefits', authenticateToken, async (req, res) => {
  try {
    const benefits = await Benefit.find({ userId: req.user.userId })
      .populate('teamId', 'name')
      .sort({ createdAt: -1 });

    res.json({ benefits });
  } catch (error) {
    console.error('Fetch benefits error:', error);
    res.status(500).json({ error: 'Failed to fetch benefits', details: error.message });
  }
});

// Get team benefits (Team Leaders and Admins)
router.get('/team-benefits', authenticateToken, authorizeRoles(['team-leader', 'admin']), async (req, res) => {
  try {
    const { status, type, page = 1, limit = 10 } = req.query;
    
    const query = {};
    if (req.user.role === 'team-leader') {
      query.teamId = req.user.teamId;
    }
    if (status) query.status = status;
    if (type) query.type = type;

    const benefits = await Benefit.find(query)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('userId', 'firstName lastName email')
      .populate('teamId', 'name');

    const total = await Benefit.countDocuments(query);

    res.json({
      benefits,
      pagination: {
        currentPage: page * 1,
        totalPages: Math.ceil(total / limit),
        totalBenefits: total,
        hasNext: page * 1 < Math.ceil(total / limit),
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error('Fetch team benefits error:', error);
    res.status(500).json({ error: 'Failed to fetch team benefits', details: error.message });
  }
});

// Check eligibility for a specific benefit type
router.get('/check-eligibility/:benefitType', authenticateToken, async (req, res) => {
  try {
    const { benefitType } = req.params;
    
    if (!Object.values(BENEFIT_TYPES).includes(benefitType)) {
      return res.status(400).json({ error: 'Invalid benefit type' });
    }

    const eligibility = await checkEligibility(req.user.userId, benefitType);

    res.json({
      benefitType,
      eligibility
    });
  } catch (error) {
    console.error('Check eligibility error:', error);
    res.status(500).json({ error: 'Failed to check eligibility', details: error.message });
  }
});

// Get all eligible benefits for current user
router.get('/eligible', authenticateToken, async (req, res) => {
  try {
    const eligibleBenefits = await getAllEligibleBenefits(req.user.userId);

    res.json({
      eligibleBenefits,
      totalEligible: eligibleBenefits.length
    });
  } catch (error) {
    console.error('Get eligible benefits error:', error);
    res.status(500).json({ error: 'Failed to get eligible benefits', details: error.message });
  }
});

// Apply for a benefit
router.post('/apply/:benefitType', authenticateToken, async (req, res) => {
  try {
    const { benefitType } = req.params;
    const { amount, notes } = req.body;
    
    if (!Object.values(BENEFIT_TYPES).includes(benefitType)) {
      return res.status(400).json({ error: 'Invalid benefit type' });
    }

    // Check eligibility first
    const eligibility = await checkEligibility(req.user.userId, benefitType);
    
    if (!eligibility.isEligible) {
      return res.status(400).json({ 
        error: 'Not eligible for this benefit',
        reasons: eligibility.reasons
      });
    }

    // Check if user already has a pending application for this benefit type
    const existingApplication = await Benefit.findOne({
      userId: req.user.userId,
      type: benefitType,
      status: { $in: ['pending', 'approved'] }
    });

    if (existingApplication) {
      return res.status(400).json({ 
        error: 'You already have a pending or approved application for this benefit type' 
      });
    }

    // Create new benefit application
    const benefit = new Benefit({
      userId: req.user.userId,
      teamId: req.user.teamId,
      type: benefitType,
      status: 'pending',
      requestedAmount: amount || eligibility.benefitAmount,
      notes: notes || '',
      eligibilityData: eligibility
    });

    await benefit.save();

    await benefit.populate('userId', 'firstName lastName email');
    await benefit.populate('teamId', 'name');

    res.status(201).json({
      message: 'Benefit application submitted successfully',
      benefit
    });
  } catch (error) {
    console.error('Benefit application error:', error);
    res.status(500).json({ error: 'Failed to apply for benefit', details: error.message });
  }
});

// Approve benefit (Admin only)
router.put('/:benefitId/approve', authenticateToken, authorizeRoles(['admin']), async (req, res) => {
  try {
    const { approvedAmount, terms, notes } = req.body;
    
    const benefit = await Benefit.findById(req.params.benefitId);
    if (!benefit) {
      return res.status(404).json({ error: 'Benefit not found' });
    }

    if (benefit.status !== 'pending') {
      return res.status(400).json({ error: 'Benefit must be pending to approve' });
    }

    // Update benefit status
    benefit.status = 'approved';
    benefit.approvedBy = req.user.userId;
    benefit.approvedAt = new Date();
    benefit.approvedAmount = approvedAmount || benefit.requestedAmount;
    benefit.terms = terms || '';
    benefit.adminNotes = notes || '';

    await benefit.save();

    await benefit.populate('userId', 'firstName lastName email');
    await benefit.populate('teamId', 'name');

    // Send notification to user
    try {
      await sendEmailNotification(benefit.userId._id, NOTIFICATION_TYPES.BENEFIT_ELIGIBLE, {
        benefitType: benefit.type,
        description: `Your ${benefit.type} application has been approved for $${benefit.approvedAmount}`,
        amount: benefit.approvedAmount
      });
    } catch (notificationError) {
      console.error('Notification error:', notificationError);
    }

    res.json({
      message: 'Benefit approved successfully',
      benefit
    });
  } catch (error) {
    console.error('Benefit approval error:', error);
    res.status(500).json({ error: 'Failed to approve benefit', details: error.message });
  }
});

// Reject benefit (Admin only)
router.put('/:benefitId/reject', authenticateToken, authorizeRoles(['admin']), async (req, res) => {
  try {
    const { reason, notes } = req.body;
    
    const benefit = await Benefit.findById(req.params.benefitId);
    if (!benefit) {
      return res.status(404).json({ error: 'Benefit not found' });
    }

    if (benefit.status !== 'pending') {
      return res.status(400).json({ error: 'Benefit must be pending to reject' });
    }

    // Update benefit status
    benefit.status = 'rejected';
    benefit.rejectedBy = req.user.userId;
    benefit.rejectedAt = new Date();
    benefit.rejectionReason = reason || 'Not eligible';
    benefit.adminNotes = notes || '';

    await benefit.save();

    await benefit.populate('userId', 'firstName lastName email');
    await benefit.populate('teamId', 'name');

    res.json({
      message: 'Benefit rejected successfully',
      benefit
    });
  } catch (error) {
    console.error('Benefit rejection error:', error);
    res.status(500).json({ error: 'Failed to reject benefit', details: error.message });
  }
});

// Get benefit statistics
router.get('/stats/overview', authenticateToken, async (req, res) => {
  try {
    let query = {};
    
    if (req.user.role === 'gig-worker') {
      query.userId = req.user.userId;
    } else if (req.user.role === 'team-leader') {
      query.teamId = req.user.teamId;
    }

    const stats = await Benefit.aggregate([
      { $match: query },
      {
        $group: {
          _id: { status: '$status', type: '$type' },
          count: { $sum: 1 },
          totalAmount: { $sum: '$approvedAmount' }
        }
      }
    ]);

    const totalBenefits = await Benefit.countDocuments(query);
    const pendingBenefits = await Benefit.countDocuments({ ...query, status: 'pending' });
    const approvedBenefits = await Benefit.countDocuments({ ...query, status: 'approved' });
    const rejectedBenefits = await Benefit.countDocuments({ ...query, status: 'rejected' });

    // Group by benefit type
    const byType = await Benefit.aggregate([
      { $match: query },
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 },
          pending: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
          approved: { $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] } },
          rejected: { $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] } },
          totalAmount: { $sum: '$approvedAmount' }
        }
      }
    ]);

    res.json({
      totalBenefits,
      pendingBenefits,
      approvedBenefits,
      rejectedBenefits,
      breakdown: stats,
      byType
    });
  } catch (error) {
    console.error('Benefit stats error:', error);
    res.status(500).json({ error: 'Failed to fetch benefit statistics', details: error.message });
  }
});

// Get benefit rules (Admin only)
router.get('/rules', authenticateToken, authorizeRoles(['admin']), async (req, res) => {
  try {
    const rules = getAllBenefitRules();
    res.json({ rules });
  } catch (error) {
    console.error('Get benefit rules error:', error);
    res.status(500).json({ error: 'Failed to fetch benefit rules', details: error.message });
  }
});

// Update benefit rules (Admin only)
router.put('/rules/:benefitType', authenticateToken, authorizeRoles(['admin']), async (req, res) => {
  try {
    const { benefitType } = req.params;
    const newRules = req.body;
    
    if (!Object.values(BENEFIT_TYPES).includes(benefitType)) {
      return res.status(400).json({ error: 'Invalid benefit type' });
    }

    const success = updateBenefitRules(benefitType, newRules);
    
    if (!success) {
      return res.status(400).json({ error: 'Failed to update benefit rules' });
    }

    res.json({
      message: 'Benefit rules updated successfully',
      benefitType,
      rules: getBenefitRules(benefitType)
    });
  } catch (error) {
    console.error('Update benefit rules error:', error);
    res.status(500).json({ error: 'Failed to update benefit rules', details: error.message });
  }
});

// Get specific benefit
router.get('/:benefitId', authenticateToken, async (req, res) => {
  try {
    const benefit = await Benefit.findById(req.params.benefitId)
      .populate('userId', 'firstName lastName email')
      .populate('teamId', 'name')
      .populate('approvedBy', 'firstName lastName')
      .populate('rejectedBy', 'firstName lastName');

    if (!benefit) {
      return res.status(404).json({ error: 'Benefit not found' });
    }

    // Check access permissions
    if (req.user.role === 'gig-worker' && benefit.userId._id.toString() !== req.user.userId.toString()) {
      return res.status(403).json({ error: 'Access denied to this benefit' });
    }

    if (req.user.role === 'team-leader' && benefit.teamId._id.toString() !== req.user.teamId.toString()) {
      return res.status(403).json({ error: 'Access denied to this benefit' });
    }

    res.json({ benefit });
  } catch (error) {
    console.error('Fetch benefit error:', error);
    res.status(500).json({ error: 'Failed to fetch benefit', details: error.message });
  }
});

// Cancel benefit application (User can cancel pending applications)
router.put('/:benefitId/cancel', authenticateToken, async (req, res) => {
  try {
    const benefit = await Benefit.findById(req.params.benefitId);
    if (!benefit) {
      return res.status(404).json({ error: 'Benefit not found' });
    }

    // Check permissions
    if (req.user.role === 'gig-worker' && benefit.userId.toString() !== req.user.userId.toString()) {
      return res.status(403).json({ error: 'Access denied to this benefit' });
    }

    if (benefit.status !== 'pending') {
      return res.status(400).json({ error: 'Only pending applications can be cancelled' });
    }

    benefit.status = 'cancelled';
    benefit.cancelledAt = new Date();
    await benefit.save();

    res.json({
      message: 'Benefit application cancelled successfully',
      benefit
    });
  } catch (error) {
    console.error('Cancel benefit error:', error);
    res.status(500).json({ error: 'Failed to cancel benefit', details: error.message });
  }
});

module.exports = router;