const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const User = require('../models/User');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = 'uploads/kyc';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: function (req, file, cb) {
    const allowedTypes = /jpeg|jpg|png|pdf|doc|docx/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only images and documents are allowed'));
    }
  }
});

// @route   POST /api/kyc/register-gig-worker
// @desc    Register a new gig worker with KYC
// @access  Team Leader, Admin
router.post('/register-gig-worker', authenticateToken, upload.fields([
  { name: 'idProof', maxCount: 1 },
  { name: 'addressProof', maxCount: 1 },
  { name: 'photograph', maxCount: 1 },
  { name: 'certificates', maxCount: 5 },
  { name: 'bankDetails', maxCount: 1 }
]), async (req, res) => {
  try {
    // Check if user has permission to register gig workers
    if (!['team-leader', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied. Team Leader or Admin role required.' });
    }

    const {
      email,
      password,
      firstName,
      lastName,
      phone,
      address,
      governmentId,
      skills,
      assignedRole,
      bankDetails
    } = req.body;

    // Validate required fields
    if (!email || !password || !firstName || !lastName || !phone || !assignedRole) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'User with this email already exists' });
    }

    // Parse JSON fields
    let parsedAddress, parsedGovernmentId, parsedSkills, parsedBankDetails;
    try {
      parsedAddress = address ? JSON.parse(address) : {};
      parsedGovernmentId = governmentId ? JSON.parse(governmentId) : {};
      parsedSkills = skills ? JSON.parse(skills) : [];
      parsedBankDetails = bankDetails ? JSON.parse(bankDetails) : {};
    } catch (parseError) {
      return res.status(400).json({ error: 'Invalid JSON format for complex fields' });
    }

    // Process uploaded files
    const documents = [];
    if (req.files) {
      Object.keys(req.files).forEach(fieldName => {
        const files = Array.isArray(req.files[fieldName]) ? req.files[fieldName] : [req.files[fieldName]];
        files.forEach(file => {
          const docType = fieldName === 'idProof' ? 'id-proof' :
                         fieldName === 'addressProof' ? 'address-proof' :
                         fieldName === 'photograph' ? 'photograph' :
                         fieldName === 'certificates' ? 'certificate' :
                         fieldName === 'bankDetails' ? 'bank-details' : 'other';

          documents.push({
            type: docType,
            filename: file.filename,
            originalName: file.originalname,
            mimeType: file.mimetype,
            size: file.size,
            url: `/uploads/kyc/${file.filename}`,
            verified: false
          });
        });
      });
    }

    // Create new gig worker
    const gigWorker = new User({
      email,
      password,
      firstName,
      lastName,
      phone,
      role: 'gig-worker',
      address: parsedAddress,
      governmentId: parsedGovernmentId,
      skills: parsedSkills,
      assignedRole,
      bankDetails: parsedBankDetails,
      documents,
      kycStatus: 'pending',
      status: 'active'
    });

    // Validate KYC completeness
    const kycValidation = gigWorker.validateKYC();
    if (!kycValidation.isValid) {
      gigWorker.kycStatus = 'incomplete';
    }

    await gigWorker.save();

    // If registered by team leader, assign to their team
    if (req.user.role === 'team-leader' && req.user.teamId) {
      gigWorker.teamId = req.user.teamId;
      await gigWorker.save();
    }

    res.status(201).json({
      message: 'Gig worker registered successfully',
      user: {
        id: gigWorker._id,
        email: gigWorker.email,
        name: gigWorker.getFullName(),
        kycStatus: gigWorker.kycStatus,
        kycCompletionPercentage: gigWorker.kycCompletionPercentage
      }
    });
  } catch (error) {
    console.error('Error registering gig worker:', error);
    res.status(500).json({ error: 'Server error while registering gig worker' });
  }
});

// @route   PUT /api/kyc/update-profile
// @desc    Update gig worker KYC profile
// @access  Gig Worker (own profile), Team Leader, Admin
router.put('/update-profile', authenticateToken, upload.fields([
  { name: 'idProof', maxCount: 1 },
  { name: 'addressProof', maxCount: 1 },
  { name: 'photograph', maxCount: 1 },
  { name: 'certificates', maxCount: 5 },
  { name: 'bankDetails', maxCount: 1 }
]), async (req, res) => {
  try {
    const userId = req.body.userId || req.user._id;
    
    // Check permissions
    if (req.user.role === 'gig-worker' && userId !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied. You can only update your own profile.' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Update basic fields
    const updateFields = ['firstName', 'lastName', 'phone', 'assignedRole'];
    updateFields.forEach(field => {
      if (req.body[field]) {
        user[field] = req.body[field];
      }
    });

    // Update complex fields
    if (req.body.address) {
      try {
        user.address = JSON.parse(req.body.address);
      } catch (error) {
        return res.status(400).json({ error: 'Invalid address format' });
      }
    }

    if (req.body.governmentId) {
      try {
        user.governmentId = JSON.parse(req.body.governmentId);
      } catch (error) {
        return res.status(400).json({ error: 'Invalid government ID format' });
      }
    }

    if (req.body.skills) {
      try {
        user.skills = JSON.parse(req.body.skills);
      } catch (error) {
        return res.status(400).json({ error: 'Invalid skills format' });
      }
    }

    if (req.body.bankDetails) {
      try {
        user.bankDetails = JSON.parse(req.body.bankDetails);
      } catch (error) {
        return res.status(400).json({ error: 'Invalid bank details format' });
      }
    }

    // Process uploaded files
    if (req.files) {
      Object.keys(req.files).forEach(fieldName => {
        const files = Array.isArray(req.files[fieldName]) ? req.files[fieldName] : [req.files[fieldName]];
        files.forEach(file => {
          const docType = fieldName === 'idProof' ? 'id-proof' :
                         fieldName === 'addressProof' ? 'address-proof' :
                         fieldName === 'photograph' ? 'photograph' :
                         fieldName === 'certificates' ? 'certificate' :
                         fieldName === 'bankDetails' ? 'bank-details' : 'other';

          user.documents.push({
            type: docType,
            filename: file.filename,
            originalName: file.originalname,
            mimeType: file.mimetype,
            size: file.size,
            url: `/uploads/kyc/${file.filename}`,
            verified: false
          });
        });
      });
    }

    // Validate KYC completeness
    const kycValidation = user.validateKYC();
    if (kycValidation.isValid) {
      user.kycStatus = 'pending'; // Ready for verification
    } else {
      user.kycStatus = 'incomplete';
    }

    await user.save();

    res.json({
      message: 'Profile updated successfully',
      user: {
        id: user._id,
        email: user.email,
        name: user.getFullName(),
        kycStatus: user.kycStatus,
        kycCompletionPercentage: user.kycCompletionPercentage,
        missingFields: kycValidation.missingFields
      }
    });
  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({ error: 'Server error while updating profile' });
  }
});

// @route   GET /api/kyc/status/:userId
// @desc    Get KYC status for a user
// @access  User (own status), Team Leader, Admin
router.get('/status/:userId', authenticateToken, async (req, res) => {
  try {
    const userId = req.params.userId;
    
    // Check permissions
    if (req.user.role === 'gig-worker' && userId !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied. You can only view your own KYC status.' });
    }

    const user = await User.findById(userId).select('firstName lastName email kycStatus documents kycCompletionPercentage kycRejectionReason');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const kycValidation = user.validateKYC();

    res.json({
      user: {
        id: user._id,
        name: user.getFullName(),
        email: user.email,
        kycStatus: user.kycStatus,
        kycCompletionPercentage: user.kycCompletionPercentage,
        kycRejectionReason: user.kycRejectionReason,
        missingFields: kycValidation.missingFields,
        documents: user.documents
      }
    });
  } catch (error) {
    console.error('Error fetching KYC status:', error);
    res.status(500).json({ error: 'Server error while fetching KYC status' });
  }
});

// @route   POST /api/kyc/verify/:userId
// @desc    Verify or reject KYC
// @access  Admin, Team Leader
router.post('/verify/:userId', authenticateToken, async (req, res) => {
  try {
    // Check permissions
    if (!['admin', 'team-leader'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied. Admin or Team Leader role required.' });
    }

    const { status, reason } = req.body;
    if (!['verified', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status. Must be verified or rejected.' });
    }

    const user = await User.findById(req.params.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    user.kycStatus = status;
    if (status === 'rejected') {
      user.kycRejectionReason = reason;
    } else {
      user.kycRejectionReason = undefined;
    }

    await user.save();

    res.json({
      message: `KYC ${status} successfully`,
      user: {
        id: user._id,
        name: user.getFullName(),
        email: user.email,
        kycStatus: user.kycStatus,
        kycRejectionReason: user.kycRejectionReason
      }
    });
  } catch (error) {
    console.error('Error verifying KYC:', error);
    res.status(500).json({ error: 'Server error while verifying KYC' });
  }
});

// @route   GET /api/kyc/pending
// @desc    Get all pending KYC verifications
// @access  Admin, Team Leader
router.get('/pending', authenticateToken, async (req, res) => {
  try {
    // Check permissions
    if (!['admin', 'team-leader'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied. Admin or Team Leader role required.' });
    }

    let query = { kycStatus: 'pending', role: 'gig-worker' };
    
    // Team leaders can only see their team members
    if (req.user.role === 'team-leader') {
      query.teamId = req.user.teamId;
    }

    const pendingUsers = await User.find(query)
      .select('firstName lastName email phone kycCompletionPercentage documents createdAt')
      .sort({ createdAt: -1 });

    res.json(pendingUsers);
  } catch (error) {
    console.error('Error fetching pending KYC:', error);
    res.status(500).json({ error: 'Server error while fetching pending KYC' });
  }
});

module.exports = router;

