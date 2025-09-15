const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Middleware to authenticate JWT token
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({ error: 'Access token required' });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    
    // Check if user still exists and is active
    const user = await User.findById(decoded.userId).select('-password');
    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'User not found or inactive' });
    }

    // Add user info to request
    req.user = {
      userId: decoded.userId,
      email: decoded.email,
      role: decoded.role,
      teamId: decoded.teamId
    };

    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Invalid token' });
    } else if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired' });
    } else {
      console.error('Authentication error:', error);
      return res.status(500).json({ error: 'Authentication failed' });
    }
  }
};

// Middleware to authorize specific roles
const authorizeRoles = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ 
        error: 'Access denied', 
        message: `Role '${req.user.role}' is not authorized for this operation` 
      });
    }

    next();
  };
};

// Middleware to check if user is admin
const isAdmin = (req, res, next) => {
  return authorizeRoles(['admin'])(req, res, next);
};

// Middleware to check if user is team leader or admin
const isTeamLeaderOrAdmin = (req, res, next) => {
  return authorizeRoles(['team-leader', 'admin'])(req, res, next);
};

// Middleware to check if user can access team data
const canAccessTeam = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  // Admin can access all teams
  if (req.user.role === 'admin') {
    return next();
  }

  // Team leader can only access their own team
  if (req.user.role === 'team-leader') {
    const requestedTeamId = req.params.teamId || req.body.teamId;
    if (requestedTeamId && requestedTeamId.toString() !== req.user.teamId?.toString()) {
      return res.status(403).json({ error: 'Access denied to this team' });
    }
    return next();
  }

  // Gig workers can only access their own team
  if (req.user.role === 'gig-worker') {
    const requestedTeamId = req.params.teamId || req.body.teamId;
    if (requestedTeamId && requestedTeamId.toString() !== req.user.teamId?.toString()) {
      return res.status(403).json({ error: 'Access denied to this team' });
    }
    return next();
  }

  return res.status(403).json({ error: 'Access denied' });
};

// Middleware to check if user can access user data
const canAccessUser = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const requestedUserId = req.params.userId || req.body.userId;

  // Admin can access all users
  if (req.user.role === 'admin') {
    return next();
  }

  // Team leader can access users in their team
  if (req.user.role === 'team-leader') {
    // This would need additional logic to check if the requested user is in the same team
    // For now, we'll allow team leaders to access user data
    return next();
  }

  // Gig workers can only access their own data
  if (req.user.role === 'gig-worker') {
    if (requestedUserId && requestedUserId.toString() !== req.user.userId.toString()) {
      return res.status(403).json({ error: 'Access denied to other user data' });
    }
    return next();
  }

  return res.status(403).json({ error: 'Access denied' });
};

// Middleware to check if user can modify task
const canModifyTask = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const taskId = req.params.taskId || req.body.taskId;

  // Admin can modify all tasks
  if (req.user.role === 'admin') {
    return next();
  }

  // Team leader can modify tasks in their team
  if (req.user.role === 'team-leader') {
    // This would need additional logic to check if the task belongs to their team
    // For now, we'll allow team leaders to modify tasks
    return next();
  }

  // Gig workers can only modify their own pending tasks
  if (req.user.role === 'gig-worker') {
    // This would need additional logic to check if the task belongs to the user and is pending
    // For now, we'll allow gig workers to modify tasks
    return next();
  }

  return res.status(403).json({ error: 'Access denied' });
};

module.exports = {
  authenticateToken,
  authorizeRoles,
  isAdmin,
  isTeamLeaderOrAdmin,
  canAccessTeam,
  canAccessUser,
  canModifyTask
};
