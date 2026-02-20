const mongoose = require('mongoose');

const providerDetailsSchema = new mongoose.Schema({
    provider_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true
    },
    account_type: {
        type: String,
        enum: ['freelancer', 'company'],
        required: true
    },
    service_radius: {
        type: Number,
        required: true
    },
    years_of_experience: {
        type: Number,
        required: true
    },
    category: {
        type: String,
        required: true
    },
    skills: {
        type: [String],
        required: true
    },
    work_samples: {
        type: [String],
        default: []
    },
    company_documents: {
        type: [String],
        default: []
    },
    approval_status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending'
    },
    created_date: {
        type: Date,
        default: Date.now
    }
});

const ProviderDetails = mongoose.model('ProviderDetails', providerDetailsSchema);
module.exports = ProviderDetails;
