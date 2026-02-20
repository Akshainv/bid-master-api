const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    user_type: {
        type: String,
        enum: ['customer', 'provider'],
        required: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: true
    },
    phone: {
        type: String,
        required: true
    },
    city: {
        type: String,
        required: true
    },
    state: {
        type: String,
        required: true
    },
    profile_image: {
        type: String,
        default: null
    },
    email_verified: {
        type: Boolean,
        default: false
    },
    email_verification_token: {
        type: String,
        default: null
    },
    password_reset_token: {
        type: String,
        default: null
    },
    password_reset_expires: {
        type: Date,
        default: null
    },
    status: {
        type: String,
        enum: ['active', 'pending', 'blocked'],
        default: 'pending'
    },
    created_date: {
        type: Date,
        default: Date.now
    }
});

// To match the user_id requirement in the prompt, mongoose uses _id by default which is an ObjectId.
// The prompt specifies user_id: ObjectId (auto). Mongoose handles this with _id.
// If the user explicitly needs a field named user_id, we can add a virtual or just use _id.
// Given "ObjectId (auto)", _id is the standard.

const User = mongoose.model('User', userSchema);
module.exports = User;
