const express = require('express');
const router = express.Router();
const {
    registerFreelancer,
    registerCompany,
    loginProvider,
    forgotPasswordProvider,
    resetPasswordProvider,
    socialLogin
} = require('../controllers/provider.controller');
const { uploadWorkSamples, uploadProviderRegistration } = require('../middleware/upload.middleware');

/**
 * @swagger
 * /api/provider/register/freelancer:
 *   post:
 *     summary: Register new freelancer provider
 *     tags: [Provider Auth]
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               email: { type: string, format: email }
 *               password: { type: string }
 *               phone: { type: string }
 *               city: { type: string }
 *               state: { type: string }
 *               service_radius: { type: number }
 *               years_of_experience: { type: number }
 *               category: { type: string }
 *               skills: { type: string }
 *               work_samples: { type: array, items: { type: string, format: binary } }
 *     responses:
 *       201: { description: Registered successfully }
 */
router.post('/register/freelancer', uploadWorkSamples, registerFreelancer);

/**
 * @swagger
 * /api/provider/register/company:
 *   post:
 *     summary: Register new company provider
 *     tags: [Provider Auth]
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               email: { type: string, format: email }
 *               password: { type: string }
 *               phone: { type: string }
 *               city: { type: string }
 *               state: { type: string }
 *               service_radius: { type: number }
 *               years_of_experience: { type: number }
 *               category: { type: string }
 *               skills: { type: string }
 *               work_samples: { type: array, items: { type: string, format: binary } }
 *               company_documents: { type: array, items: { type: string, format: binary } }
 *     responses:
 *       201: { description: Registered successfully }
 */
router.post('/register/company', uploadProviderRegistration, registerCompany);

/**
 * @swagger
 * /api/provider/login:
 *   post:
 *     summary: Provider login
 *     tags: [Provider Auth]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email: { type: string }
 *               password: { type: string }
 *     responses:
 *       200: { description: Login successful }
 */
router.post('/login', loginProvider);

/**
 * @swagger
 * /api/provider/forgot-password:
 *   post:
 *     summary: Send reset link to provider email
 *     tags: [Provider Auth]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email: { type: string }
 *     responses:
 *       200: { description: Reset link sent }
 */
router.post('/forgot-password', forgotPasswordProvider);

/**
 * @swagger
 * /api/provider/reset-password:
 *   post:
 *     summary: Reset provider password
 *     tags: [Provider Auth]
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
router.post('/reset-password', resetPasswordProvider);

/**
 * @swagger
 * /api/provider/social-login:
 *   post:
 *     summary: Provider social login or auto-register
 *     tags: [Provider Auth]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               provider: { type: string, enum: [google, facebook] }
 *               token: { type: string }
 *               user_type: { type: string, enum: [provider] }
 *     responses:
 *       200: { description: Login successful }
 *       201: { description: Account created }
 */
router.post('/social-login', socialLogin);

module.exports = router;
