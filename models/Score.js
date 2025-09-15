const mongoose = require('mongoose');

const scoreSchema = new mongoose.Schema({
  workerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  teamId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team',
    required: true
  },
  currentScore: {
    type: Number,
    required: true,
    min: 0,
    max: 100,
    default: 50
  },
  totalTasks: {
    type: Number,
    default: 0
  },
  approvedTasks: {
    type: Number,
    default: 0
  },
  rejectedTasks: {
    type: Number,
    default: 0
  },
  averageTaskScore: {
    type: Number,
    default: 0
  },
  totalHours: {
    type: Number,
    default: 0
  },
  lastCalculated: {
    type: Date,
    default: Date.now
  },
  scoreHistory: [{
    date: {
      type: Date,
      default: Date.now
    },
    score: {
      type: Number,
      required: true
    },
    reason: {
      type: String,
      enum: ['task_completion', 'feedback_improvement', 'manual_adjustment', 'time_bonus', 'quality_bonus'],
      required: true
    },
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task'
    },
    adjustedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    notes: String
  }],
  performanceMetrics: {
    punctuality: {
      type: Number,
      min: 0,
      max: 100,
      default: 75
    },
    quality: {
      type: Number,
      min: 0,
      max: 100,
      default: 75
    },
    communication: {
      type: Number,
      min: 0,
      max: 100,
      default: 75
    },
    reliability: {
      type: Number,
      min: 0,
      max: 100,
      default: 75
    }
  },
  bonusPoints: {
    type: Number,
    default: 0
  },
  penaltyPoints: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Indexes
scoreSchema.index({ workerId: 1 });
scoreSchema.index({ teamId: 1, currentScore: -1 });
scoreSchema.index({ currentScore: -1 });

// Method to calculate overall score
scoreSchema.methods.calculateOverallScore = function() {
  const baseScore = this.averageTaskScore || 50;
  const punctuality = this.performanceMetrics.punctuality;
  const quality = this.performanceMetrics.quality;
  const communication = this.performanceMetrics.communication;
  const reliability = this.performanceMetrics.reliability;
  
  // Weighted average: 40% task score, 15% each for other metrics
  const overallScore = (baseScore * 0.4) + 
                      (punctuality * 0.15) + 
                      (quality * 0.15) + 
                      (communication * 0.15) + 
                      (reliability * 0.15);
  
  // Add bonus and subtract penalties
  const finalScore = Math.max(0, Math.min(100, overallScore + this.bonusPoints - this.penaltyPoints));
  
  return Math.round(finalScore);
};

// Method to update score based on new task
scoreSchema.methods.updateScoreFromTask = function(taskScore, taskDuration) {
  // Update task counts
  this.totalTasks += 1;
  this.approvedTasks += 1;
  
  // Update total hours
  this.totalHours += taskDuration;
  
  // Update average task score
  const totalScore = (this.averageTaskScore * (this.approvedTasks - 1)) + taskScore;
  this.averageTaskScore = totalScore / this.approvedTasks;
  
  // Recalculate overall score
  this.currentScore = this.calculateOverallScore();
  this.lastCalculated = new Date();
  
  // Add to score history
  this.scoreHistory.push({
    date: new Date(),
    score: this.currentScore,
    reason: 'task_completion',
    taskId: null,
    notes: `Task completed with score: ${taskScore}`
  });
  
  return this.currentScore;
};

// Method to add manual adjustment
scoreSchema.methods.addManualAdjustment = function(adjustment, reason, adjustedBy, notes) {
  this.currentScore = Math.max(0, Math.min(100, this.currentScore + adjustment));
  this.lastCalculated = new Date();
  
  this.scoreHistory.push({
    date: new Date(),
    score: this.currentScore,
    reason: 'manual_adjustment',
    adjustedBy: adjustedBy,
    notes: notes
  });
  
  return this.currentScore;
};

module.exports = mongoose.model('Score', scoreSchema);
