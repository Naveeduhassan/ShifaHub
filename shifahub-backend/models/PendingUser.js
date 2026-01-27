import mongoose from 'mongoose';

const PendingUserSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
    },
    email: {
        type: String,
        required: true,
        lowercase: true,
        trim: true,
    },
    password: {
        type: String, // Hashed password
        required: true,
    },
    otpCode: {
        type: String,
        required: true,
    },
    otpExpiry: {
        type: Date,
        required: true,
    },
    createdAt: {
        type: Date,
        default: Date.now,
        expires: 600, // 10 minutes (TTL index)
    },
});

export default mongoose.model('PendingUser', PendingUserSchema);
