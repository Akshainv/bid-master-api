const nodemailer = require('nodemailer');
const dotenv = require('dotenv');

dotenv.config();

const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    secure: false, // true for 465, false for other ports
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});

/**
 * Generic email sender
 * @param {string} to - Recipient email
 * @param {string} subject - Email subject
 * @param {string} htmlContent - HTML content of the email
 */
const sendEmail = async (to, subject, htmlContent) => {
    const mailOptions = {
        from: `"BidMaster" <${process.env.EMAIL_USER}>`,
        to,
        subject,
        html: htmlContent,
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log(`Email sent to ${to}: ${subject}`);
    } catch (error) {
        console.error(`Error sending email to ${to}: ${error}`);
        // In production, consider throwing or retrying
    }
};

const sendVerificationEmail = async (email, token, userId) => {
    const verificationURL = `${process.env.CLIENT_URL}/verify-email?token=${token}&id=${userId}`;
    const subject = 'BidMaster Account Verification';
    const htmlContent = `
      <h1>Email Verification</h1>
      <p>Please click the link below to verify your email address:</p>
      <a href="${verificationURL}" target="_blank">Verify Email</a>
      <p>If you did not request this, please ignore this email.</p>
    `;
    await sendEmail(email, subject, htmlContent);
};

const sendPasswordResetEmail = async (email, token, userId) => {
    const resetURL = `${process.env.CLIENT_URL}/reset-password?token=${token}&id=${userId}`;
    const subject = 'BidMaster Password Reset';
    const htmlContent = `
      <h1>Password Reset</h1>
      <p>Please click the link below to reset your password. This link is valid for 15 minutes.</p>
      <a href="${resetURL}" target="_blank">Reset Password</a>
      <p>If you did not request this, please ignore this email.</p>
    `;
    await sendEmail(email, subject, htmlContent);
};

const sendPasswordChangedEmail = async (email) => {
    const subject = 'BidMaster Password Changed';
    const htmlContent = `
      <h1>Password Changed Successfully</h1>
      <p>Your BidMaster account password has been changed successfully.</p>
      <p>If you did not perform this action, please contact support immediately.</p>
    `;
    await sendEmail(email, subject, htmlContent);
};

module.exports = {
    sendEmail,
    sendVerificationEmail,
    sendPasswordResetEmail,
    sendPasswordChangedEmail
};
