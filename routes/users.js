const express = require('express');
const User = require('../models/User');
const Team = require('../models/Team');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const Joi = require('joi');

const router = express.Router();

// Create Team Leader (Admin only)
const createLeaderSchema = Joi.object({
  body: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(6).required(),
    firstName: Joi.string().required(),
    lastName: Joi.string().required(),
    phone: Joi.string().allow('', null),
    teamId: Joi.string().allow('', null),
  }).required()
});

router.post('/create-team-leader', authenticateToken, authorizeRoles(['admin']), validate(createLeaderSchema), async (req, res) => {
  try {
    const { email, password, firstName, lastName, phone, teamId } = req.body;

    if (!email || !password || !firstName || !lastName) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ error: 'User with this email already exists' });
    }

    const user = new User({
      email,
      password,
      firstName,
      lastName,
      phone,
      role: 'team-leader',
      teamId: teamId || undefined
    });

    await user.save();

    const created = await User.findById(user._id).select('-password').populate('teamId', 'name');
    res.status(201).json({ message: 'Team Leader created', user: created });
  } catch (error) {
    console.error('Create team leader error:', error);
    res.status(500).json({ error: 'Failed to create team leader', details: error.message });
  }
});

// Create Gig Worker (Team Leader only)
const createWorkerSchema = Joi.object({
  body: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(6).required(),
    firstName: Joi.string().required(),
    lastName: Joi.string().required(),
    phone: Joi.string().allow('', null),
  }).required()
});

router.post('/create-gig-worker', authenticateToken, authorizeRoles(['team-leader']), validate(createWorkerSchema), async (req, res) => {
  try {
    const { email, password, firstName, lastName, phone } = req.body;

    if (!email || !password || !firstName || !lastName) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    if (!req.user.teamId) {
      return res.status(400).json({ error: 'Team leader must belong to a team to create members' });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ error: 'User with this email already exists' });
    }

    const user = new User({
      email,
      password,
      firstName,
      lastName,
      phone,
      role: 'gig-worker',
      teamId: req.user.teamId
    });

    await user.save();

    const created = await User.findById(user._id).select('-password').populate('teamId', 'name');
    res.status(201).json({ message: 'Gig Worker created', user: created });
  } catch (error) {
    console.error('Create gig worker error:', error);
    res.status(500).json({ error: 'Failed to create gig worker', details: error.message });
  }
});

// Add existing user to current leader's team (Team Leader only)
const addMemberSchema = Joi.object({
  body: Joi.object({
    userId: Joi.string().required(),
  }).required()
});

router.post('/team/members', authenticateToken, authorizeRoles(['team-leader']), validate(addMemberSchema), async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) {
      return res.status(400).json({ error: 'userId is required' });
    }

    if (!req.user.teamId) {
      return res.status(400).json({ error: 'Team leader has no team assigned' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (user.role !== 'gig-worker') {
      return res.status(400).json({ error: 'Only gig workers can be added as members' });
    }

    // Assign to leader's team
    user.teamId = req.user.teamId;
    await user.save();

    const team = await Team.findById(req.user.teamId);
    team.addMember(user._id, 'gig-worker');
    await team.save();

    const result = await User.findById(user._id).select('-password').populate('teamId', 'name');
    res.json({ message: 'Member added to team', user: result });
  } catch (error) {
    console.error('Add team member error:', error);
    res.status(500).json({ error: 'Failed to add team member', details: error.message });
  }
});

// Remove user from current leader's team (Team Leader only)
router.delete('/team/members/:userId', authenticateToken, authorizeRoles(['team-leader']), async (req, res) => {
  try {
    const memberId = req.params.userId;

    if (!req.user.teamId) {
      return res.status(400).json({ error: 'Team leader has no team assigned' });
    }

    const user = await User.findById(memberId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (!user.teamId || user.teamId.toString() !== req.user.teamId.toString()) {
      return res.status(403).json({ error: 'User is not in your team' });
    }

    // Soft-remove from team: mark membership inactive and clear teamId
    const team = await Team.findById(req.user.teamId);
    team.removeMember(user._id);
    await team.save();

    user.teamId = undefined;
    await user.save();

    res.json({ message: 'Member removed from team' });
  } catch (error) {
    console.error('Remove team member error:', error);
    res.status(500).json({ error: 'Failed to remove team member', details: error.message });
  }
});

// Get current user profile
router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId)
      .populate('teamId')
      .select('-password');

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user });
  } catch (error) {
    console.error('Fetch profile error:', error);
    res.status(500).json({ error: 'Failed to fetch profile', details: error.message });
  }
});

// Update current user profile
router.put('/profile', authenticateToken, async (req, res) => {
  try {
    const { firstName, lastName, phone } = req.body;
    const updates = {};

    if (firstName) updates.firstName = firstName;
    if (lastName) updates.lastName = lastName;
    if (phone !== undefined) updates.phone = phone;

    const user = await User.findByIdAndUpdate(
      req.user.userId,
      updates,
      { new: true, runValidators: true }
    ).populate('teamId').select('-password');

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      message: 'Profile updated successfully',
      user
    });
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({ error: 'Failed to update profile', details: error.message });
  }
});

// Get team members (Team Leaders and Admins)
router.get('/team-members', authenticateToken, authorizeRoles(['team-leader', 'admin']), async (req, res) => {
  try {
    const { role, isActive, page = 1, limit = 20 } = req.query;
    
    const query = {};
    // Admin can view all members; Team leader restricted to their team
    if (req.user.role === 'team-leader') {
      if (!req.user.teamId) {
        return res.status(400).json({ error: 'Team leader has no team assigned' });
      }
      query.teamId = req.user.teamId;
    }
    if (role) query.role = role;
    if (isActive !== undefined) query.isActive = isActive === 'true';

    const users = await User.find(query)
      .select('-password')
      .sort({ firstName: 1, lastName: 1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('teamId', 'name');

    const total = await User.countDocuments(query);

    res.json({
      users,
      pagination: {
        currentPage: page * 1,
        totalPages: Math.ceil(total / limit),
        totalUsers: total,
        hasNext: page * 1 < Math.ceil(total / limit),
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error('Fetch team members error:', error);
    res.status(500).json({ error: 'Failed to fetch team members', details: error.message });
  }
});

// Get specific user (Team Leaders and Admins)
router.get('/:userId', authenticateToken, authorizeRoles(['team-leader', 'admin']), async (req, res) => {
  try {
    const user = await User.findById(req.params.userId)
      .select('-password')
      .populate('teamId', 'name');

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if team leader can access this user
    if (req.user.role === 'team-leader' && user.teamId?._id.toString() !== req.user.teamId?.toString()) {
      return res.status(403).json({ error: 'Access denied to this user' });
    }

    res.json({ user });
  } catch (error) {
    console.error('Fetch user error:', error);
    res.status(500).json({ error: 'Failed to fetch user', details: error.message });
  }
});

// Update user (Admin only)
router.put('/:userId', authenticateToken, authorizeRoles(['admin']), async (req, res) => {
  try {
    const { firstName, lastName, role, teamId, isActive, phone } = req.body;
    const updates = {};

    if (firstName) updates.firstName = firstName;
    if (lastName) updates.lastName = lastName;
    if (role) updates.role = role;
    if (teamId) updates.teamId = teamId;
    if (isActive !== undefined) updates.isActive = isActive;
    if (phone !== undefined) updates.phone = phone;

    const user = await User.findByIdAndUpdate(
      req.params.userId,
      updates,
      { new: true, runValidators: true }
    ).populate('teamId').select('-password');

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      message: 'User updated successfully',
      user
    });
  } catch (error) {
    console.error('User update error:', error);
    res.status(500).json({ error: 'Failed to update user', details: error.message });
  }
});

// Deactivate user (Admin only)
router.put('/:userId/deactivate', authenticateToken, authorizeRoles(['admin']), async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.userId,
      { isActive: false },
      { new: true }
    ).populate('teamId').select('-password');

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      message: 'User deactivated successfully',
      user
    });
  } catch (error) {
    console.error('User deactivation error:', error);
    res.status(500).json({ error: 'Failed to deactivate user', details: error.message });
  }
});

// Reactivate user (Admin only)
router.put('/:userId/reactivate', authenticateToken, authorizeRoles(['admin']), async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.userId,
      { isActive: true },
      { new: true }
    ).populate('teamId').select('-password');

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      message: 'User reactivated successfully',
      user
    });
  } catch (error) {
    console.error('User reactivation error:', error);
    res.status(500).json({ error: 'Failed to reactivate user', details: error.message });
  }
});

// Get user statistics
router.get('/stats/overview', authenticateToken, async (req, res) => {
  try {
    let query = {};
    
    if (req.user.role === 'team-leader') {
      query.teamId = req.user.teamId;
    }

    const totalUsers = await User.countDocuments(query);
    const activeUsers = await User.countDocuments({ ...query, isActive: true });
    const inactiveUsers = await User.countDocuments({ ...query, isActive: false });

    const roleStats = await User.aggregate([
      { $match: query },
      {
        $group: {
          _id: '$role',
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({
      totalUsers,
      activeUsers,
      inactiveUsers,
      roleDistribution: roleStats
    });
  } catch (error) {
    console.error('User stats error:', error);
    res.status(500).json({ error: 'Failed to fetch user statistics', details: error.message });
  }
});

module.exports = router;
