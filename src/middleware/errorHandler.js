/**
 * Global Error Handler
 */
const errorHandler = (err, req, res, next) => {
    let error = { ...err };
    error.message = err.message;

    // Log for developer
    console.error('Error Stack:', err.stack);

    // Mongoose ValidationError
    if (err.name === 'ValidationError') {
        const fieldErrors = Object.values(err.errors).map(val => ({
            field: val.path,
            message: val.message
        }));
        return res.status(400).json({
            success: false,
            message: 'Validation Error',
            errors: fieldErrors
        });
    }

    // MongoDB Duplicate Key (code 11000)
    if (err.code === 11000) {
        const field = Object.keys(err.keyValue)[0];
        return res.status(400).json({
            success: false,
            message: `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`,
            errors: []
        });
    }

    // JWT Errors
    if (err.name === 'TokenExpiredError') {
        return res.status(401).json({
            success: false,
            message: 'Session expired. Please log in again.',
            errors: []
        });
    }
    if (err.name === 'JsonWebTokenError') {
        return res.status(401).json({
            success: false,
            message: 'Invalid token. Please log in again.',
            errors: []
        });
    }

    // Multer Errors
    if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
            success: false,
            message: 'File size too large',
            errors: []
        });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
        return res.status(400).json({
            success: false,
            message: 'Too many files uploaded',
            errors: []
        });
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
        return res.status(400).json({
            success: false,
            message: 'Unexpected file field name',
            errors: []
        });
    }

    // Final Fallback
    res.status(err.status || 500).json({
        success: false,
        message: err.message || 'Internal Server Error',
        errors: []
    });
};

module.exports = errorHandler;
