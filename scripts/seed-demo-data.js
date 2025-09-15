const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import models
const User = require('../models/User');
const Team = require('../models/Team');
const Task = require('../models/Task');
const Score = require('../models/Score');
const Benefit = require('../models/Benefit');

// Demo data with KYC fields
const demoUsers = [
  {
    email: 'admin@company.com',
    password: 'password123',
    firstName: 'Admin',
    lastName: 'User',
    role: 'admin',
    phone: '+1234567890',
    isActive: true,
    status: 'active',
    kycStatus: 'verified'
  },
  {
    email: 'leader@company.com',
    password: 'password123',
    firstName: 'Sarah',
    lastName: 'Johnson',
    role: 'team-leader',
    phone: '+1234567891',
    isActive: true,
    status: 'active',
    kycStatus: 'verified',
    address: {
      street: '123 Main Street',
      city: 'San Francisco',
      state: 'CA',
      country: 'USA',
      postalCode: '94105'
    },
    governmentId: {
      type: 'passport',
      number: 'A12345678',
      issuingCountry: 'USA',
      expiryDate: new Date('2030-12-31')
    },
    skills: [
      { name: 'Leadership', level: 'expert', yearsOfExperience: 5 },
      { name: 'Project Management', level: 'advanced', yearsOfExperience: 3 }
    ],
    assignedRole: 'Team Leader',
    bankDetails: {
      accountNumber: '1234567890',
      bankName: 'Chase Bank',
      branchCode: '001',
      accountHolderName: 'Sarah Johnson',
      routingNumber: '021000021'
    }
  },
  {
    email: 'worker@company.com',
    password: 'password123',
    firstName: 'John',
    lastName: 'Doe',
    role: 'gig-worker',
    phone: '+1234567892',
    isActive: true,
    status: 'active',
    kycStatus: 'verified',
    address: {
      street: '456 Oak Avenue',
      city: 'San Francisco',
      state: 'CA',
      country: 'USA',
      postalCode: '94102'
    },
    governmentId: {
      type: 'national-id',
      number: 'SSN123456789',
      issuingCountry: 'USA'
    },
    skills: [
      { name: 'JavaScript', level: 'advanced', yearsOfExperience: 3 },
      { name: 'React', level: 'intermediate', yearsOfExperience: 2 },
      { name: 'Node.js', level: 'intermediate', yearsOfExperience: 2 }
    ],
    assignedRole: 'Full Stack Developer',
    bankDetails: {
      accountNumber: '2345678901',
      bankName: 'Wells Fargo',
      branchCode: '002',
      accountHolderName: 'John Doe',
      routingNumber: '121000248'
    },
    documents: [
      {
        type: 'id-proof',
        filename: 'id-proof-123.jpg',
        originalName: 'drivers_license.jpg',
        mimeType: 'image/jpeg',
        size: 1024000,
        url: '/uploads/kyc/id-proof-123.jpg',
        verified: true
      },
      {
        type: 'address-proof',
        filename: 'address-proof-123.pdf',
        originalName: 'utility_bill.pdf',
        mimeType: 'application/pdf',
        size: 512000,
        url: '/uploads/kyc/address-proof-123.pdf',
        verified: true
      }
    ]
  },
  {
    email: 'worker2@company.com',
    password: 'password123',
    firstName: 'Jane',
    lastName: 'Smith',
    role: 'gig-worker',
    phone: '+1234567893',
    isActive: true,
    status: 'active',
    kycStatus: 'verified',
    address: {
      street: '789 Pine Street',
      city: 'San Francisco',
      state: 'CA',
      country: 'USA',
      postalCode: '94103'
    },
    governmentId: {
      type: 'passport',
      number: 'B98765432',
      issuingCountry: 'USA',
      expiryDate: new Date('2029-06-15')
    },
    skills: [
      { name: 'UI/UX Design', level: 'expert', yearsOfExperience: 4 },
      { name: 'Figma', level: 'advanced', yearsOfExperience: 3 },
      { name: 'Adobe Creative Suite', level: 'intermediate', yearsOfExperience: 2 }
    ],
    assignedRole: 'UI/UX Designer',
    bankDetails: {
      accountNumber: '3456789012',
      bankName: 'Bank of America',
      branchCode: '003',
      accountHolderName: 'Jane Smith',
      routingNumber: '026009593'
    },
    documents: [
      {
        type: 'id-proof',
        filename: 'id-proof-456.jpg',
        originalName: 'passport.jpg',
        mimeType: 'image/jpeg',
        size: 1200000,
        url: '/uploads/kyc/id-proof-456.jpg',
        verified: true
      }
    ]
  },
  {
    email: 'worker3@company.com',
    password: 'password123',
    firstName: 'Mike',
    lastName: 'Wilson',
    role: 'gig-worker',
    phone: '+1234567894',
    isActive: true,
    status: 'suspended',
    kycStatus: 'verified',
    address: {
      street: '321 Elm Street',
      city: 'San Francisco',
      state: 'CA',
      country: 'USA',
      postalCode: '94104'
    },
    governmentId: {
      type: 'drivers-license',
      number: 'DL123456789',
      issuingCountry: 'USA',
      expiryDate: new Date('2028-03-20')
    },
    skills: [
      { name: 'Python', level: 'advanced', yearsOfExperience: 4 },
      { name: 'Data Analysis', level: 'intermediate', yearsOfExperience: 2 },
      { name: 'Machine Learning', level: 'beginner', yearsOfExperience: 1 }
    ],
    assignedRole: 'Data Analyst',
    bankDetails: {
      accountNumber: '4567890123',
      bankName: 'Citibank',
      branchCode: '004',
      accountHolderName: 'Mike Wilson',
      routingNumber: '021000089'
    },
    suspensionDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 days ago
    suspensionReason: 'Policy violation - late task submissions'
  },
  {
    email: 'worker4@company.com',
    password: 'password123',
    firstName: 'Emily',
    lastName: 'Brown',
    role: 'gig-worker',
    phone: '+1234567895',
    isActive: true,
    status: 'active',
    kycStatus: 'pending',
    address: {
      street: '654 Maple Drive',
      city: 'San Francisco',
      state: 'CA',
      country: 'USA',
      postalCode: '94101'
    },
    governmentId: {
      type: 'national-id',
      number: 'SSN987654321',
      issuingCountry: 'USA'
    },
    skills: [
      { name: 'Content Writing', level: 'advanced', yearsOfExperience: 3 },
      { name: 'SEO', level: 'intermediate', yearsOfExperience: 2 },
      { name: 'Social Media', level: 'intermediate', yearsOfExperience: 2 }
    ],
    assignedRole: 'Content Writer',
    bankDetails: {
      accountNumber: '5678901234',
      bankName: 'US Bank',
      branchCode: '005',
      accountHolderName: 'Emily Brown',
      routingNumber: '121000248'
    }
  }
];

const demoTeams = [
  {
    name: 'Development Team Alpha',
    description: 'Full-stack development and software engineering',
    department: 'Engineering',
    location: 'San Francisco',
    maxMembers: 25,
    status: 'active'
  },
  {
    name: 'Design Team Beta',
    description: 'UI/UX design and creative development',
    department: 'Design',
    location: 'New York',
    maxMembers: 15,
    status: 'active'
  },
  {
    name: 'Content Team Gamma',
    description: 'Content creation and marketing support',
    department: 'Marketing',
    location: 'Remote',
    maxMembers: 10,
    status: 'active'
  },
  {
    name: 'Data Team Delta',
    description: 'Data analysis and machine learning',
    department: 'Analytics',
    location: 'Austin',
    maxMembers: 12,
    status: 'terminated',
    terminatedAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
    terminationReason: 'Team restructuring'
  }
];

const demoTasks = [
  {
    title: 'E-commerce Website Development',
    description: 'Developed a complete e-commerce website with React frontend and Node.js backend. Implemented user authentication, payment processing, and admin dashboard.',
    duration: 12.5,
    priority: 'high',
    tags: ['web', 'development', 'e-commerce', 'react', 'nodejs'],
    status: 'approved',
    score: 92,
    scoreReason: 'excellent',
    attachments: [
      {
        filename: 'screenshot-1.jpg',
        originalName: 'homepage_screenshot.jpg',
        mimeType: 'image/jpeg',
        size: 2048000,
        url: '/uploads/tasks/screenshot-1.jpg',
        type: 'screenshot'
      }
    ]
  },
  {
    title: 'Mobile App UI Design',
    description: 'Created comprehensive UI/UX designs for a mobile banking application. Included wireframes, mockups, and interactive prototypes.',
    duration: 8.0,
    priority: 'high',
    tags: ['mobile', 'design', 'ui', 'ux', 'banking'],
    status: 'approved',
    score: 88,
    scoreReason: 'excellent',
    attachments: [
      {
        filename: 'design-mockup-1.fig',
        originalName: 'banking_app_mockup.fig',
        mimeType: 'application/figma',
        size: 5120000,
        url: '/uploads/tasks/design-mockup-1.fig',
        type: 'document'
      }
    ]
  },
  {
    title: 'Database Performance Optimization',
    description: 'Analyzed and optimized database queries for improved performance. Reduced query execution time by 60% and improved overall system responsiveness.',
    duration: 6.5,
    priority: 'medium',
    tags: ['database', 'optimization', 'performance', 'sql'],
    status: 'approved',
    score: 85,
    scoreReason: 'good'
  },
  {
    title: 'Content Strategy Documentation',
    description: 'Created comprehensive content strategy documentation including SEO guidelines, brand voice, and content calendar for Q1 2024.',
    duration: 4.0,
    priority: 'medium',
    tags: ['content', 'strategy', 'seo', 'documentation'],
    status: 'pending'
  },
  {
    title: 'Data Analysis Report',
    description: 'Conducted analysis of user behavior data and generated insights report with recommendations for product improvements.',
    duration: 7.0,
    priority: 'high',
    tags: ['data', 'analysis', 'insights', 'reporting'],
    status: 'rejected',
    score: 0,
    scoreReason: 'poor',
    feedback: 'Report lacks sufficient detail and actionable insights. Please revise and resubmit.'
  },
  {
    title: 'API Integration Testing',
    description: 'Performed comprehensive testing of third-party API integrations to ensure reliability and error handling.',
    duration: 5.5,
    priority: 'medium',
    tags: ['api', 'testing', 'integration', 'qa'],
    status: 'approved',
    score: 90,
    scoreReason: 'excellent'
  }
];

async function seedDatabase() {
  try {
    console.log('🌱 Starting database seeding...');

    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/gig-workers-hr');
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    await Promise.all([
      User.deleteMany({}),
      Team.deleteMany({}),
      Task.deleteMany({}),
      Score.deleteMany({}),
      Benefit.deleteMany({})
    ]);
    console.log('🧹 Cleared existing data');

    // Create users
    const createdUsers = [];
    for (const userData of demoUsers) {
      const user = new User(userData);
      await user.save();
      createdUsers.push(user);
      console.log(`👤 Created user: ${user.email} (${user.role})`);
    }

    // Create teams
    const createdTeams = [];
    const teamLeaders = createdUsers.filter(u => u.role === 'team-leader');
    const gigWorkers = createdUsers.filter(u => u.role === 'gig-worker');
    
    for (let i = 0; i < demoTeams.length; i++) {
      const teamData = demoTeams[i];
      const teamLeader = teamLeaders[0]; // Use first team leader for all teams
      
      const team = new Team({
        ...teamData,
        teamLeaderId: teamLeader._id
      });
      
      // Add team leader to team
      team.addMember(teamLeader._id, 'team-leader');
      
      // Add gig workers to teams based on their roles
      if (i === 0) { // Development Team
        const devWorkers = gigWorkers.filter(w => 
          w.assignedRole === 'Full Stack Developer' || 
          w.assignedRole === 'Data Analyst'
        );
        devWorkers.forEach(worker => {
          team.addMember(worker._id, 'gig-worker');
        });
      } else if (i === 1) { // Design Team
        const designWorkers = gigWorkers.filter(w => 
          w.assignedRole === 'UI/UX Designer'
        );
        designWorkers.forEach(worker => {
          team.addMember(worker._id, 'gig-worker');
        });
      } else if (i === 2) { // Content Team
        const contentWorkers = gigWorkers.filter(w => 
          w.assignedRole === 'Content Writer'
        );
        contentWorkers.forEach(worker => {
          team.addMember(worker._id, 'gig-worker');
        });
      }
      
      await team.save();
      createdTeams.push(team);
      console.log(`🏢 Created team: ${team.name} (${team.status})`);
    }

    // Update users with team IDs
    const devTeam = createdTeams[0];
    const designTeam = createdTeams[1];
    const contentTeam = createdTeams[2];
    
    // Assign team leader to dev team
    const teamLeader = createdUsers.find(u => u.role === 'team-leader');
    teamLeader.teamId = devTeam._id;
    await teamLeader.save();
    
    // Assign gig workers to appropriate teams
    const devWorkers = gigWorkers.filter(w => 
      w.assignedRole === 'Full Stack Developer' || 
      w.assignedRole === 'Data Analyst'
    );
    const designWorkers = gigWorkers.filter(w => 
      w.assignedRole === 'UI/UX Designer'
    );
    const contentWorkers = gigWorkers.filter(w => 
      w.assignedRole === 'Content Writer'
    );

    for (const worker of devWorkers) {
      worker.teamId = devTeam._id;
      await worker.save();
    }
    for (const worker of designWorkers) {
      worker.teamId = designTeam._id;
      await worker.save();
    }
    for (const worker of contentWorkers) {
      worker.teamId = contentTeam._id;
      await worker.save();
    }

    // Create tasks
    const createdTasks = [];
    for (let i = 0; i < demoTasks.length; i++) {
      const taskData = demoTasks[i];
      const worker = gigWorkers[i % gigWorkers.length]; // Distribute tasks among workers
      const team = createdTeams[0]; // Use dev team for all tasks
      
      const task = new Task({
        ...taskData,
        workerId: worker._id,
        teamId: team._id,
        date: new Date(Date.now() - (i * 2 * 24 * 60 * 60 * 1000)) // Different dates
      });
      
      if (taskData.status === 'approved') {
        task.reviewedBy = teamLeader._id;
        task.reviewedAt = new Date();
        task.feedback = 'Great work! Keep it up.';
      } else if (taskData.status === 'rejected') {
        task.reviewedBy = teamLeader._id;
        task.reviewedAt = new Date();
        task.feedback = taskData.feedback;
      }
      
      await task.save();
      createdTasks.push(task);
      console.log(`📋 Created task: ${task.title} (${task.status})`);
    }

    // Create scores
    for (const worker of gigWorkers) {
      const baseScore = 70 + Math.floor(Math.random() * 25); // Random score between 70-95
      const score = new Score({
        workerId: worker._id,
        teamId: worker.teamId,
        currentScore: baseScore,
        totalTasks: Math.floor(Math.random() * 10) + 5,
        approvedTasks: Math.floor(Math.random() * 8) + 4,
        averageTaskScore: baseScore + Math.floor(Math.random() * 10) - 5,
        totalHours: Math.floor(Math.random() * 50) + 20,
        performanceMetrics: {
          punctuality: 80 + Math.floor(Math.random() * 20),
          quality: 75 + Math.floor(Math.random() * 20),
          communication: 70 + Math.floor(Math.random() * 20),
          reliability: 85 + Math.floor(Math.random() * 15)
        }
      });
      
      await score.save();
      console.log(`📊 Created score for: ${worker.email} (${score.currentScore})`);
    }

    // Create benefits
    const benefitTypes = ['loan', 'promotion', 'bonus', 'training', 'equipment'];
    for (const worker of gigWorkers) {
      const score = await Score.findOne({ workerId: worker._id });
      
      for (const benefitType of benefitTypes) {
        const benefit = new Benefit({
          userId: worker._id,
          teamId: worker.teamId,
          type: benefitType,
          status: Math.random() > 0.3 ? 'pending' : 'approved', // 70% pending, 30% approved
          requestedAmount: Math.floor(Math.random() * 10000) + 1000,
          approvedAmount: Math.random() > 0.3 ? Math.floor(Math.random() * 8000) + 1000 : null,
          notes: `Application for ${benefitType} benefit`,
          eligibilityData: {
            isEligible: true,
            currentScore: score.currentScore,
            tenure: 6
          }
        });
        
        if (benefit.status === 'approved') {
          benefit.approvedBy = teamLeader._id;
          benefit.approvedAt = new Date();
          benefit.approvedAmount = benefit.requestedAmount;
        }
        
        await benefit.save();
        console.log(`🎁 Created ${benefitType} benefit for: ${worker.email} (${benefit.status})`);
      }
    }

    console.log('\n🎉 Database seeding completed successfully!');
    console.log('\n📋 Demo Data Summary:');
    console.log(`- Users: ${createdUsers.length} (1 Admin, 1 Team Leader, ${gigWorkers.length} Gig Workers)`);
    console.log(`- Teams: ${createdTeams.length} (3 Active, 1 Terminated)`);
    console.log(`- Tasks: ${createdTasks.length} (${createdTasks.filter(t => t.status === 'approved').length} Approved, ${createdTasks.filter(t => t.status === 'pending').length} Pending, ${createdTasks.filter(t => t.status === 'rejected').length} Rejected)`);
    console.log(`- Scores: ${gigWorkers.length}`);
    console.log(`- Benefits: ${gigWorkers.length * benefitTypes.length}`);
    
    console.log('\n🔑 Demo Login Credentials:');
    console.log('Admin: admin@company.com / password123');
    console.log('Team Leader: leader@company.com / password123');
    console.log('Gig Worker (Verified): worker@company.com / password123');
    console.log('Gig Worker (Suspended): worker3@company.com / password123');
    console.log('Gig Worker (KYC Pending): worker4@company.com / password123');
    
    console.log('\n📊 User Status Summary:');
    console.log(`- Active: ${createdUsers.filter(u => u.status === 'active').length}`);
    console.log(`- Suspended: ${createdUsers.filter(u => u.status === 'suspended').length}`);
    console.log(`- KYC Verified: ${createdUsers.filter(u => u.kycStatus === 'verified').length}`);
    console.log(`- KYC Pending: ${createdUsers.filter(u => u.kycStatus === 'pending').length}`);
    
    console.log('\n🚀 You can now start the application and test the system!');

  } catch (error) {
    console.error('❌ Error seeding database:', error);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
    process.exit(0);
  }
}

// Run the seeding
seedDatabase();