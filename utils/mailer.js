const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 587),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

async function sendMail({ to, subject, html }) {
  if (!process.env.SMTP_HOST) {
    console.warn('SMTP not configured; skipping email send');
    return;
  }
  await transporter.sendMail({
    from: process.env.MAIL_FROM || 'no-reply@example.com',
    to,
    subject,
    html,
  });
}

function verificationEmail({ appUrl, token }) {
  const verifyLink = `${appUrl}/verify-email?token=${encodeURIComponent(token)}`;
  return {
    subject: 'Verify your email',
    html: `<p>Please verify your email by clicking the link below:</p>
           <p><a href="${verifyLink}">Verify Email</a></p>`
  };
}

function resetEmail({ appUrl, token }) {
  const resetLink = `${appUrl}/reset-password?token=${encodeURIComponent(token)}`;
  return {
    subject: 'Reset your password',
    html: `<p>You requested a password reset. Click the link below to set a new password:</p>
           <p><a href="${resetLink}">Reset Password</a></p>`
  };
}

module.exports = { sendMail, verificationEmail, resetEmail };


