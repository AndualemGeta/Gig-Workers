const express = require('express');
const Score = require('../models/Score');
const User = require('../models/User');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// Get current user's score
router.get('/my-score', authenticateToken, async (req, res) => {
  try {
    let score = await Score.findOne({ workerId: req.user.userId });
    
    if (!score) {
      // Create default score if none exists
      score = new Score({
        workerId: req.user.userId,
        teamId: req.user.teamId,
        currentScore: 50
      });
      await score.save();
    }

    await score.populate('workerId', 'firstName lastName email');
    await score.populate('teamId', 'name');

    res.json({ score });
  } catch (error) {
    console.error('Fetch score error:', error);
    res.status(500).json({ error: 'Failed to fetch score', details: error.message });
  }
});

// Get team scores (Team Leaders and Admins)
router.get('/team-scores', authenticateToken, authorizeRoles(['team-leader', 'admin']), async (req, res) => {
  try {
    const { page = 1, limit = 10, sortBy = 'currentScore', sortOrder = 'desc' } = req.query;
    
    const query = {};
    if (req.user.role === 'team-leader') {
      query.teamId = req.user.teamId;
    }
    
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const scores = await Score.find(query)
      .sort(sortOptions)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('workerId', 'firstName lastName email')
      .populate('teamId', 'name');

    const total = await Score.countDocuments(query);

    res.json({
      scores,
      pagination: {
        currentPage: page * 1,
        totalPages: Math.ceil(total / limit),
        totalScores: total,
        hasNext: page * 1 < Math.ceil(total / limit),
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error('Fetch team scores error:', error);
    res.status(500).json({ error: 'Failed to fetch team scores', details: error.message });
  }
});

// Get specific worker score (Team Leaders and Admins)
router.get('/worker/:workerId', authenticateToken, authorizeRoles(['team-leader', 'admin']), async (req, res) => {
  try {
    const score = await Score.findOne({ workerId: req.params.workerId })
      .populate('workerId', 'firstName lastName email')
      .populate('teamId', 'name');

    if (!score) {
      return res.status(404).json({ error: 'Score not found for this worker' });
    }

    // Check if team leader can access this score
    if (req.user.role === 'team-leader' && score.teamId._id.toString() !== req.user.teamId?.toString()) {
      return res.status(403).json({ error: 'Access denied to this score' });
    }

    res.json({ score });
  } catch (error) {
    console.error('Fetch worker score error:', error);
    res.status(500).json({ error: 'Failed to fetch worker score', details: error.message });
  }
});

// Update performance metrics (Team Leaders and Admins)
router.put('/worker/:workerId/metrics', authenticateToken, authorizeRoles(['team-leader', 'admin']), async (req, res) => {
  try {
    const { punctuality, quality, communication, reliability, bonusPoints, penaltyPoints, notes } = req.body;
    
    const score = await Score.findOne({ workerId: req.params.workerId });
    if (!score) {
      return res.status(404).json({ error: 'Score not found for this worker' });
    }

    // Check if team leader can access this score
    if (req.user.role === 'team-leader' && score.teamId.toString() !== req.user.teamId?.toString()) {
      return res.status(403).json({ error: 'Access denied to this score' });
    }

    // Update metrics
    if (punctuality !== undefined) score.performanceMetrics.punctuality = punctuality;
    if (quality !== undefined) score.performanceMetrics.quality = quality;
    if (communication !== undefined) score.performanceMetrics.communication = communication;
    if (reliability !== undefined) score.performanceMetrics.reliability = reliability;
    if (bonusPoints !== undefined) score.bonusPoints = bonusPoints;
    if (penaltyPoints !== undefined) score.penaltyPoints = penaltyPoints;

    // Recalculate overall score
    score.currentScore = score.calculateOverallScore();
    score.lastCalculated = new Date();

    // Add to history
    score.scoreHistory.push({
      date: new Date(),
      score: score.currentScore,
      reason: 'manual_adjustment',
      adjustedBy: req.user.userId,
      notes: notes || 'Performance metrics updated'
    });

    await score.save();

    await score.populate('workerId', 'firstName lastName email');
    await score.populate('teamId', 'name');

    res.json({
      message: 'Performance metrics updated successfully',
      score
    });
  } catch (error) {
    console.error('Update metrics error:', error);
    res.status(500).json({ error: 'Failed to update performance metrics', details: error.message });
  }
});

// Get score history for a worker
router.get('/worker/:workerId/history', authenticateToken, async (req, res) => {
  try {
    const score = await Score.findOne({ workerId: req.params.workerId });
    if (!score) {
      return res.status(404).json({ error: 'Score not found for this worker' });
    }

    // Check permissions
    if (req.user.role === 'gig-worker' && req.params.workerId !== req.user.userId) {
      return res.status(403).json({ error: 'Access denied to other worker scores' });
    }

    if (req.user.role === 'team-leader' && score.teamId.toString() !== req.user.teamId?.toString()) {
      return res.status(403).json({ error: 'Access denied to this score' });
    }

    const { page = 1, limit = 20 } = req.query;
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;

    const history = score.scoreHistory
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(startIndex, endIndex);

    const total = score.scoreHistory.length;

    res.json({
      history,
      pagination: {
        currentPage: page * 1,
        totalPages: Math.ceil(total / limit),
        totalEntries: total,
        hasNext: endIndex < total,
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error('Fetch score history error:', error);
    res.status(500).json({ error: 'Failed to fetch score history', details: error.message });
  }
});

// Get score statistics for team
router.get('/team-stats', authenticateToken, authorizeRoles(['team-leader', 'admin']), async (req, res) => {
  try {
    const teamQuery = req.user.role === 'team-leader' ? { teamId: req.user.teamId } : {};
    const scores = await Score.find(teamQuery);
    
    if (scores.length === 0) {
      return res.json({
        averageScore: 0,
        highestScore: 0,
        lowestScore: 0,
        totalWorkers: 0,
        scoreDistribution: {
          excellent: 0,
          good: 0,
          average: 0,
          below_average: 0,
          poor: 0
        }
      });
    }

    const totalScore = scores.reduce((sum, score) => sum + score.currentScore, 0);
    const averageScore = totalScore / scores.length;
    const highestScore = Math.max(...scores.map(s => s.currentScore));
    const lowestScore = Math.min(...scores.map(s => s.currentScore));

    // Score distribution
    const scoreDistribution = {
      excellent: scores.filter(s => s.currentScore >= 90).length,
      good: scores.filter(s => s.currentScore >= 80 && s.currentScore < 90).length,
      average: scores.filter(s => s.currentScore >= 70 && s.currentScore < 80).length,
      below_average: scores.filter(s => s.currentScore >= 60 && s.currentScore < 70).length,
      poor: scores.filter(s => s.currentScore < 60).length
    };

    res.json({
      averageScore: Math.round(averageScore * 100) / 100,
      highestScore,
      lowestScore,
      totalWorkers: scores.length,
      scoreDistribution
    });
  } catch (error) {
    console.error('Fetch team stats error:', error);
    res.status(500).json({ error: 'Failed to fetch team statistics', details: error.message });
  }
});

// Manual score adjustment (Admin only)
router.put('/worker/:workerId/adjust', authenticateToken, authorizeRoles(['admin']), async (req, res) => {
  try {
    const { adjustment, reason, notes } = req.body;
    
    if (!adjustment || !reason) {
      return res.status(400).json({ error: 'Adjustment and reason are required' });
    }

    const score = await Score.findOne({ workerId: req.params.workerId });
    if (!score) {
      return res.status(404).json({ error: 'Score not found for this worker' });
    }

    // Apply adjustment
    score.addManualAdjustment(adjustment, reason, req.user.userId, notes);
    await score.save();

    await score.populate('workerId', 'firstName lastName email');
    await score.populate('teamId', 'name');

    res.json({
      message: 'Score adjusted successfully',
      score
    });
  } catch (error) {
    console.error('Score adjustment error:', error);
    res.status(500).json({ error: 'Failed to adjust score', details: error.message });
  }
});

module.exports = router;
