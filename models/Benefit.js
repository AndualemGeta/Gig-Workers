const mongoose = require('mongoose');

const benefitSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  teamId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team',
    required: true
  },
  type: {
    type: String,
    enum: ['loan', 'promotion', 'bonus', 'training', 'equipment'],
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'cancelled'],
    default: 'pending'
  },
  requestedAmount: {
    type: Number,
    min: 0,
    required: true
  },
  approvedAmount: {
    type: Number,
    min: 0
  },
  notes: {
    type: String,
    trim: true,
    maxlength: 1000
  },
  adminNotes: {
    type: String,
    trim: true,
    maxlength: 1000
  },
  terms: {
    type: String,
    trim: true
  },
  eligibilityData: {
    type: mongoose.Schema.Types.Mixed
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  approvedAt: {
    type: Date
  },
  rejectedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  rejectedAt: {
    type: Date
  },
  rejectionReason: {
    type: String,
    trim: true
  },
  cancelledAt: {
    type: Date
  },
  history: [{
    date: {
      type: Date,
      default: Date.now
    },
    action: {
      type: String,
      enum: ['evaluated', 'applied', 'approved', 'rejected', 'activated', 'deactivated'],
      required: true
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    notes: String,
    oldStatus: String,
    newStatus: String
  }]
}, {
  timestamps: true
});

// Indexes
benefitSchema.index({ userId: 1, type: 1 });
benefitSchema.index({ teamId: 1, status: 1 });
benefitSchema.index({ status: 1, type: 1 });
benefitSchema.index({ createdAt: -1 });

// Virtual for benefit amount display
benefitSchema.virtual('amountDisplay').get(function() {
  return this.approvedAmount || this.requestedAmount || 0;
});

// Virtual for status display
benefitSchema.virtual('statusDisplay').get(function() {
  const statusMap = {
    'pending': 'Pending Review',
    'approved': 'Approved',
    'rejected': 'Rejected',
    'cancelled': 'Cancelled'
  };
  return statusMap[this.status] || this.status;
});

// Method to add history entry
benefitSchema.methods.addHistoryEntry = function(action, performedBy, notes, oldStatus, newStatus) {
  this.history.push({
    date: new Date(),
    action,
    performedBy,
    notes,
    oldStatus,
    newStatus
  });
  return this;
};

// Ensure virtual fields are serialized
benefitSchema.set('toJSON', {
  virtuals: true
});

module.exports = mongoose.model('Benefit', benefitSchema);
