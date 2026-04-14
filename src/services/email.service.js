const nodemailer = require('nodemailer');
const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, FROM_EMAIL, NODE_ENV, FRONTEND_URL } = require('../config/env');
const logger = require('../config/logger');

const transporter = nodemailer.createTransport({
  service: SMTP_HOST === 'smtp.gmail.com' ? 'gmail' : undefined,
  host: SMTP_HOST === 'smtp.gmail.com' ? undefined : SMTP_HOST,
  port: SMTP_PORT,
  auth: SMTP_USER && SMTP_PASS ? {
    user: SMTP_USER,
    pass: SMTP_PASS,
  } : undefined,
});

/**
 * Send an email
 */
const sendEmail = async (options) => {
  const mailOptions = {
    from: FROM_EMAIL,
    to: options.to,
    subject: options.subject,
    text: options.text,
    html: options.html,
  };

  if (NODE_ENV === 'development' && (!SMTP_HOST || !SMTP_USER)) {
    logger.info(`[Email Mock] To: ${options.to} | Subject: ${options.subject}`);
    logger.info(`[Email Mock] Message: ${options.text}`);
    return;
  }

  try {
    const info = await transporter.sendMail(mailOptions);
    logger.info(`Email sent: ${info.messageId}`);
    return info;
  } catch (error) {
    logger.error(`Error sending email: ${error.message}`);
    // Re-throw with more context or as a standardized error
    const mailError = new Error(`Email delivery failed: ${error.message}`);
    mailError.statusCode = 500;
    throw mailError;
  }
};

/**
 * Send password reset email
 */
const sendResetPasswordEmail = async (email, token, origin) => {
  const baseUrl = origin || FRONTEND_URL;
  const resetUrl = `${baseUrl}/reset-password/${token}`;

  const subject = 'Password Reset Request';
  const text = `You are receiving this email because you (or someone else) have requested the reset of a password.
Please click on the following link, or paste this into your browser to complete the process:
${resetUrl}

If you did not request this, please ignore this email and your password will remain unchanged.`;

  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #334155;">
      <h2 style="color: #4f46e5;">Password Reset</h2>
      <p>You requested a password reset for your PMS account.</p>
      <div style="margin: 32px 0;">
        <a href="${resetUrl}" style="background-color: #4f46e5; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold;">Reset Password</a>
      </div>
      <p>Or copy and paste this link into your browser:</p>
      <p style="background: #f1f5f9; padding: 12px; border-radius: 4px; word-break: break-all;">${resetUrl}</p>
      <p style="font-size: 14px; color: #64748b; margin-top: 32px;">If you did not request this, please ignore this email.</p>
    </div>
  `;

  await sendEmail({ to: email, subject, text, html });
};

/**
 * Send task assignment email
 */
const sendTaskAssignmentEmail = async (user, task, projectName) => {
  const subject = `New Task Assigned: ${task.title}`;
  const text = `Hi ${user.name},\n\nYou have been assigned a new task: "${task.title}" in project "${projectName}".\n\nPriority: ${task.priority}\nDue Date: ${task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'Not set'}`;

  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #334155;">
      <h2 style="color: #4f46e5;">New Task Assigned</h2>
      <p>Hi <strong>${user.name}</strong>,</p>
      <p>You have been assigned a new task in <strong>${projectName}</strong>.</p>
      <div style="background: #f8fafc; padding: 20px; border-radius: 12px; border: 1px solid #e2e8f0; margin: 20px 0;">
        <h3 style="margin-top: 0; color: #1e293b;">${task.title}</h3>
        <p style="margin-bottom: 0;"><strong>Priority:</strong> ${task.priority}</p>
        <p style="margin-bottom: 0;"><strong>Due Date:</strong> ${task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'Not set'}</p>
      </div>
      <p style="font-size: 14px; color: #64748b;">Log in to PMS to view more details and start working on it.</p>
    </div>
  `;

  await sendEmail({ to: user.email, subject, text, html });
};

/**
 * Send task status update email
 */
const sendTaskStatusUpdateEmail = async (user, task, newStatus, updaterName) => {
  const subject = `Task Status Updated: ${task.title}`;
  const text = `Hi ${user.name},\n\nThe status of the task "${task.title}" has been updated to "${newStatus}" by ${updaterName}.`;

  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #334155;">
      <h2 style="color: #4f46e5;">Task Status Updated</h2>
      <p>Hi <strong>${user.name}</strong>,</p>
      <p>The status of a task you are involved in has been updated.</p>
      <div style="background: #f8fafc; padding: 20px; border-radius: 12px; border: 1px solid #e2e8f0; margin: 20px 0;">
        <h3 style="margin-top: 0; color: #1e293b;">${task.title}</h3>
        <p style="margin-bottom: 10px;"><strong>New Status:</strong> <span style="background: #e0e7ff; color: #4338ca; padding: 4px 12px; border-radius: 9999px; font-size: 12px; font-weight: bold; text-transform: uppercase;">${newStatus}</span></p>
        <p style="margin-bottom: 0; font-size: 14px; color: #64748b;">Updated by: ${updaterName}</p>
      </div>
    </div>
  `;

  await sendEmail({ to: user.email, subject, text, html });
};

/**
 * Send chat mention email
 */
const sendChatMentionEmail = async (user, projectName, message, senderName) => {
  const subject = `You were mentioned in ${projectName}`;
  const text = `Hi ${user.name},\n\n${senderName} mentioned you in the project "${projectName}":\n\n"${message}"`;

  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #334155;">
      <h2 style="color: #4f46e5;">You were mentioned</h2>
      <p>Hi <strong>${user.name}</strong>,</p>
      <p><strong>${senderName}</strong> mentioned you in the <strong>${projectName}</strong> chat:</p>
      <div style="background: #f8fafc; padding: 20px; border-radius: 12px; border: 1px solid #e2e8f0; margin: 20px 0; font-style: italic;">
        "${message}"
      </div>
      <p style="font-size: 14px; color: #64748b;">Click below to jump to the project chat.</p>
    </div>
  `;

  await sendEmail({ to: user.email, subject, text, html });
};

/**
 * Send project assignment email
 */
const sendProjectAssignmentEmail = async (user, project) => {
  const subject = `You've been added to a new project: ${project.name}`;
  const text = `Hi ${user.name},\n\nYou have been added as a member to the project "${project.name}".\n\nYou can now view tasks, participate in chat, and collaborate with the team.`;

  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #334155;">
      <h2 style="color: #4f46e5;">Added to Project</h2>
      <p>Hi <strong>${user.name}</strong>,</p>
      <p>You have been added as a member to the project <strong>${project.name}</strong>.</p>
      <div style="background: #f8fafc; padding: 20px; border-radius: 12px; border: 1px solid #e2e8f0; margin: 20px 0;">
        <p style="margin: 0;">You can now collaborate with the team, track your tasks, and stay updated on progress.</p>
      </div>
      <p style="font-size: 14px; color: #64748b;">Log in to PMS to get started.</p>
    </div>
  `;

  await sendEmail({ to: user.email, subject, text, html });
};

/**
 * Send invitation email to new team member
 */
const sendInvitationEmail = async (email, name, token, origin) => {
  const baseUrl = origin || FRONTEND_URL;
  const resetUrl = `${baseUrl}/reset-password/${token}`;

  const subject = 'Welcome to the Team! Set your password';
  const text = `Hi ${name},

You have been added to the PMS team. To get started, please click on the following link to create your password and set up your account:
${resetUrl}

This link will expire in 24 hours.

If you were not expecting this invitation, please ignore this email.`;

  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #334155; line-height: 1.6;">
      <div style="background-color: #4f46e5; padding: 32px; text-align: center; border-radius: 16px 16px 0 0;">
        <h1 style="color: white; margin: 0; font-size: 24px;">Welcome to the Team!</h1>
      </div>
      <div style="padding: 32px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 16px 16px; background-color: white;">
        <p style="font-size: 16px;">Hi <strong>${name}</strong>,</p>
        <p>You have been added to the Project Management System. To get started, please set up your password by clicking the button below:</p>
        <div style="margin: 32px 0; text-align: center;">
          <a href="${resetUrl}" style="background-color: #4f46e5; color: white; padding: 14px 28px; border-radius: 12px; text-decoration: none; font-weight: bold; display: inline-block; box-shadow: 0 4px 6px -1px rgba(79, 70, 229, 0.2);">Create My Password</a>
        </div>
        <p style="font-size: 14px; color: #64748b;">Or copy and paste this link into your browser:</p>
        <p style="background: #f8fafc; padding: 12px; border-radius: 8px; word-break: break-all; font-size: 12px; border: 1px solid #e2e8f0;">${resetUrl}</p>
        <p style="font-size: 14px; color: #64748b; margin-top: 32px;">This link will expire in 24 hours.</p>
      </div>
    </div>
  `;

  await sendEmail({ to: email, subject, text, html });
};

module.exports = {
  sendEmail,
  sendResetPasswordEmail,
  sendInvitationEmail,
  sendTaskAssignmentEmail,
  sendTaskStatusUpdateEmail,
  sendChatMentionEmail,
  sendProjectAssignmentEmail
};
