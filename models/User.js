const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  firstName: {
    type: String,
    required: true,
    trim: true
  },
  lastName: {
    type: String,
    required: true,
    trim: true
  },
  role: {
    type: String,
    enum: ['gig-worker', 'team-leader', 'admin'],
    default: 'gig-worker'
  },
  teamId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team',
    // Not required at creation time to avoid circular dependency during seeding
    required: false
  },
  phone: {
    type: String,
    trim: true,
    required: function() {
      return this.role === 'gig-worker';
    }
  },
  // KYC Fields for Gig Workers
  address: {
    street: { type: String, trim: true },
    city: { type: String, trim: true },
    state: { type: String, trim: true },
    country: { type: String, trim: true },
    postalCode: { type: String, trim: true }
  },
  governmentId: {
    type: { type: String, enum: ['passport', 'national-id', 'drivers-license', 'other'] },
    number: { type: String, trim: true },
    issuingCountry: { type: String, trim: true },
    expiryDate: { type: Date }
  },
  skills: [{
    name: { type: String, trim: true },
    level: { type: String, enum: ['beginner', 'intermediate', 'advanced', 'expert'] },
    yearsOfExperience: { type: Number, min: 0 }
  }],
  assignedRole: {
    type: String,
    trim: true,
    required: function() {
      return this.role === 'gig-worker';
    }
  },
  bankDetails: {
    accountNumber: { type: String, trim: true },
    bankName: { type: String, trim: true },
    branchCode: { type: String, trim: true },
    accountHolderName: { type: String, trim: true },
    routingNumber: { type: String, trim: true }
  },
  documents: [{
    type: { type: String, enum: ['id-proof', 'address-proof', 'certificate', 'photograph', 'bank-details', 'other'] },
    filename: { type: String, required: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    url: { type: String, required: true },
    uploadedAt: { type: Date, default: Date.now },
    verified: { type: Boolean, default: false }
  }],
  kycStatus: {
    type: String,
    enum: ['pending', 'incomplete', 'verified', 'rejected'],
    default: 'pending'
  },
  kycRejectionReason: {
    type: String,
    trim: true
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'suspended', 'terminated'],
    default: 'active'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  lastLogin: {
    type: Date
  },
  profilePicture: {
    type: String
  },
  hireDate: {
    type: Date,
    default: Date.now
  },
  terminationDate: {
    type: Date
  },
  terminationReason: {
    type: String,
    trim: true
  },
  suspensionDate: {
    type: Date
  },
  suspensionReason: {
    type: String,
    trim: true
  },
  emailVerified: {
    type: Boolean,
    default: false
  },
  emailVerificationToken: {
    type: String
  },
  emailVerificationExpires: {
    type: Date
  },
  resetPasswordToken: {
    type: String
  },
  resetPasswordExpires: {
    type: Date
  }
}, {
  timestamps: true
});

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Method to compare password
userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Method to get full name
userSchema.methods.getFullName = function() {
  return `${this.firstName} ${this.lastName}`;
};

// Method to validate KYC completeness
userSchema.methods.validateKYC = function() {
  const requiredFields = [
    'phone', 'address.street', 'address.city', 'address.country',
    'governmentId.type', 'governmentId.number', 'assignedRole'
  ];
  
  const missingFields = requiredFields.filter(field => {
    const value = field.split('.').reduce((obj, key) => obj?.[key], this);
    return !value || value.toString().trim() === '';
  });
  
  return {
    isValid: missingFields.length === 0,
    missingFields: missingFields
  };
};

// Method to check if user can submit tasks
userSchema.methods.canSubmitTasks = function() {
  return this.status === 'active' && this.kycStatus === 'verified' && this.isActive;
};

// Method to suspend user
userSchema.methods.suspend = function(reason) {
  this.status = 'suspended';
  this.suspensionDate = new Date();
  this.suspensionReason = reason;
  this.isActive = false;
  return this;
};

// Method to terminate user
userSchema.methods.terminate = function(reason) {
  this.status = 'terminated';
  this.terminationDate = new Date();
  this.terminationReason = reason;
  this.isActive = false;
  return this;
};

// Method to reactivate user
userSchema.methods.reactivate = function() {
  this.status = 'active';
  this.isActive = true;
  this.suspensionDate = undefined;
  this.suspensionReason = undefined;
  return this;
};

// Virtual for user's full name
userSchema.virtual('fullName').get(function() {
  return this.getFullName();
});

// Virtual for KYC completion percentage
userSchema.virtual('kycCompletionPercentage').get(function() {
  const validation = this.validateKYC();
  const totalFields = 7; // Total required fields
  const completedFields = totalFields - validation.missingFields.length;
  return Math.round((completedFields / totalFields) * 100);
});

// Ensure virtual fields are serialized
userSchema.set('toJSON', {
  virtuals: true,
  transform: function(doc, ret) {
    delete ret.password;
    return ret;
  }
});

module.exports = mongoose.model('User', userSchema);
