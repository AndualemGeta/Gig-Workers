const express = require('express');
const User = require('../models/User');
const Team = require('../models/Team');
const Task = require('../models/Task');
const Score = require('../models/Score');
const Benefit = require('../models/Benefit');
const { getAllBenefitRules, updateBenefitRules } = require('../utils/benefitEngine');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// All admin routes require admin role
router.use(authenticateToken, authorizeRoles(['admin']));

// Get system overview dashboard
router.get('/dashboard', async (req, res) => {
  try {
    // Get counts
    const totalUsers = await User.countDocuments();
    const totalTeams = await Team.countDocuments();
    const totalTasks = await Task.countDocuments();
    const totalBenefits = await Benefit.countDocuments();

    // Get recent activities
    const recentTasks = await Task.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('workerId', 'firstName lastName')
      .populate('teamId', 'name');

    const recentUsers = await User.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .select('firstName lastName email role createdAt')
      .populate('teamId', 'name');

    // Get system statistics
    const taskStats = await Task.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const userStats = await User.aggregate([
      {
        $group: {
          _id: '$role',
          count: { $sum: 1 }
        }
      }
    ]);

    const benefitStats = await Benefit.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({
      overview: {
        totalUsers,
        totalTeams,
        totalTasks,
        totalBenefits
      },
      recentActivities: {
        tasks: recentTasks,
        users: recentUsers
      },
      statistics: {
        tasks: taskStats,
        users: userStats,
        benefits: benefitStats
      }
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard data', details: error.message });
  }
});

// Get all teams
router.get('/teams', async (req, res) => {
  try {
    const { page = 1, limit = 20, isActive } = req.query;
    
    const query = {};
    if (isActive !== undefined) query.isActive = isActive === 'true';

    const teams = await Team.find(query)
      .populate('teamLeaderId', 'firstName lastName email')
      .sort({ name: 1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Team.countDocuments(query);

    res.json({
      teams,
      pagination: {
        currentPage: page * 1,
        totalPages: Math.ceil(total / limit),
        totalTeams: total,
        hasNext: page * 1 < Math.ceil(total / limit),
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error('Fetch teams error:', error);
    res.status(500).json({ error: 'Failed to fetch teams', details: error.message });
  }
});

// Create new team
router.post('/teams', async (req, res) => {
  try {
    const { name, description, teamLeaderId, department, location } = req.body;

    if (!name || !teamLeaderId) {
      return res.status(400).json({ error: 'Team name and team leader are required' });
    }

    // Check if team name already exists
    const existingTeam = await Team.findOne({ name });
    if (existingTeam) {
      return res.status(400).json({ error: 'Team name already exists' });
    }

    // Check if team leader exists and is active
    const teamLeader = await User.findById(teamLeaderId);
    if (!teamLeader || !teamLeader.isActive) {
      return res.status(400).json({ error: 'Invalid team leader' });
    }

    const team = new Team({
      name,
      description,
      teamLeaderId,
      department,
      location
    });

    await team.save();

    // Add team leader to team members
    team.addMember(teamLeaderId, 'team-leader');
    await team.save();

    await team.populate('teamLeaderId', 'firstName lastName email');

    res.status(201).json({
      message: 'Team created successfully',
      team
    });
  } catch (error) {
    console.error('Create team error:', error);
    res.status(500).json({ error: 'Failed to create team', details: error.message });
  }
});

// Update team
router.put('/teams/:teamId', async (req, res) => {
  try {
    const { name, description, teamLeaderId, department, location, isActive } = req.body;
    
    const team = await Team.findById(req.params.teamId);
    if (!team) {
      return res.status(404).json({ error: 'Team not found' });
    }

    // Update fields
    if (name) team.name = name;
    if (description !== undefined) team.description = description;
    if (department !== undefined) team.department = department;
    if (location !== undefined) team.location = location;
    if (isActive !== undefined) team.isActive = isActive;

    // Update team leader if provided
    if (teamLeaderId && teamLeaderId !== team.teamLeaderId.toString()) {
      const newLeader = await User.findById(teamLeaderId);
      if (!newLeader || !newLeader.isActive) {
        return res.status(400).json({ error: 'Invalid team leader' });
      }
      team.updateTeamLeader(teamLeaderId);
    }

    await team.save();
    await team.populate('teamLeaderId', 'firstName lastName email');

    res.json({
      message: 'Team updated successfully',
      team
    });
  } catch (error) {
    console.error('Update team error:', error);
    res.status(500).json({ error: 'Failed to update team', details: error.message });
  }
});

// Get all users
router.get('/users', async (req, res) => {
  try {
    const { page = 1, limit = 20, role, teamId, isActive } = req.query;
    
    const query = {};
    if (role) query.role = role;
    if (teamId) query.teamId = teamId;
    if (isActive !== undefined) query.isActive = isActive === 'true';

    const users = await User.find(query)
      .select('-password')
      .populate('teamId', 'name')
      .sort({ firstName: 1, lastName: 1 })
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit));

    const total = await User.countDocuments(query);

    res.json({
      users,
      pagination: {
        currentPage: Number(page),
        totalPages: Math.ceil(total / Number(limit)),
        totalUsers: total,
        hasNext: Number(page) < Math.ceil(total / Number(limit)),
        hasPrev: Number(page) > 1
      }
    });
  } catch (error) {
    console.error('Fetch users error:', error);
    res.status(500).json({ error: 'Failed to fetch users', details: error.message });
  }
});

// Get system configuration
router.get('/config', async (req, res) => {
  try {
    // Get benefit requirements from benefit engine
    const benefitConfig = getAllBenefitRules();

    // Get scoring weights (these could be stored in a config collection)
    const scoringConfig = {
      taskScore: 0.4,
      punctuality: 0.15,
      quality: 0.15,
      communication: 0.15,
      reliability: 0.15
    };

    res.json({
      benefits: benefitConfig,
      scoring: scoringConfig
    });
  } catch (error) {
    console.error('Fetch config error:', error);
    res.status(500).json({ error: 'Failed to fetch configuration', details: error.message });
  }
});

// Update system configuration
router.put('/config', async (req, res) => {
  try {
    const { benefits, scoring } = req.body;

    // Update benefit requirements if provided
    if (benefits) {
      for (const [benefitType, requirements] of Object.entries(benefits)) {
        updateBenefitRules(benefitType, requirements);
      }
    }

    // Note: Scoring weights would typically be stored in a separate config collection
    // For now, we'll just return success

    res.json({
      message: 'Configuration updated successfully'
    });
  } catch (error) {
    console.error('Update config error:', error);
    res.status(500).json({ error: 'Failed to update configuration', details: error.message });
  }
});

// Get system reports
router.get('/reports/:type', async (req, res) => {
  try {
    const { type } = req.params;
    const { startDate, endDate, teamId } = req.query;

    const query = {};
    if (startDate && endDate) {
      query.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }
    if (teamId) query.teamId = teamId;

    let reportData;

    switch (type) {
      case 'tasks':
        reportData = await Task.aggregate([
          { $match: query },
          {
            $group: {
              _id: { status: '$status', date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } } },
              count: { $sum: 1 },
              totalHours: { $sum: '$duration' }
            }
          },
          { $sort: { '_id.date': 1 } }
        ]);
        break;

      case 'users':
        reportData = await User.aggregate([
          { $match: query },
          {
            $group: {
              _id: { role: '$role', isActive: '$isActive' },
              count: { $sum: 1 }
            }
          }
        ]);
        break;

      case 'scores':
        reportData = await Score.aggregate([
          { $match: query },
          {
            $group: {
              _id: null,
              averageScore: { $avg: '$currentScore' },
              highestScore: { $max: '$currentScore' },
              lowestScore: { $min: '$currentScore' },
              totalWorkers: { $sum: 1 }
            }
          }
        ]);
        break;

      case 'benefits':
        reportData = await Benefit.aggregate([
          { $match: query },
          {
            $group: {
              _id: { type: '$type', status: '$status' },
              count: { $sum: 1 }
            }
          }
        ]);
        break;

      default:
        return res.status(400).json({ error: 'Invalid report type' });
    }

    res.json({
      reportType: type,
      data: reportData,
      filters: { startDate, endDate, teamId }
    });
  } catch (error) {
    console.error('Generate report error:', error);
    res.status(500).json({ error: 'Failed to generate report', details: error.message });
  }
});

// Export data (CSV format)
router.get('/export/:type', async (req, res) => {
  try {
    const { type } = req.params;
    const { teamId, startDate, endDate } = req.query;

    const query = {};
    if (teamId) query.teamId = teamId;
    if (startDate && endDate) {
      query.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    let data;
    let filename;

    switch (type) {
      case 'users':
        data = await User.find(query).select('-password').populate('teamId', 'name');
        filename = `users_${new Date().toISOString().split('T')[0]}.csv`;
        break;

      case 'tasks':
        data = await Task.find(query).populate('workerId', 'firstName lastName').populate('teamId', 'name');
        filename = `tasks_${new Date().toISOString().split('T')[0]}.csv`;
        break;

      case 'scores':
        data = await Score.find(query).populate('workerId', 'firstName lastName').populate('teamId', 'name');
        filename = `scores_${new Date().toISOString().split('T')[0]}.csv`;
        break;

      case 'benefits':
        data = await Benefit.find(query)
          .populate('userId', 'firstName lastName')
          .populate('teamId', 'name');
        filename = `benefits_${new Date().toISOString().split('T')[0]}.csv`;
        break;

      default:
        return res.status(400).json({ error: 'Invalid export type' });
    }

    // Convert to CSV format (simplified)
    const csvHeaders = Object.keys(data[0] || {}).filter(key => !key.includes('_id'));
    const csvData = data.map(item => {
      return csvHeaders.map(header => {
        const value = item[header];
        if (typeof value === 'object' && value !== null) {
          return value.name || value.firstName || JSON.stringify(value);
        }
        return value || '';
      }).join(',');
    });

    const csvContent = [csvHeaders.join(','), ...csvData].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csvContent);
  } catch (error) {
    console.error('Export error:', error);
    res.status(500).json({ error: 'Failed to export data', details: error.message });
  }
});

// Get active members of a team
router.get('/teams/:teamId/members', async (req, res) => {
  try {
    const { teamId } = req.params;

    const team = await Team.findById(teamId);
    if (!team) {
      return res.status(404).json({ error: 'Team not found' });
    }

    // Filter active members
    const members = team.members.filter(m => m.isActive);

    res.json({
      teamId,
      members
    });
  } catch (error) {
    console.error('Fetch team members error:', error);
    res.status(500).json({ error: 'Failed to fetch team members', details: error.message });
  }
});

module.exports = router;
