const User = require('../models/User');
const Score = require('../models/Score');
const Task = require('../models/Task');
const Benefit = require('../models/Benefit');

// Benefit types and their default rules
const BENEFIT_TYPES = {
  LOAN: 'loan',
  PROMOTION: 'promotion',
  BONUS: 'bonus',
  TRAINING: 'training',
  EQUIPMENT: 'equipment'
};

// Default eligibility rules for each benefit type
const DEFAULT_ELIGIBILITY_RULES = {
  [BENEFIT_TYPES.LOAN]: {
    minScore: 70,
    minTenure: 90, // days
    minTasksCompleted: 20,
    maxLoanAmount: 50000,
    scoreMultiplier: 1000, // score * multiplier = max loan amount
    requiredDocuments: ['id-proof', 'bank-details'],
    cooldownPeriod: 180 // days between loan applications
  },
  [BENEFIT_TYPES.PROMOTION]: {
    minScore: 85,
    minTenure: 180, // days
    minTasksCompleted: 50,
    minApprovalRate: 90, // percentage
    requiredSkills: ['leadership', 'communication'],
    maxPromotionsPerYear: 2
  },
  [BENEFIT_TYPES.BONUS]: {
    minScore: 60,
    minTenure: 30, // days
    minTasksCompleted: 10,
    bonusAmount: 5000,
    scoreMultiplier: 50, // score * multiplier = bonus amount
    maxBonusPerMonth: 1
  },
  [BENEFIT_TYPES.TRAINING]: {
    minScore: 50,
    minTenure: 60, // days
    minTasksCompleted: 15,
    maxTrainingPerYear: 3,
    requiredSkills: ['willingness-to-learn']
  },
  [BENEFIT_TYPES.EQUIPMENT]: {
    minScore: 40,
    minTenure: 30, // days
    minTasksCompleted: 5,
    maxEquipmentValue: 10000,
    scoreMultiplier: 100, // score * multiplier = max equipment value
    requiredDocuments: ['id-proof']
  }
};

// Calculate user's tenure in days
function calculateTenure(user) {
  const hireDate = new Date(user.hireDate);
  const now = new Date();
  const diffTime = Math.abs(now - hireDate);
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

// Calculate task completion rate
async function calculateTaskCompletionRate(userId) {
  const totalTasks = await Task.countDocuments({ workerId: userId });
  const approvedTasks = await Task.countDocuments({ 
    workerId: userId, 
    status: 'approved' 
  });
  
  return totalTasks > 0 ? (approvedTasks / totalTasks) * 100 : 0;
}

// Calculate average score over a period
async function calculateAverageScore(userId, days = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  
  const tasks = await Task.find({
    workerId: userId,
    status: 'approved',
    reviewedAt: { $gte: startDate }
  });
  
  if (tasks.length === 0) return 0;
  
  const totalScore = tasks.reduce((sum, task) => sum + task.score, 0);
  return totalScore / tasks.length;
}

// Check if user has required documents
function hasRequiredDocuments(user, requiredDocs) {
  if (!user.documents || user.documents.length === 0) return false;
  
  const userDocTypes = user.documents.map(doc => doc.type);
  return requiredDocs.every(docType => userDocTypes.includes(docType));
}

// Check if user has required skills
function hasRequiredSkills(user, requiredSkills) {
  if (!user.skills || user.skills.length === 0) return false;
  
  const userSkillNames = user.skills.map(skill => skill.name.toLowerCase());
  return requiredSkills.every(skill => 
    userSkillNames.includes(skill.toLowerCase())
  );
}

// Check cooldown period
async function checkCooldownPeriod(userId, benefitType, cooldownDays) {
  const recentApplication = await Benefit.findOne({
    userId,
    type: benefitType,
    status: { $in: ['approved', 'rejected'] },
    createdAt: { $gte: new Date(Date.now() - cooldownDays * 24 * 60 * 60 * 1000) }
  });
  
  return !recentApplication;
}

// Check monthly limit
async function checkMonthlyLimit(userId, benefitType, maxPerMonth) {
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);
  
  const monthlyApplications = await Benefit.countDocuments({
    userId,
    type: benefitType,
    status: 'approved',
    createdAt: { $gte: startOfMonth }
  });
  
  return monthlyApplications < maxPerMonth;
}

// Check yearly limit
async function checkYearlyLimit(userId, benefitType, maxPerYear) {
  const startOfYear = new Date();
  startOfYear.setMonth(0, 1);
  startOfYear.setHours(0, 0, 0, 0);
  
  const yearlyApplications = await Benefit.countDocuments({
    userId,
    type: benefitType,
    status: 'approved',
    createdAt: { $gte: startOfYear }
  });
  
  return yearlyApplications < maxPerYear;
}

// Main eligibility check function
async function checkEligibility(userId, benefitType, customRules = {}) {
  try {
    const user = await User.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    // Get rules (custom rules override default rules)
    const rules = { ...DEFAULT_ELIGIBILITY_RULES[benefitType], ...customRules };
    
    // Get user's current score
    const scoreRecord = await Score.findOne({ workerId: userId });
    const currentScore = scoreRecord ? scoreRecord.currentScore : 0;
    
    // Calculate metrics
    const tenure = calculateTenure(user);
    const taskCompletionRate = await calculateTaskCompletionRate(userId);
    const averageScore = await calculateAverageScore(userId);
    const totalTasksCompleted = await Task.countDocuments({ 
      workerId: userId, 
      status: 'approved' 
    });

    // Check basic eligibility criteria
    const eligibility = {
      isEligible: true,
      reasons: [],
      warnings: [],
      metrics: {
        currentScore,
        tenure,
        taskCompletionRate,
        averageScore,
        totalTasksCompleted
      },
      benefitAmount: 0,
      maxBenefitAmount: 0
    };

    // Check minimum score
    if (currentScore < rules.minScore) {
      eligibility.isEligible = false;
      eligibility.reasons.push(`Minimum score required: ${rules.minScore}, current: ${currentScore}`);
    }

    // Check minimum tenure
    if (tenure < rules.minTenure) {
      eligibility.isEligible = false;
      eligibility.reasons.push(`Minimum tenure required: ${rules.minTenure} days, current: ${tenure} days`);
    }

    // Check minimum tasks completed
    if (totalTasksCompleted < rules.minTasksCompleted) {
      eligibility.isEligible = false;
      eligibility.reasons.push(`Minimum tasks required: ${rules.minTasksCompleted}, completed: ${totalTasksCompleted}`);
    }

    // Check approval rate (if required)
    if (rules.minApprovalRate && taskCompletionRate < rules.minApprovalRate) {
      eligibility.isEligible = false;
      eligibility.reasons.push(`Minimum approval rate required: ${rules.minApprovalRate}%, current: ${taskCompletionRate.toFixed(2)}%`);
    }

    // Check required documents
    if (rules.requiredDocuments && !hasRequiredDocuments(user, rules.requiredDocuments)) {
      eligibility.isEligible = false;
      eligibility.reasons.push(`Required documents missing: ${rules.requiredDocuments.join(', ')}`);
    }

    // Check required skills
    if (rules.requiredSkills && !hasRequiredSkills(user, rules.requiredSkills)) {
      eligibility.isEligible = false;
      eligibility.reasons.push(`Required skills missing: ${rules.requiredSkills.join(', ')}`);
    }

    // Check cooldown period
    if (rules.cooldownPeriod && !(await checkCooldownPeriod(userId, benefitType, rules.cooldownPeriod))) {
      eligibility.isEligible = false;
      eligibility.reasons.push(`Cooldown period not met. Please wait ${rules.cooldownPeriod} days between applications.`);
    }

    // Check monthly limit
    if (rules.maxBonusPerMonth && !(await checkMonthlyLimit(userId, benefitType, rules.maxBonusPerMonth))) {
      eligibility.isEligible = false;
      eligibility.reasons.push(`Monthly limit exceeded. Maximum ${rules.maxBonusPerMonth} per month.`);
    }

    // Check yearly limit
    if (rules.maxPromotionsPerYear && !(await checkYearlyLimit(userId, benefitType, rules.maxPromotionsPerYear))) {
      eligibility.isEligible = false;
      eligibility.reasons.push(`Yearly limit exceeded. Maximum ${rules.maxPromotionsPerYear} per year.`);
    }

    // Calculate benefit amount if eligible
    if (eligibility.isEligible) {
      if (rules.scoreMultiplier) {
        eligibility.benefitAmount = Math.min(
          currentScore * rules.scoreMultiplier,
          rules.maxLoanAmount || rules.maxEquipmentValue || rules.bonusAmount || Infinity
        );
        eligibility.maxBenefitAmount = rules.maxLoanAmount || rules.maxEquipmentValue || rules.bonusAmount || Infinity;
      } else {
        eligibility.benefitAmount = rules.bonusAmount || 0;
        eligibility.maxBenefitAmount = rules.bonusAmount || 0;
      }
    }

    // Add warnings for near-eligibility
    if (currentScore < rules.minScore + 10) {
      eligibility.warnings.push(`Score is close to minimum requirement. Consider improving performance.`);
    }
    
    if (tenure < rules.minTenure + 30) {
      eligibility.warnings.push(`Tenure is close to minimum requirement.`);
    }

    return eligibility;
  } catch (error) {
    console.error('Error checking eligibility:', error);
    throw error;
  }
}

// Get all eligible benefits for a user
async function getAllEligibleBenefits(userId) {
  const eligibleBenefits = [];
  
  for (const benefitType of Object.keys(BENEFIT_TYPES)) {
    try {
      const eligibility = await checkEligibility(userId, BENEFIT_TYPES[benefitType]);
      if (eligibility.isEligible) {
        eligibleBenefits.push({
          type: BENEFIT_TYPES[benefitType],
          name: benefitType.charAt(0).toUpperCase() + benefitType.slice(1).toLowerCase(),
          eligibility,
          rules: DEFAULT_ELIGIBILITY_RULES[BENEFIT_TYPES[benefitType]]
        });
      }
    } catch (error) {
      console.error(`Error checking eligibility for ${benefitType}:`, error);
    }
  }
  
  return eligibleBenefits;
}

// Update benefit rules (admin function)
function updateBenefitRules(benefitType, newRules) {
  if (DEFAULT_ELIGIBILITY_RULES[benefitType]) {
    DEFAULT_ELIGIBILITY_RULES[benefitType] = {
      ...DEFAULT_ELIGIBILITY_RULES[benefitType],
      ...newRules
    };
    return true;
  }
  return false;
}

// Get current benefit rules
function getBenefitRules(benefitType) {
  return DEFAULT_ELIGIBILITY_RULES[benefitType] || null;
}

// Get all benefit rules
function getAllBenefitRules() {
  return DEFAULT_ELIGIBILITY_RULES;
}

module.exports = {
  checkEligibility,
  getAllEligibleBenefits,
  updateBenefitRules,
  getBenefitRules,
  getAllBenefitRules,
  BENEFIT_TYPES,
  calculateTenure,
  calculateTaskCompletionRate,
  calculateAverageScore
};

