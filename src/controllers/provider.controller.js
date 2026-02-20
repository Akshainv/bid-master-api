const User = require('../models/User');
const ProviderDetails = require('../models/ProviderDetails');
const { freelancerRegisterSchema, companyRegisterSchema, providerLoginSchema } = require('../validators/provider.validator');
const bcrypt = require('bcryptjs');
const { sendVerificationEmail } = require('../utils/email');
const { verifyGoogleToken, verifyFacebookToken } = require('../utils/socialAuth');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');

/**
 * @desc    Register a new freelancer provider
 * @route   POST /api/provider/register/freelancer
 * @access  Public
 */
const registerFreelancer = async (req, res) => {
    let newUser;
    try {
        // 1. Validate input
        const { error, value } = freelancerRegisterSchema.validate(req.body, { abortEarly: false });
        if (error) {
            return res.status(400).json({
                success: false,
                message: 'Validation error',
                errors: error.details.map(err => ({ field: err.path[0], message: err.message }))
            });
        }

        const { email, password, phone, city, state, service_radius, years_of_experience, category, skills } = value;

        // 2. Check email exists
        const userExists = await User.findOne({ email });
        if (userExists) {
            return res.status(400).json({ success: false, message: 'Email already registered' });
        }

        // 3. Hash password
        const hashedPassword = await bcrypt.hash(password, 12);

        // 4. Handle work_samples
        let work_samples = [];
        if (req.files && req.files.length > 0) {
            work_samples = req.files.map(file => file.path);
        }

        // 5. Generate token
        const verificationToken = crypto.randomBytes(32).toString('hex');

        // 6. Save User
        newUser = new User({
            user_type: 'provider',
            email,
            password: hashedPassword,
            phone,
            city,
            state,
            email_verification_token: verificationToken,
            status: 'pending',
            email_verified: false
        });
        await newUser.save();

        // 7. Save ProviderDetails
        try {
            const providerDetails = new ProviderDetails({
                provider_id: newUser._id,
                account_type: 'freelancer',
                service_radius,
                years_of_experience,
                category,
                skills: skills.split(',').map(s => s.trim()),
                work_samples,
                approval_status: 'pending'
            });
            await providerDetails.save();
        } catch (pdError) {
            // Rollback User
            await User.findByIdAndDelete(newUser._id);
            throw pdError;
        }

        // 8. Send Verification Email
        await sendVerificationEmail(email, verificationToken, newUser._id);

        return res.status(201).json({
            success: true,
            message: 'Freelancer registration successful. Please verify your email.',
            data: {
                user_id: newUser._id,
                email: newUser.email,
                user_type: 'provider',
                account_type: 'freelancer',
                approval_status: 'pending',
                status: 'pending'
            }
        });
    } catch (error) {
        console.error(`Register Freelancer Error: ${error.message}`);
        return res.status(500).json({
            success: false,
            message: 'Server error',
            errors: [{ message: error.message }]
        });
    }
};

/**
 * @desc    Register a new company provider
 * @route   POST /api/provider/register/company
 * @access  Public
 */
const registerCompany = async (req, res) => {
    let newUser;
    try {
        // 1. Validate fields
        const { error, value } = companyRegisterSchema.validate(req.body, { abortEarly: false });
        if (error) {
            return res.status(400).json({
                success: false,
                message: 'Validation error',
                errors: error.details.map(err => ({ field: err.path[0], message: err.message }))
            });
        }

        // Check company documents
        if (!req.files || !req.files['company_documents'] || req.files['company_documents'].length === 0) {
            return res.status(400).json({ success: false, message: 'Company proof documents are required' });
        }

        const { email, password, phone, city, state, service_radius, years_of_experience, category, skills } = value;

        // 2. Check email
        const userExists = await User.findOne({ email });
        if (userExists) {
            return res.status(400).json({ success: false, message: 'Email already registered' });
        }

        // 3. Hash password
        const hashedPassword = await bcrypt.hash(password, 12);

        // 4. Collect file URLs
        const work_samples = req.files['work_samples'] ? req.files['work_samples'].map(f => f.path) : [];
        const company_documents = req.files['company_documents'].map(f => f.path);

        // 5. Generate token
        const verificationToken = crypto.randomBytes(32).toString('hex');

        // 6. Save User
        newUser = new User({
            user_type: 'provider',
            email,
            password: hashedPassword,
            phone,
            city,
            state,
            email_verification_token: verificationToken,
            status: 'pending',
            email_verified: false
        });
        await newUser.save();

        // 7. Save ProviderDetails
        try {
            const providerDetails = new ProviderDetails({
                provider_id: newUser._id,
                account_type: 'company',
                service_radius,
                years_of_experience,
                category,
                skills: skills.split(',').map(s => s.trim()),
                work_samples,
                company_documents,
                approval_status: 'pending'
            });
            await providerDetails.save();
        } catch (pdError) {
            await User.findByIdAndDelete(newUser._id);
            throw pdError;
        }

        // 8. Send Email
        await sendVerificationEmail(email, verificationToken, newUser._id);

        return res.status(201).json({
            success: true,
            message: 'Company registration successful. Please verify your email. Your account will be reviewed within 24-48 hours.',
            data: {
                user_id: newUser._id,
                email: newUser.email,
                user_type: 'provider',
                account_type: 'company',
                approval_status: 'pending',
                status: 'pending'
            }
        });
    } catch (error) {
        console.error(`Register Company Error: ${error.message}`);
        return res.status(500).json({
            success: false,
            message: 'Server error',
            errors: [{ message: error.message }]
        });
    }
};

/**
 * @desc    Login for providers
 * @route   POST /api/provider/login
 * @access  Public
 */
const loginProvider = async (req, res) => {
    try {
        const { error, value } = providerLoginSchema.validate(req.body);
        if (error) {
            return res.status(400).json({ success: false, message: error.details[0].message });
        }

        const { email, password } = value;

        const user = await User.findOne({ email });
        if (!user || user.user_type !== 'provider') {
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

        const providerDetails = await ProviderDetails.findOne({ provider_id: user._id });
        if (providerDetails.approval_status === 'pending') {
            return res.status(403).json({ success: false, message: 'Your provider account is under review' });
        }
        if (providerDetails.approval_status === 'rejected') {
            return res.status(403).json({ success: false, message: 'Your provider account has been rejected. Contact support.' });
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
                account_type: providerDetails.account_type,
                category: providerDetails.category,
                skills: providerDetails.skills,
                approval_status: providerDetails.approval_status
            }
        });
    } catch (error) {
        console.error(`Login Provider Error: ${error.message}`);
        return res.status(500).json({ success: false, message: 'Server error' });
    }
};

/**
 * @desc    Forgot password for providers
 * @route   POST /api/provider/forgot-password
 * @access  Public
 */
const forgotPasswordProvider = async (req, res) => {
    try {
        const { email } = req.body;
        const user = await User.findOne({ email });

        if (!user || user.user_type !== 'provider') {
            return res.status(200).json({
                success: true,
                message: 'If this email exists, a reset link has been sent.',
            });
        }

        const resetToken = crypto.randomBytes(32).toString('hex');
        user.password_reset_token = crypto.createHash('sha256').update(resetToken).digest('hex');
        user.password_reset_expires = Date.now() + 15 * 60 * 1000;

        await user.save();
        await sendVerificationEmail(email, resetToken, user._id); // Reusing verification for logic or add specialized util

        return res.status(200).json({
            success: true,
            message: 'If this email exists, a reset link has been sent.',
        });
    } catch (error) {
        console.error(`Forgot Password Provider Error: ${error.message}`);
        return res.status(500).json({ success: false, message: 'Server error' });
    }
};

/**
 * @desc    Reset password for providers
 * @route   POST /api/provider/reset-password
 * @access  Public
 */
const resetPasswordProvider = async (req, res) => {
    try {
        const { token, user_id, new_password } = req.body;
        const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

        const user = await User.findOne({
            _id: user_id,
            password_reset_token: hashedToken,
            password_reset_expires: { $gt: Date.now() }
        });

        if (!user) {
            return res.status(400).json({ success: false, message: 'Reset link is invalid or has expired' });
        }

        user.password = await bcrypt.hash(new_password, 12);
        user.password_reset_token = null;
        user.password_reset_expires = null;
        await user.save();

        return res.status(200).json({ success: true, message: 'Password reset successful. You can now log in.' });
    } catch (error) {
        console.error(`Reset Password Provider Error: ${error.message}`);
        return res.status(500).json({ success: false, message: 'Server error' });
    }
};

/**
 * @desc    Social Login (Google/Facebook)
 * @route   POST /api/provider/social-login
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
        if (user_type !== 'provider') {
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

            const providerDetails = await ProviderDetails.findOne({ provider_id: user._id });
            if (providerDetails) {
                if (providerDetails.approval_status === 'pending') {
                    return res.status(403).json({ success: false, message: 'Your provider account is under review' });
                }
                if (providerDetails.approval_status === 'rejected') {
                    return res.status(403).json({ success: false, message: 'Your provider account has been rejected. Contact support.' });
                }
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
                password: null,
                phone: 'pending',
                city: 'pending',
                state: 'pending',
                profile_image: picture,
                email_verified: true,
                status: 'pending'
            });
            await user.save();

            // Create ProviderDetails
            const providerDetails = new ProviderDetails({
                provider_id: user._id,
                account_type: null,
                service_radius: null,
                years_of_experience: null,
                category: null,
                skills: [],
                work_samples: [],
                company_documents: [],
                approval_status: 'pending'
            });
            await providerDetails.save();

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
    registerFreelancer,
    registerCompany,
    loginProvider,
    forgotPasswordProvider,
    resetPasswordProvider,
    socialLogin
};
