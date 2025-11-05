// Nodemailer Service - Email sending using Nodemailer
const nodemailer = require('nodemailer');
require('dotenv').config();

// Create reusable transporter
const transporter = nodemailer.createTransport({
  service: process.env.EMAIL_SERVICE || 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD,
  },
});

// Verify transporter configuration
transporter.verify((error, success) => {
  if (error) {
    console.error('❌ Email transporter configuration error:', error);
  } else {
    console.log('✅ Email server is ready to send messages');
  }
});

/**
 * Send 2FA verification code via email
 * @param {string} recipientEmail - Recipient's email address
 * @param {string} code - 6-digit verification code
 * @param {string} userName - User's full name
 * @param {string} clinicName - Clinic name
 * @returns {Promise<Object>} - Result object with success status
 */
const send2FACodeViaNodemailer = async (recipientEmail, code, userName, clinicName = 'VSDiamond Dental Clinic') => {
  try {
    const mailOptions = {
      from: process.env.EMAIL_FROM || '"VSDiamond Dental Clinic" <noreply.vsdiamond@gmail.com>',
      to: recipientEmail,
      subject: 'Your 2FA Verification Code - VSDiamond Dental Clinic',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>2FA Verification Code</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #007bff; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
            .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 8px 8px; }
            .code { font-size: 32px; font-weight: bold; color: #007bff; text-align: center; margin: 20px 0; padding: 20px; background: white; border-radius: 8px; letter-spacing: 5px; }
            .warning { background: #fff3cd; border: 1px solid #ffeaa7; color: #856404; padding: 15px; border-radius: 5px; margin: 20px 0; }
            .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🔐 Two-Factor Authentication</h1>
              <p>${clinicName}</p>
            </div>
            <div class="content">
              <h2>Hello ${userName}!</h2>
              <p>You requested a two-factor authentication code for your dental clinic account.</p>
              
              <div class="code">${code}</div>
              
              <p><strong>Please enter this code in the verification window to complete your login.</strong></p>
              
              <div class="warning">
                <strong>⚠️ Important Security Information:</strong>
                <ul>
                  <li>This code will expire in 5 minutes</li>
                  <li>Never share this code with anyone</li>
                  <li>If you didn't request this code, please contact support immediately</li>
                </ul>
              </div>
              
              <p>If you're having trouble, you can request a new code or contact our support team.</p>
            </div>
            <div class="footer">
              <p>This is an automated message from ${clinicName}</p>
              <p>© ${new Date().getFullYear()} ${clinicName}. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `,
      text: `
        Two-Factor Authentication - ${clinicName}
        
        Hello ${userName}!
        
        Your verification code is: ${code}
        
        This code will expire in 5 minutes.
        
        If you didn't request this code, please contact support immediately.
        
        © ${new Date().getFullYear()} ${clinicName}. All rights reserved.
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    
    // Mask sensitive data in logs
    const maskedEmail = recipientEmail.replace(/(.{2}).*(@.*)/, '$1***$2');
    
    console.log('✅ 2FA code sent successfully:', {
      to: maskedEmail,
      messageId: info.messageId,
      timestamp: new Date().toISOString()
    });
    
    return {
      success: true,
      message: 'Verification code sent successfully',
      messageId: info.messageId,
    };
  } catch (error) {
    console.error('❌ Error sending 2FA code via Nodemailer:', error);
    return {
      success: false,
      message: 'Failed to send verification code',
      error: error.message,
    };
  }
};

/**
 * Send email verification
 * @param {string} recipientEmail - Recipient's email address
 * @param {string} verificationUrl - Verification URL
 * @param {string} userName - User's full name
 * @param {string} newEmail - New email address
 * @param {string} clinicName - Clinic name
 * @returns {Promise<Object>} - Result object with success status
 */
const sendEmailVerification = async (recipientEmail, verificationUrl, userName, newEmail, clinicName = 'VSDiamond Dental Clinic') => {
  try {
    const mailOptions = {
      from: process.env.EMAIL_FROM || '"VSDiamond Dental Clinic" <noreply.vsdiamond@gmail.com>',
      to: recipientEmail,
      subject: 'Verify Your Email Change - VSDiamond Dental Clinic',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>Email Verification</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #007bff; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
            .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 8px 8px; }
            .button { display: inline-block; background: #28a745; color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; margin: 20px 0; }
            .warning { background: #fff3cd; border: 1px solid #ffeaa7; color: #856404; padding: 15px; border-radius: 5px; margin: 20px 0; }
            .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>📧 Email Verification</h1>
              <p>${clinicName}</p>
            </div>
            <div class="content">
              <h2>Hello ${userName}!</h2>
              <p>You requested to change your email address to: <strong>${newEmail}</strong></p>
              
              <p>To complete this email change, please click the button below:</p>
              
              <div style="text-align: center;">
                <a href="${verificationUrl}" class="button">Verify Email Change</a>
              </div>
              
              <div class="warning">
                <strong>⚠️ Important Security Information:</strong>
                <ul>
                  <li>This verification link will expire in 24 hours</li>
                  <li>Only click this link if you requested this email change</li>
                  <li>If you didn't request this change, please contact support immediately</li>
                </ul>
              </div>
              
              <p>If the button doesn't work, you can copy and paste this link into your browser:</p>
              <p style="word-break: break-all; background: #e9ecef; padding: 10px; border-radius: 5px; font-family: monospace;">${verificationUrl}</p>
            </div>
            <div class="footer">
              <p>This is an automated message from ${clinicName}</p>
              <p>© ${new Date().getFullYear()} ${clinicName}. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `,
      text: `
        Email Verification - ${clinicName}
        
        Hello ${userName}!
        
        You requested to change your email address to: ${newEmail}
        
        To complete this email change, please visit this link:
        ${verificationUrl}
        
        This verification link will expire in 24 hours.
        
        If you didn't request this change, please contact support immediately.
        
        © ${new Date().getFullYear()} ${clinicName}. All rights reserved.
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    
    // Mask sensitive data in logs
    const maskedEmail = recipientEmail.replace(/(.{2}).*(@.*)/, '$1***$2');
    
    console.log('✅ Verification email sent successfully:', {
      to: maskedEmail,
      messageId: info.messageId,
      timestamp: new Date().toISOString()
    });
    
    return {
      success: true,
      message: 'Verification email sent successfully',
      messageId: info.messageId,
    };
  } catch (error) {
    console.error('❌ Error sending verification email via Nodemailer:', error);
    return {
      success: false,
      message: 'Failed to send verification email',
      error: error.message,
    };
  }
};

module.exports = {
  send2FACodeViaNodemailer,
  sendEmailVerification,
  transporter,
};

