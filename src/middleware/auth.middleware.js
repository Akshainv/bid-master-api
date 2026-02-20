const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ProviderDetails = require('../models/ProviderDetails');

/**
 * Protect routes - Authentication
 */
const protect = async (req, res, next) => {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
        return res.status(401).json({ success: false, message: 'Access denied. No token provided.' });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const user = await User.findById(decoded.user_id);
        if (!user) {
            return res.status(401).json({ success: false, message: 'User no longer exists.' });
        }

        if (user.status === 'blocked') {
            return res.status(403).json({ success: false, message: 'Your account has been blocked. Contact support.' });
        }

        req.user = user;
        next();
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({ success: false, message: 'Session expired. Please log in again.' });
        }
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({ success: false, message: 'Invalid token. Please log in again.' });
        }
        return res.status(500).json({ success: false, message: 'Server error' });
    }
};

/**
 * Restrict to specific roles
 * @param  {...string} roles - Allowed roles
 */
const restrictTo = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.user_type)) {
            return res.status(403).json({ success: false, message: 'You do not have permission to perform this action.' });
        }
        next();
    };
};

/**
 * Check if email is verified
 */
const verifiedOnly = (req, res, next) => {
    if (!req.user.email_verified) {
        return res.status(403).json({ success: false, message: 'Please verify your email to access this resource.' });
    }
    next();
};

/**
 * Check if provider is approved
 */
const approvedProviderOnly = async (req, res, next) => {
    try {
        const providerDetails = await ProviderDetails.findOne({ provider_id: req.user._id });
        if (!providerDetails) {
            return res.status(403).json({ success: false, message: 'Provider profile not found.' });
        }

        if (providerDetails.approval_status !== 'approved') {
            return res.status(403).json({ success: false, message: 'Your provider account is pending approval.' });
        }

        next();
    } catch (error) {
        return res.status(500).json({ success: false, message: 'Server error' });
    }
};

module.exports = {
    protect,
    restrictTo,
    verifiedOnly,
    approvedProviderOnly
};
