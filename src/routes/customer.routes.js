const express = require('express');
const router = express.Router();
const {
    registerCustomer,
    verifyEmail,
    loginCustomer,
    forgotPassword,
    resetPassword,
    socialLogin
} = require('../controllers/customer.controller');
const { uploadProfileImage } = require('../middleware/upload.middleware');

/**
 * @swagger
 * /api/customer/register:
 *   post:
 *     summary: Register a new customer account
 *     tags: [Customer Auth]
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               email: { type: string, format: email }
 *               password: { type: string, minLength: 8 }
 *               phone: { type: string }
 *               city: { type: string }
 *               state: { type: string }
 *               profile_image: { type: string, format: binary }
 *     responses:
 *       201: { description: Registered successfully }
 */
router.post('/register', uploadProfileImage, registerCustomer);

/**
 * @swagger
 * /api/customer/verify-email:
 *   get:
 *     summary: Verify customer email from link
 *     tags: [Customer Auth]
 *     parameters:
 *       - in: query
 *         name: token
 *         required: true
 *       - in: query
 *         name: id
 *         required: true
 *     responses:
 *       200: { description: Email verified }
 */
router.get('/verify-email', verifyEmail);

/**
 * @swagger
 * /api/customer/login:
 *   post:
 *     summary: Customer login
 *     tags: [Customer Auth]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email: { type: string, format: email }
 *               password: { type: string }
 *     responses:
 *       200: { description: Login successful }
 */
router.post('/login', loginCustomer);

/**
 * @swagger
 * /api/customer/forgot-password:
 *   post:
 *     summary: Send reset link to customer email
 *     tags: [Customer Auth]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email: { type: string, format: email }
 *     responses:
 *       200: { description: Reset link sent }
 */
router.post('/forgot-password', forgotPassword);

/**
 * @swagger
 * /api/customer/reset-password:
 *   post:
 *     summary: Reset customer password
 *     tags: [Customer Auth]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               token: { type: string }
 *               user_id: { type: string }
 *               new_password: { type: string }
 *               confirm_password: { type: string }
 *     responses:
 *       200: { description: Password reset successful }
 */
router.post('/reset-password', resetPassword);

/**
 * @swagger
 * /api/customer/social-login:
 *   post:
 *     summary: Customer social login or auto-register
 *     tags: [Customer Auth]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               provider: { type: string, enum: [google, facebook] }
 *               token: { type: string }
 *               user_type: { type: string, enum: [customer] }
 *     responses:
 *       200: { description: Login successful }
 *       201: { description: Account created }
 */
router.post('/social-login', socialLogin);

module.exports = router;
