const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  workerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  teamId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team',
    required: true
  },
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  description: {
    type: String,
    required: true,
    trim: true,
    maxlength: 1000
  },
  duration: {
    type: Number, // in hours
    required: true,
    min: 0.1,
    max: 24
  },
  date: {
    type: Date,
    required: true,
    default: Date.now
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  submittedAt: {
    type: Date,
    default: Date.now
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  reviewedAt: {
    type: Date
  },
  feedback: {
    type: String,
    trim: true,
    maxlength: 500
  },
  score: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  scoreReason: {
    type: String,
    enum: ['excellent', 'good', 'average', 'below_average', 'poor'],
    default: 'average'
  },
  attachments: [{
    filename: { type: String, required: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    url: { type: String, required: true },
    uploadedAt: { type: Date, default: Date.now },
    type: { type: String, enum: ['evidence', 'screenshot', 'document', 'other'], default: 'evidence' }
  }],
  tags: [{
    type: String,
    trim: true
  }],
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  }
}, {
  timestamps: true
});

// Indexes for better query performance
taskSchema.index({ workerId: 1, date: -1 });
taskSchema.index({ teamId: 1, status: 1 });
taskSchema.index({ status: 1, date: -1 });

// Virtual for task duration in hours and minutes
taskSchema.virtual('durationFormatted').get(function() {
  const hours = Math.floor(this.duration);
  const minutes = Math.round((this.duration - hours) * 60);
  return `${hours}h ${minutes}m`;
});

// Method to calculate base score based on duration and complexity
taskSchema.methods.calculateBaseScore = function() {
  let baseScore = 50; // Base score
  
  // Duration factor (longer tasks get higher base score)
  if (this.duration > 8) baseScore += 20;
  else if (this.duration > 4) baseScore += 10;
  
  // Priority factor
  switch (this.priority) {
    case 'urgent': baseScore += 15; break;
    case 'high': baseScore += 10; break;
    case 'medium': baseScore += 5; break;
    case 'low': baseScore += 0; break;
  }
  
  return Math.min(baseScore, 100);
};

// Method to approve task
taskSchema.methods.approve = function(reviewerId, feedback, score) {
  this.status = 'approved';
  this.reviewedBy = reviewerId;
  this.reviewedAt = new Date();
  this.feedback = feedback;
  this.score = score || this.calculateBaseScore();
  return this;
};

// Method to reject task
taskSchema.methods.reject = function(reviewerId, feedback) {
  this.status = 'rejected';
  this.reviewedBy = reviewerId;
  this.reviewedAt = new Date();
  this.feedback = feedback;
  this.score = 0;
  return this;
};

// Method to check if task can be edited
taskSchema.methods.canBeEdited = function() {
  return this.status === 'pending';
};

// Method to add attachment
taskSchema.methods.addAttachment = function(attachmentData) {
  this.attachments.push({
    ...attachmentData,
    uploadedAt: new Date()
  });
  return this;
};

// Ensure virtual fields are serialized
taskSchema.set('toJSON', {
  virtuals: true
});

module.exports = mongoose.model('Task', taskSchema);
