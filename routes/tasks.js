const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Task = require('../models/Task');
const Score = require('../models/Score');
const User = require('../models/User');
const { authenticateToken, authorizeRoles, canModifyTask } = require('../middleware/auth');
const { sendEmailNotification, NOTIFICATION_TYPES } = require('../utils/notifications');

const router = express.Router();

// Configure multer for task attachments
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = 'uploads/tasks';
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
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: function (req, file, cb) {
    const allowedTypes = /jpeg|jpg|png|pdf|doc|docx|txt|mp4|avi|mov/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('File type not allowed'));
    }
  }
});

// Submit new task (Gig Workers only)
router.post('/', authenticateToken, authorizeRoles(['gig-worker']), upload.array('attachments', 5), async (req, res) => {
  try {
    // Check if user can submit tasks (KYC verified)
    const user = await User.findById(req.user.userId);
    if (!user.canSubmitTasks()) {
      return res.status(403).json({ 
        error: 'Cannot submit tasks. Please complete KYC verification first.',
        kycStatus: user.kycStatus,
        kycCompletionPercentage: user.kycCompletionPercentage
      });
    }

    const { title, description, duration, date, priority, tags } = req.body;

    // Validate required fields
    if (!title || !description || !duration || !date) {
      return res.status(400).json({ error: 'Title, description, duration, and date are required' });
    }

    // Validate duration
    if (duration < 0.1 || duration > 24) {
      return res.status(400).json({ error: 'Duration must be between 0.1 and 24 hours' });
    }

    // Process uploaded files
    const attachments = [];
    if (req.files) {
      req.files.forEach(file => {
        attachments.push({
          filename: file.filename,
          originalName: file.originalname,
          mimeType: file.mimetype,
          size: file.size,
          url: `/uploads/tasks/${file.filename}`,
          type: 'evidence'
        });
      });
    }

    // Create new task
    const task = new Task({
      workerId: req.user.userId,
      teamId: req.user.teamId,
      title,
      description,
      duration,
      date: new Date(date),
      priority: priority || 'medium',
      tags: tags || [],
      attachments
    });

    await task.save();

    // Populate worker and team info
    await task.populate('workerId', 'firstName lastName email');
    await task.populate('teamId', 'name');

    res.status(201).json({
      message: 'Task submitted successfully',
      task
    });
  } catch (error) {
    console.error('Task submission error:', error);
    res.status(500).json({ error: 'Failed to submit task', details: error.message });
  }
});

// Get tasks for current user
router.get('/my-tasks', authenticateToken, async (req, res) => {
  try {
    const { status, page = 1, limit = 10, sortBy = 'date', sortOrder = 'desc' } = req.query;
    
    const query = { workerId: req.user.userId };
    if (status) query.status = status;

    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const tasks = await Task.find(query)
      .sort(sortOptions)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('teamId', 'name');

    const total = await Task.countDocuments(query);

    res.json({
      tasks,
      pagination: {
        currentPage: page * 1,
        totalPages: Math.ceil(total / limit),
        totalTasks: total,
        hasNext: page * 1 < Math.ceil(total / limit),
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error('Fetch tasks error:', error);
    res.status(500).json({ error: 'Failed to fetch tasks', details: error.message });
  }
});

// Get tasks for team (Team Leaders and Admins)
router.get('/team-tasks', authenticateToken, authorizeRoles(['team-leader', 'admin']), async (req, res) => {
  try {
    const { status, workerId, page = 1, limit = 10, sortBy = 'date', sortOrder = 'desc' } = req.query;
    
    const query = {};
    // Team leaders restricted to their team; admins can view all teams
    if (req.user.role === 'team-leader') {
      query.teamId = req.user.teamId;
    }
    if (status) query.status = status;
    if (workerId) query.workerId = workerId;

    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const tasks = await Task.find(query)
      .sort(sortOptions)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('workerId', 'firstName lastName email')
      .populate('teamId', 'name');

    const total = await Task.countDocuments(query);

    res.json({
      tasks,
      pagination: {
        currentPage: page * 1,
        totalPages: Math.ceil(total / limit),
        totalTasks: total,
        hasNext: page * 1 < Math.ceil(total / limit),
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error('Fetch team tasks error:', error);
    res.status(500).json({ error: 'Failed to fetch team tasks', details: error.message });
  }
});

// Get specific task
router.get('/:taskId', authenticateToken, async (req, res) => {
  try {
    const task = await Task.findById(req.params.taskId)
      .populate('workerId', 'firstName lastName email')
      .populate('teamId', 'name')
      .populate('reviewedBy', 'firstName lastName');

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    // Check access permissions
    if (req.user.role === 'gig-worker' && task.workerId._id.toString() !== req.user.userId) {
      return res.status(403).json({ error: 'Access denied to this task' });
    }

    if (req.user.role === 'team-leader' && task.teamId._id.toString() !== req.user.teamId?.toString()) {
      return res.status(403).json({ error: 'Access denied to this task' });
    }

    res.json({ task });
  } catch (error) {
    console.error('Fetch task error:', error);
    res.status(500).json({ error: 'Failed to fetch task', details: error.message });
  }
});

// Update task (Gig Workers can only update pending tasks)
router.put('/:taskId', authenticateToken, canModifyTask, async (req, res) => {
  try {
    const { title, description, duration, date, priority, tags } = req.body;
    
    const task = await Task.findById(req.params.taskId);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    // Gig workers can only edit pending tasks
    if (req.user.role === 'gig-worker') {
      if (task.workerId.toString() !== req.user.userId) {
        return res.status(403).json({ error: 'Access denied to this task' });
      }
      if (task.status !== 'pending') {
        return res.status(400).json({ error: 'Only pending tasks can be edited' });
      }
    }

    // Update fields
    if (title) task.title = title;
    if (description) task.description = description;
    if (duration) task.duration = duration;
    if (date) task.date = new Date(date);
    if (priority) task.priority = priority;
    if (tags) task.tags = tags;

    await task.save();

    // Populate worker and team info
    await task.populate('workerId', 'firstName lastName email');
    await task.populate('teamId', 'name');

    res.json({
      message: 'Task updated successfully',
      task
    });
  } catch (error) {
    console.error('Task update error:', error);
    res.status(500).json({ error: 'Failed to update task', details: error.message });
  }
});

// Approve/Reject task (Team Leaders and Admins)
router.put('/:taskId/review', authenticateToken, authorizeRoles(['team-leader', 'admin']), async (req, res) => {
  try {
    const { status, feedback, score, scoreReason } = req.body;
    
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Status must be either approved or rejected' });
    }

    const task = await Task.findById(req.params.taskId);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    // Check if user can review this task
    if (req.user.role === 'team-leader' && task.teamId.toString() !== req.user.teamId?.toString()) {
      return res.status(403).json({ error: 'Access denied to this task' });
    }

    // Check if task is already reviewed
    if (task.status !== 'pending') {
      return res.status(400).json({ error: 'Task has already been reviewed' });
    }

    // Update task
    task.status = status;
    task.reviewedBy = req.user.userId;
    task.reviewedAt = new Date();
    task.feedback = feedback || '';
    
    if (status === 'approved') {
      task.score = score || task.calculateBaseScore();
      task.scoreReason = scoreReason || 'good';
    }

    await task.save();

    // Update worker's score if task is approved
    if (status === 'approved') {
      try {
        let workerScore = await Score.findOne({ workerId: task.workerId });
        
        if (!workerScore) {
          // Create new score record if it doesn't exist
          workerScore = new Score({
            workerId: task.workerId,
            teamId: task.teamId,
            currentScore: 50
          });
        }
        
        // Update score based on task
        workerScore.updateScoreFromTask(task.score, task.duration);
        await workerScore.save();
      } catch (scoreError) {
        console.error('Score update error:', scoreError);
        // Don't fail the task review if score update fails
      }
    }

    // Populate worker and team info
    await task.populate('workerId', 'firstName lastName email');
    await task.populate('teamId', 'name');
    await task.populate('reviewedBy', 'firstName lastName');

    // Send notification to worker
    try {
      const notificationType = status === 'approved' ? NOTIFICATION_TYPES.TASK_APPROVED : NOTIFICATION_TYPES.TASK_REJECTED;
      await sendEmailNotification(task.workerId._id, notificationType, {
        taskTitle: task.title,
        score: task.score,
        feedback: task.feedback
      });
    } catch (notificationError) {
      console.error('Notification error:', notificationError);
      // Don't fail the task review if notification fails
    }

    res.json({
      message: `Task ${status} successfully`,
      task
    });
  } catch (error) {
    console.error('Task review error:', error);
    res.status(500).json({ error: 'Failed to review task', details: error.message });
  }
});

// Delete task (only pending tasks can be deleted by the worker)
router.delete('/:taskId', authenticateToken, async (req, res) => {
  try {
    const task = await Task.findById(req.params.taskId);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    // Check permissions
    if (req.user.role === 'gig-worker') {
      if (task.workerId.toString() !== req.user.userId) {
        return res.status(403).json({ error: 'Access denied to this task' });
      }
      if (task.status !== 'pending') {
        return res.status(400).json({ error: 'Only pending tasks can be deleted' });
      }
    } else if (req.user.role === 'team-leader') {
      if (task.teamId.toString() !== req.user.teamId?.toString()) {
        return res.status(403).json({ error: 'Access denied to this task' });
      }
    }

    await Task.findByIdAndDelete(req.params.taskId);

    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    console.error('Task deletion error:', error);
    res.status(500).json({ error: 'Failed to delete task', details: error.message });
  }
});

// Get task statistics
router.get('/stats/overview', authenticateToken, async (req, res) => {
  try {
    let query = {};
    
    if (req.user.role === 'gig-worker') {
      query.workerId = req.user.userId;
    } else if (req.user.role === 'team-leader') {
      query.teamId = req.user.teamId;
    }

    const stats = await Task.aggregate([
      { $match: query },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalHours: { $sum: '$duration' }
        }
      }
    ]);

    const totalTasks = await Task.countDocuments(query);
    const pendingTasks = await Task.countDocuments({ ...query, status: 'pending' });
    const approvedTasks = await Task.countDocuments({ ...query, status: 'approved' });
    const rejectedTasks = await Task.countDocuments({ ...query, status: 'rejected' });

    res.json({
      totalTasks,
      pendingTasks,
      approvedTasks,
      rejectedTasks,
      breakdown: stats,
      approvalRate: totalTasks > 0 ? ((approvedTasks / totalTasks) * 100).toFixed(2) : 0
    });
  } catch (error) {
    console.error('Task stats error:', error);
    res.status(500).json({ error: 'Failed to fetch task statistics', details: error.message });
  }
});

module.exports = router;
