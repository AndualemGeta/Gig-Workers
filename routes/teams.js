const express = require('express');
const router = express.Router();
const Team = require('../models/Team');
const User = require('../models/User');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
// const { validateTeam, validateTeamMember } = require('../middleware/validate');

// @route   POST /api/teams
// @desc    Create a new team
// @access  Admin only
router.post('/', authenticateToken, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied. Admin role required.' });
    }

    const { name, description, department, location, teamLeaderId, maxMembers } = req.body;

    // Validate team leader exists and is a team leader
    const teamLeader = await User.findById(teamLeaderId);
    if (!teamLeader || teamLeader.role !== 'team-leader') {
      return res.status(400).json({ error: 'Invalid team leader. User must exist and have team-leader role.' });
    }

    // Check if team leader is already assigned to another team
    const existingTeam = await Team.findOne({ teamLeaderId });
    if (existingTeam && existingTeam.status === 'active') {
      return res.status(400).json({ error: 'Team leader is already assigned to another active team.' });
    }

    // Create new team
    const team = new Team({
      name,
      description,
      department,
      location,
      teamLeaderId,
      maxMembers: maxMembers || 50
    });

    // Add team leader as first member
    team.addMember(teamLeaderId, 'team-leader');

    await team.save();

    // Update team leader's teamId
    teamLeader.teamId = team._id;
    await teamLeader.save();

    res.status(201).json({
      message: 'Team created successfully',
      team: await Team.findById(team._id).populate('teamLeaderId', 'firstName lastName email')
    });
  } catch (error) {
    console.error('Error creating team:', error);
    res.status(500).json({ error: 'Server error while creating team' });
  }
});

// @route   GET /api/teams
// @desc    Get all teams
// @access  Admin, Team Leader
router.get('/', authenticateToken, async (req, res) => {
  try {
    let query = {};
    
    // Team leaders can only see their own team
    if (req.user.role === 'team-leader') {
      query.teamLeaderId = req.user._id;
    }

    const teams = await Team.find(query)
      .populate('teamLeaderId', 'firstName lastName email')
      .populate('members.userId', 'firstName lastName email role status')
      .sort({ createdAt: -1 });

    res.json(teams);
  } catch (error) {
    console.error('Error fetching teams:', error);
    res.status(500).json({ error: 'Server error while fetching teams' });
  }
});

// @route   GET /api/teams/:id
// @desc    Get team by ID
// @access  Admin, Team Leader (own team only)
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const team = await Team.findById(req.params.id)
      .populate('teamLeaderId', 'firstName lastName email phone')
      .populate('members.userId', 'firstName lastName email phone role status kycStatus');

    if (!team) {
      return res.status(404).json({ error: 'Team not found' });
    }

    // Check access permissions
    if (req.user.role === 'team-leader' && team.teamLeaderId._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied. You can only view your own team.' });
    }

    res.json(team);
  } catch (error) {
    console.error('Error fetching team:', error);
    res.status(500).json({ error: 'Server error while fetching team' });
  }
});

// @route   PUT /api/teams/:id
// @desc    Update team
// @access  Admin, Team Leader (own team only)
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) {
      return res.status(404).json({ error: 'Team not found' });
    }

    // Check access permissions
    if (req.user.role === 'team-leader' && team.teamLeaderId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied. You can only update your own team.' });
    }

    const { name, description, department, location, maxMembers } = req.body;

    // Update team fields
    if (name) team.name = name;
    if (description) team.description = description;
    if (department) team.department = department;
    if (location) team.location = location;
    if (maxMembers) team.maxMembers = maxMembers;

    await team.save();

    res.json({
      message: 'Team updated successfully',
      team: await Team.findById(team._id).populate('teamLeaderId', 'firstName lastName email')
    });
  } catch (error) {
    console.error('Error updating team:', error);
    res.status(500).json({ error: 'Server error while updating team' });
  }
});

// @route   POST /api/teams/:id/members
// @desc    Add member to team
// @access  Admin, Team Leader (own team only)
router.post('/:id/members', authenticateToken, async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) {
      return res.status(404).json({ error: 'Team not found' });
    }

    // Check access permissions
    if (req.user.role === 'team-leader' && team.teamLeaderId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied. You can only manage your own team.' });
    }

    const { userId, role = 'gig-worker' } = req.body;

    // Validate user exists
    const user = await User.findById(userId);
    if (!user) {
      return res.status(400).json({ error: 'User not found' });
    }

    // Check if user is already in a team
    if (user.teamId && user.teamId.toString() !== team._id.toString()) {
      return res.status(400).json({ error: 'User is already assigned to another team' });
    }

    // Add member to team
    team.addMember(userId, role);
    await team.save();

    // Update user's teamId
    user.teamId = team._id;
    await user.save();

    res.json({
      message: 'Member added to team successfully',
      team: await Team.findById(team._id).populate('members.userId', 'firstName lastName email role')
    });
  } catch (error) {
    console.error('Error adding team member:', error);
    res.status(500).json({ error: 'Server error while adding team member' });
  }
});

// @route   DELETE /api/teams/:id/members/:memberId
// @desc    Remove member from team
// @access  Admin, Team Leader (own team only)
router.delete('/:id/members/:memberId', authenticateToken, async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) {
      return res.status(404).json({ error: 'Team not found' });
    }

    // Check access permissions
    if (req.user.role === 'team-leader' && team.teamLeaderId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied. You can only manage your own team.' });
    }

    // Remove member from team
    team.removeMember(req.params.memberId);
    await team.save();

    // Update user's teamId
    const user = await User.findById(req.params.memberId);
    if (user) {
      user.teamId = null;
      await user.save();
    }

    res.json({
      message: 'Member removed from team successfully',
      team: await Team.findById(team._id).populate('members.userId', 'firstName lastName email role')
    });
  } catch (error) {
    console.error('Error removing team member:', error);
    res.status(500).json({ error: 'Server error while removing team member' });
  }
});

// @route   POST /api/teams/:id/suspend-member
// @desc    Suspend a team member
// @access  Admin, Team Leader (own team only)
router.post('/:id/suspend-member', authenticateToken, async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) {
      return res.status(404).json({ error: 'Team not found' });
    }

    // Check access permissions
    if (req.user.role === 'team-leader' && team.teamLeaderId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied. You can only manage your own team.' });
    }

    const { userId, reason } = req.body;

    // Suspend member in team
    team.suspendMember(userId, reason);
    await team.save();

    // Suspend user
    const user = await User.findById(userId);
    if (user) {
      user.suspend(reason);
      await user.save();
    }

    res.json({
      message: 'Member suspended successfully',
      team: await Team.findById(team._id).populate('members.userId', 'firstName lastName email role status')
    });
  } catch (error) {
    console.error('Error suspending team member:', error);
    res.status(500).json({ error: 'Server error while suspending team member' });
  }
});

// @route   POST /api/teams/:id/reactivate-member
// @desc    Reactivate a team member
// @access  Admin, Team Leader (own team only)
router.post('/:id/reactivate-member', authenticateToken, async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) {
      return res.status(404).json({ error: 'Team not found' });
    }

    // Check access permissions
    if (req.user.role === 'team-leader' && team.teamLeaderId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied. You can only manage your own team.' });
    }

    const { userId } = req.body;

    // Reactivate member in team
    team.reactivateMember(userId);
    await team.save();

    // Reactivate user
    const user = await User.findById(userId);
    if (user) {
      user.reactivate();
      await user.save();
    }

    res.json({
      message: 'Member reactivated successfully',
      team: await Team.findById(team._id).populate('members.userId', 'firstName lastName email role status')
    });
  } catch (error) {
    console.error('Error reactivating team member:', error);
    res.status(500).json({ error: 'Server error while reactivating team member' });
  }
});

// @route   POST /api/teams/:id/terminate
// @desc    Terminate team
// @access  Admin only
router.post('/:id/terminate', authenticateToken, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied. Admin role required.' });
    }

    const team = await Team.findById(req.params.id);
    if (!team) {
      return res.status(404).json({ error: 'Team not found' });
    }

    if (team.status === 'terminated') {
      return res.status(400).json({ error: 'Team is already terminated' });
    }

    const { reason } = req.body;

    // Terminate team
    team.terminate(reason);
    await team.save();

    // Update all team members to inactive
    const memberIds = team.members.map(member => member.userId);
    await User.updateMany(
      { _id: { $in: memberIds } },
      { 
        status: 'inactive',
        isActive: false,
        terminationDate: new Date(),
        terminationReason: reason
      }
    );

    res.json({
      message: 'Team terminated successfully',
      team: await Team.findById(team._id).populate('teamLeaderId', 'firstName lastName email')
    });
  } catch (error) {
    console.error('Error terminating team:', error);
    res.status(500).json({ error: 'Server error while terminating team' });
  }
});

// @route   GET /api/teams/:id/performance
// @desc    Get team performance metrics
// @access  Admin, Team Leader (own team only)
router.get('/:id/performance', authenticateToken, async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) {
      return res.status(404).json({ error: 'Team not found' });
    }

    // Check access permissions
    if (req.user.role === 'team-leader' && team.teamLeaderId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Access denied. You can only view your own team.' });
    }

    // Calculate performance metrics
    team.calculatePerformance();
    await team.save();

    res.json({
      teamId: team._id,
      teamName: team.name,
      performance: team.performanceMetrics,
      memberCount: team.memberCount,
      activeMembers: team.activeMembers.length
    });
  } catch (error) {
    console.error('Error fetching team performance:', error);
    res.status(500).json({ error: 'Server error while fetching team performance' });
  }
});

module.exports = router;

