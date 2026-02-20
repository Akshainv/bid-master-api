const Joi = require('joi');

const commonFields = {
    email: Joi.string().email().required().messages({
        'string.email': 'Please provide a valid email format',
        'any.required': 'Email is required'
    }),
    password: Joi.string()
        .min(8)
        .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/)
        .required()
        .messages({
            'string.min': 'Password must be at least 8 characters long',
            'string.pattern.base': 'Password must contain at least one uppercase letter and one number',
            'any.required': 'Password is required'
        }),
    phone: Joi.string()
        .length(10)
        .pattern(/^\d+$/)
        .required()
        .messages({
            'string.length': 'Phone number must be exactly 10 digits',
            'string.pattern.base': 'Phone number must contain only numbers',
            'any.required': 'Phone number is required'
        }),
    city: Joi.string().required().messages({
        'any.required': 'City is required'
    }),
    state: Joi.string().required().messages({
        'any.required': 'State is required'
    }),
    service_radius: Joi.number().min(1).max(500).required().messages({
        'number.min': 'Service radius must be at least 1 Km',
        'number.max': 'Service radius cannot exceed 500 Km',
        'any.required': 'Service radius is required'
    }),
    years_of_experience: Joi.number().min(0).max(60).required().messages({
        'number.min': 'Years of experience cannot be negative',
        'number.max': 'Years of experience cannot exceed 60 years',
        'any.required': 'Years of experience is required'
    }),
    category: Joi.string().required().messages({
        'any.required': 'Category is required'
    }),
    skills: Joi.string().required().messages({
        'any.required': 'Skills are required'
    })
};

const freelancerRegisterSchema = Joi.object({
    ...commonFields
});

const companyRegisterSchema = Joi.object({
    ...commonFields
});

const providerLoginSchema = Joi.object({
    email: Joi.string().email().required().messages({
        'string.email': 'Please provide a valid email format',
        'any.required': 'Email is required'
    }),
    password: Joi.string().required().messages({
        'any.required': 'Password is required'
    })
});

module.exports = {
    freelancerRegisterSchema,
    companyRegisterSchema,
    providerLoginSchema
};
