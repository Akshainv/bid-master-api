const User = require('../models/User');
const { registerSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema } = require('../validators/customer.validator');
const hashPassword = require('../utils/hashPassword');
const { sendVerificationEmail, sendPasswordResetEmail, sendPasswordChangedEmail } = require('../utils/email');
const { verifyGoogleToken, verifyFacebookToken } = require('../utils/socialAuth');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// @desc    Register a new customer
// @route   POST /api/customer/register
// @access  Public
const registerCustomer = async (req, res) => {
    try {
        // 1. Validate input fields
        const { error, value } = registerSchema.validate(req.body, { abortEarly: false });
        if (error) {
            const fieldErrors = error.details.map((err) => ({
                field: err.path[0],
                message: err.message,
            }));
            return res.status(400).json({
                success: false,
                message: 'Validation error',
                errors: fieldErrors,
            });
        }

        const { email, password, phone, city, state } = value;

        // 2. Check if email already exists
        const userExists = await User.findOne({ email });
        if (userExists) {
            return res.status(400).json({
                success: false,
                message: 'Email already registered',
                errors: [{ field: 'email', message: 'Email already registered' }],
            });
        }

        // 3. Hash password
        const hashedPassword = await hashPassword(password);

        // 4. Handle profile_image if uploaded
        let profile_image = null;
        if (req.file) {
            profile_image = req.file.path; // Cloudinary URL
        }

        // 5. Generate email verification token
        const verificationToken = crypto.randomBytes(32).toString('hex');

        // 6. Save new customer to Users collection
        const newUser = new User({
            user_type: 'customer',
            email,
            password: hashedPassword,
            phone,
            city,
            state,
            profile_image,
            email_verification_token: verificationToken,
            status: 'pending',
            email_verified: false,
        });

        await newUser.save();

        // 7. Send verification email
        await sendVerificationEmail(email, verificationToken, newUser._id);

        // 8. Return 201 response
        return res.status(201).json({
            success: true,
            message: 'Registration successful. Please verify your email.',
            data: {
                user_id: newUser._id,
                email: newUser.email,
                user_type: newUser.user_type,
                status: newUser.status,
            },
        });
    } catch (error) {
        console.error(`Register Customer Error: ${error.message}`);
        return res.status(500).json({
            success: false,
            message: 'Server error',
            errors: [{ message: error.message }],
        });
    }
};

// @desc    Login for customers
// @route   POST /api/customer/login
// @access  Public
const loginCustomer = async (req, res) => {
    try {
        const { error, value } = loginSchema.validate(req.body);
        if (error) {
            return res.status(400).json({ success: false, message: error.details[0].message });
        }

        const { email, password } = value;

        const user = await User.findOne({ email });
        if (!user || user.user_type !== 'customer') {
            return res.status(401).json({ success: false, message: 'Invalid email or password' });
        }

        if (!user.email_verified) {
            return res.status(403).json({ success: false, message: 'Please verify your email before logging in' });
        }

        if (user.status === 'pending') {
            return res.status(403).json({ success: false, message: 'Your account is pending verification' });
        }

        if (user.status === 'blocked') {
            return res.status(403).json({ success: false, message: 'Your account has been blocked. Contact support.' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: 'Invalid email or password' });
        }

        const token = jwt.sign(
            { user_id: user._id, email: user.email, user_type: user.user_type },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRE || '1d' }
        );

        return res.status(200).json({
            success: true,
            message: 'Login successful',
            token,
            data: {
                user_id: user._id,
                email: user.email,
                user_type: user.user_type,
                phone: user.phone,
                city: user.city,
                state: user.state,
                profile_image: user.profile_image,
                status: user.status,
            }
        });
    } catch (error) {
        console.error(`Login Customer Error: ${error.message}`);
        return res.status(500).json({ success: false, message: 'Server error' });
    }
};

// @desc    Verify email address
// @route   GET /api/customer/verify-email
// @access  Public
const verifyEmail = async (req, res) => {
    try {
        const { token, id } = req.query;

        if (!token || !id) {
            return res.status(400).json({
                success: false,
                message: 'Invalid verification link',
            });
        }

        const user = await User.findOne({ _id: id, email_verification_token: token });

        if (!user) {
            return res.status(400).json({
                success: false,
                message: 'Invalid or expired verification token',
            });
        }

        user.email_verified = true;
        user.status = 'active';
        user.email_verification_token = null;
        await user.save();

        return res.status(200).json({
            success: true,
            message: 'Email verified successfully. You can now login.',
        });
    } catch (error) {
        console.error(`Verify Email Error: ${error.message}`);
        return res.status(500).json({
            success: false,
            message: 'Server error',
        });
    }
};

// @desc    Forgot password
// @route   POST /api/customer/forgot-password
// @access  Public
const forgotPassword = async (req, res) => {
    try {
        const { error, value } = forgotPasswordSchema.validate(req.body);
        if (error) {
            return res.status(400).json({ success: false, message: error.details[0].message });
        }

        const { email } = value;
        const user = await User.findOne({ email });

        // Security: Don't reveal if user exists
        if (!user) {
            return res.status(200).json({
                success: true,
                message: 'If this email exists, a reset link has been sent.',
            });
        }

        const resetToken = crypto.randomBytes(32).toString('hex');
        user.password_reset_token = crypto.createHash('sha256').update(resetToken).digest('hex');
        user.password_reset_expires = Date.now() + 15 * 60 * 1000; // 15 mins

        await user.save();

        await sendPasswordResetEmail(email, resetToken, user._id);

        return res.status(200).json({
            success: true,
            message: 'If this email exists, a reset link has been sent.',
        });
    } catch (error) {
        console.error(`Forgot Password Error: ${error.message}`);
        return res.status(500).json({ success: false, message: 'Server error' });
    }
};

// @desc    Reset password
// @route   POST /api/customer/reset-password
// @access  Public
const resetPassword = async (req, res) => {
    try {
        const { error, value } = resetPasswordSchema.validate(req.body);
        if (error) {
            return res.status(400).json({ success: false, message: error.details[0].message });
        }

        const { token, user_id, new_password } = value;
        const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

        const user = await User.findOne({
            _id: user_id,
            password_reset_token: hashedToken,
            password_reset_expires: { $gt: Date.now() }
        });

        if (!user) {
            return res.status(400).json({
                success: false,
                message: 'Reset link is invalid or has expired',
            });
        }

        user.password = await hashPassword(new_password);
        user.password_reset_token = null;
        user.password_reset_expires = null;
        await user.save();

        await sendPasswordChangedEmail(user.email);

        return res.status(200).json({
            success: true,
            message: 'Password reset successful. You can now log in.',
        });
    } catch (error) {
        console.error(`Reset Password Error: ${error.message}`);
        return res.status(500).json({ success: false, message: 'Server error' });
    }
};

/**
 * @desc    Social Login (Google/Facebook)
 * @route   POST /api/customer/social-login
 * @access  Public
 */
const socialLogin = async (req, res) => {
    try {
        const { provider, token, user_type } = req.body;

        // 1. Validate
        if (!provider || !['google', 'facebook'].includes(provider)) {
            return res.status(400).json({ success: false, message: 'Provider must be google or facebook' });
        }
        if (!token) {
            return res.status(400).json({ success: false, message: 'Token is required' });
        }
        if (user_type !== 'customer') {
            return res.status(400).json({ success: false, message: 'Invalid user type for this endpoint' });
        }

        // 2. Verify
        let socialData;
        try {
            if (provider === 'google') socialData = await verifyGoogleToken(token);
            else socialData = await verifyFacebookToken(token);
        } catch (err) {
            return res.status(401).json({ success: false, message: 'Invalid or expired social login token' });
        }

        if (!socialData.email) {
            return res.status(400).json({ success: false, message: 'Could not retrieve email from social account. Please use email registration instead.' });
        }

        const { email, name, picture } = socialData;

        // 3. Find/Create
        let user = await User.findOne({ email });

        if (user) {
            // Scenario A: Existing User
            if (user.status === 'blocked') {
                return res.status(403).json({ success: false, message: 'Your account has been blocked. Contact support.' });
            }
            if (user.user_type !== user_type) {
                return res.status(400).json({ success: false, message: 'This email is registered as a different account type' });
            }

            const jwtToken = jwt.sign(
                { user_id: user._id, email: user.email, user_type: user.user_type },
                process.env.JWT_SECRET,
                { expiresIn: process.env.JWT_EXPIRE || '1d' }
            );

            return res.status(200).json({
                success: true,
                message: 'Login successful',
                token: jwtToken,
                is_new_user: false,
                data: {
                    user_id: user._id,
                    email: user.email,
                    user_type: user.user_type,
                    status: user.status,
                    profile_image: user.profile_image
                }
            });
        } else {
            // Scenario B: Auto-register
            user = new User({
                user_type,
                email,
                password: null, // Social users don't have passwords initially
                phone: 'pending', // Requires profile completion
                city: 'pending',
                state: 'pending',
                profile_image: picture,
                email_verified: true,
                status: 'active'
            });
            await user.save();

            const jwtToken = jwt.sign(
                { user_id: user._id, email: user.email, user_type: user.user_type },
                process.env.JWT_SECRET,
                { expiresIn: process.env.JWT_EXPIRE || '1d' }
            );

            return res.status(201).json({
                success: true,
                message: 'Account created successfully via social login',
                token: jwtToken,
                is_new_user: true,
                requires_profile_completion: true,
                data: {
                    user_id: user._id,
                    email: user.email,
                    user_type: user.user_type,
                    status: user.status,
                    profile_image: user.profile_image
                }
            });
        }
    } catch (error) {
        console.error(`Social Login Error: ${error.message}`);
        return res.status(500).json({ success: false, message: 'Server error' });
    }
};

module.exports = {
    registerCustomer,
    loginCustomer,
    verifyEmail,
    forgotPassword,
    resetPassword,
    socialLogin
};
