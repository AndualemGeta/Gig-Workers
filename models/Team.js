const mongoose = require('mongoose');

const teamSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    unique: true
  },
  description: {
    type: String,
    trim: true,
    maxlength: 500
  },
  teamLeaderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  members: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['gig-worker', 'team-leader'],
      default: 'gig-worker'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    },
    isActive: {
      type: Boolean,
      default: true
    }
  }],
  maxMembers: {
    type: Number,
    default: 50
  },
  department: {
    type: String,
    trim: true
  },
  location: {
    type: String,
    trim: true
  },
  status: {
    type: String,
    enum: ['active', 'terminated'],
    default: 'active'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  terminatedAt: {
    type: Date
  },
  terminationReason: {
    type: String,
    trim: true
  },
  performanceMetrics: {
    averageScore: {
      type: Number,
      default: 0
    },
    totalTasks: {
      type: Number,
      default: 0
    },
    completedTasks: {
      type: Number,
      default: 0
    },
    lastCalculated: {
      type: Date,
      default: Date.now
    }
  },
  settings: {
    autoApproval: {
      type: Boolean,
      default: false
    },
    requireFeedback: {
      type: Boolean,
      default: true
    },
    minTaskDuration: {
      type: Number,
      default: 0.5 // 30 minutes
    },
    maxTaskDuration: {
      type: Number,
      default: 12 // 12 hours
    }
  }
}, {
  timestamps: true
});

// Indexes
teamSchema.index({ name: 1 });
teamSchema.index({ teamLeaderId: 1 });
teamSchema.index({ 'members.userId': 1 });

// Virtual for member count
teamSchema.virtual('memberCount').get(function() {
  return this.members.filter(member => member.isActive).length;
});

// Virtual for active members
teamSchema.virtual('activeMembers').get(function() {
  return this.members.filter(member => member.isActive);
});

// Method to add member
teamSchema.methods.addMember = function(userId, role = 'gig-worker') {
  // Check if user is already a member
  const existingMember = this.members.find(member => 
    member.userId.toString() === userId.toString()
  );
  
  if (existingMember) {
    existingMember.isActive = true;
    existingMember.role = role;
  } else {
    // Check if team has capacity
    if (this.members.filter(m => m.isActive).length >= this.maxMembers) {
      throw new Error('Team has reached maximum capacity');
    }
    
    this.members.push({
      userId: userId,
      role: role,
      joinedAt: new Date(),
      isActive: true
    });
  }
  
  return this;
};

// Method to remove member
teamSchema.methods.removeMember = function(userId) {
  const member = this.members.find(m => 
    m.userId.toString() === userId.toString()
  );
  
  if (member) {
    member.isActive = false;
  }
  
  return this;
};

// Method to update team leader
teamSchema.methods.updateTeamLeader = function(newLeaderId) {
  // Remove team leader role from current leader
  const currentLeader = this.members.find(m => 
    m.userId.toString() === this.teamLeaderId.toString()
  );
  
  if (currentLeader) {
    currentLeader.role = 'gig-worker';
  }
  
  // Set new team leader
  this.teamLeaderId = newLeaderId;
  
  // Update role for new leader
  const newLeader = this.members.find(m => 
    m.userId.toString() === newLeaderId.toString()
  );
  
  if (newLeader) {
    newLeader.role = 'team-leader';
  }
  
  return this;
};

// Method to terminate team
teamSchema.methods.terminate = function(reason) {
  this.status = 'terminated';
  this.isActive = false;
  this.terminatedAt = new Date();
  this.terminationReason = reason;
  
  // Mark all members as inactive
  this.members.forEach(member => {
    member.isActive = false;
  });
  
  return this;
};

// Method to suspend a team member
teamSchema.methods.suspendMember = function(userId, reason) {
  const member = this.members.find(m => 
    m.userId.toString() === userId.toString()
  );
  
  if (member) {
    member.isActive = false;
    member.suspensionReason = reason;
    member.suspendedAt = new Date();
  }
  
  return this;
};

// Method to reactivate a team member
teamSchema.methods.reactivateMember = function(userId) {
  const member = this.members.find(m => 
    m.userId.toString() === userId.toString()
  );
  
  if (member) {
    member.isActive = true;
    member.suspensionReason = undefined;
    member.suspendedAt = undefined;
  }
  
  return this;
};

// Method to calculate team performance
teamSchema.methods.calculatePerformance = function() {
  const activeMembers = this.members.filter(m => m.isActive);
  
  if (activeMembers.length === 0) {
    this.performanceMetrics.averageScore = 0;
    this.performanceMetrics.totalTasks = 0;
    this.performanceMetrics.completedTasks = 0;
    return;
  }
  
  // This would typically be calculated from actual data
  // For now, we'll set defaults
  this.performanceMetrics.lastCalculated = new Date();
};

// Ensure virtual fields are serialized
teamSchema.set('toJSON', {
  virtuals: true
});

module.exports = mongoose.model('Team', teamSchema);
