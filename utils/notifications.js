const nodemailer = require('nodemailer');
const User = require('../models/User');

// Email configuration
const transporter = nodemailer.createTransport({
  service: 'gmail', // or your preferred email service
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// Notification types
const NOTIFICATION_TYPES = {
  TASK_APPROVED: 'task_approved',
  TASK_REJECTED: 'task_rejected',
  KYC_VERIFIED: 'kyc_verified',
  KYC_REJECTED: 'kyc_rejected',
  TEAM_TERMINATED: 'team_terminated',
  USER_SUSPENDED: 'user_suspended',
  USER_TERMINATED: 'user_terminated',
  BENEFIT_ELIGIBLE: 'benefit_eligible',
  SCORE_UPDATED: 'score_updated'
};

// Send email notification
async function sendEmailNotification(userId, type, data) {
  try {
    const user = await User.findById(userId);
    if (!user || !user.email) {
      console.error('User not found or no email address');
      return false;
    }

    const emailContent = generateEmailContent(type, data, user);
    
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: user.email,
      subject: emailContent.subject,
      html: emailContent.html
    };

    await transporter.sendMail(mailOptions);
    console.log(`Email notification sent to ${user.email} for ${type}`);
    return true;
  } catch (error) {
    console.error('Error sending email notification:', error);
    return false;
  }
}

// Generate email content based on notification type
function generateEmailContent(type, data, user) {
  const baseUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
  
  switch (type) {
    case NOTIFICATION_TYPES.TASK_APPROVED:
      return {
        subject: 'Task Approved - Gig Workers HR',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #4CAF50;">Task Approved!</h2>
            <p>Hello ${user.firstName},</p>
            <p>Your task "${data.taskTitle}" has been approved by your team leader.</p>
            <p><strong>Score:</strong> ${data.score}/100</p>
            <p><strong>Feedback:</strong> ${data.feedback || 'No feedback provided'}</p>
            <p>You can view more details in your dashboard.</p>
            <a href="${baseUrl}/dashboard" style="background-color: #4CAF50; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">View Dashboard</a>
          </div>
        `
      };

    case NOTIFICATION_TYPES.TASK_REJECTED:
      return {
        subject: 'Task Rejected - Gig Workers HR',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #f44336;">Task Rejected</h2>
            <p>Hello ${user.firstName},</p>
            <p>Your task "${data.taskTitle}" has been rejected by your team leader.</p>
            <p><strong>Reason:</strong> ${data.feedback || 'No reason provided'}</p>
            <p>Please review the feedback and resubmit if necessary.</p>
            <a href="${baseUrl}/dashboard" style="background-color: #2196F3; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">View Dashboard</a>
          </div>
        `
      };

    case NOTIFICATION_TYPES.KYC_VERIFIED:
      return {
        subject: 'KYC Verified - Gig Workers HR',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #4CAF50;">KYC Verification Complete!</h2>
            <p>Hello ${user.firstName},</p>
            <p>Your KYC documents have been verified and approved. You can now submit tasks and access all features.</p>
            <a href="${baseUrl}/dashboard" style="background-color: #4CAF50; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Access Dashboard</a>
          </div>
        `
      };

    case NOTIFICATION_TYPES.KYC_REJECTED:
      return {
        subject: 'KYC Rejected - Gig Workers HR',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #f44336;">KYC Verification Failed</h2>
            <p>Hello ${user.firstName},</p>
            <p>Your KYC documents have been rejected. Please review and resubmit the required documents.</p>
            <p><strong>Reason:</strong> ${data.reason || 'Please check your documents and try again'}</p>
            <a href="${baseUrl}/profile" style="background-color: #2196F3; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Update Profile</a>
          </div>
        `
      };

    case NOTIFICATION_TYPES.TEAM_TERMINATED:
      return {
        subject: 'Team Termination Notice - Gig Workers HR',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #f44336;">Team Termination Notice</h2>
            <p>Hello ${user.firstName},</p>
            <p>Your team "${data.teamName}" has been terminated.</p>
            <p><strong>Reason:</strong> ${data.reason || 'No reason provided'}</p>
            <p>Your account has been deactivated. Please contact your administrator for more information.</p>
          </div>
        `
      };

    case NOTIFICATION_TYPES.USER_SUSPENDED:
      return {
        subject: 'Account Suspended - Gig Workers HR',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #ff9800;">Account Suspended</h2>
            <p>Hello ${user.firstName},</p>
            <p>Your account has been suspended due to policy violations.</p>
            <p><strong>Reason:</strong> ${data.reason || 'Please contact your team leader for more information'}</p>
            <p>You cannot submit tasks until your account is reactivated.</p>
          </div>
        `
      };

    case NOTIFICATION_TYPES.USER_TERMINATED:
      return {
        subject: 'Account Terminated - Gig Workers HR',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #f44336;">Account Terminated</h2>
            <p>Hello ${user.firstName},</p>
            <p>Your account has been permanently terminated.</p>
            <p><strong>Reason:</strong> ${data.reason || 'Please contact your administrator for more information'}</p>
            <p>You no longer have access to the system.</p>
          </div>
        `
      };

    case NOTIFICATION_TYPES.BENEFIT_ELIGIBLE:
      return {
        subject: 'New Benefit Available - Gig Workers HR',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #4CAF50;">New Benefit Available!</h2>
            <p>Hello ${user.firstName},</p>
            <p>Congratulations! You are now eligible for a new benefit.</p>
            <p><strong>Benefit Type:</strong> ${data.benefitType}</p>
            <p><strong>Description:</strong> ${data.description}</p>
            <a href="${baseUrl}/benefits" style="background-color: #4CAF50; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">View Benefits</a>
          </div>
        `
      };

    case NOTIFICATION_TYPES.SCORE_UPDATED:
      return {
        subject: 'Score Updated - Gig Workers HR',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #2196F3;">Score Updated</h2>
            <p>Hello ${user.firstName},</p>
            <p>Your performance score has been updated.</p>
            <p><strong>New Score:</strong> ${data.newScore}</p>
            <p><strong>Previous Score:</strong> ${data.previousScore}</p>
            <p><strong>Change:</strong> ${data.change > 0 ? '+' : ''}${data.change}</p>
            <a href="${baseUrl}/scores" style="background-color: #2196F3; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">View Scores</a>
          </div>
        `
      };

    default:
      return {
        subject: 'Notification - Gig Workers HR',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2>Notification</h2>
            <p>Hello ${user.firstName},</p>
            <p>You have a new notification in your account.</p>
            <a href="${baseUrl}/dashboard" style="background-color: #2196F3; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">View Dashboard</a>
          </div>
        `
      };
  }
}

// Send notification to multiple users
async function sendBulkNotification(userIds, type, data) {
  const results = await Promise.allSettled(
    userIds.map(userId => sendEmailNotification(userId, type, data))
  );
  
  const successful = results.filter(result => result.status === 'fulfilled' && result.value).length;
  const failed = results.length - successful;
  
  console.log(`Bulk notification sent: ${successful} successful, ${failed} failed`);
  return { successful, failed };
}

// Send push notification (placeholder for mobile app integration)
async function sendPushNotification(userId, type, data) {
  // This would integrate with Firebase Cloud Messaging or similar service
  console.log(`Push notification for user ${userId}: ${type}`, data);
  return true;
}

// Send SMS notification (placeholder for SMS service integration)
async function sendSMSNotification(phoneNumber, message) {
  // This would integrate with Twilio, AWS SNS, or similar service
  console.log(`SMS to ${phoneNumber}: ${message}`);
  return true;
}

module.exports = {
  sendEmailNotification,
  sendBulkNotification,
  sendPushNotification,
  sendSMSNotification,
  NOTIFICATION_TYPES
};

