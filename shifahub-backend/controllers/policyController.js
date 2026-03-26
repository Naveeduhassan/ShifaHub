// controllers/policyController.js
import Policy from '../models/Policy.js';

// ✅ Get Policy (Public)
export const getPolicy = async (req, res) => {
    try {
        const { type } = req.params;
        const policy = await Policy.findOne({ type });
        if (!policy) return res.status(404).json({ msg: 'Policy not found' });
        res.json(policy);
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Update Policy (Super Admin Only)
export const updatePolicy = async (req, res) => {
    try {
        const { type } = req.params;
        const { title, content, versionNotes } = req.body;

        const existingPolicy = await Policy.findOne({ type });
        const versionData = existingPolicy ? {
            content: existingPolicy.content,
            updatedAt: existingPolicy.lastUpdated || existingPolicy.updatedAt,
            updatedBy: existingPolicy.updatedBy,
            versionNotes: versionNotes || 'Baseline version'
        } : null;

        const policy = await Policy.findOneAndUpdate(
            { type },
            {
                $set: {
                    title,
                    content,
                    lastUpdated: Date.now(),
                    updatedBy: req.user.id
                },
                ...(versionData && { $push: { versions: versionData } })
            },
            { upsert: true, new: true }
        );

        res.json({ msg: 'Policy updated successfully', policy });
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Get All Policies (Super Admin)
export const getAllPolicies = async (req, res) => {
    try {
        const policies = await Policy.find();
        res.json(policies);
    } catch (err) {
        res.status(500).json({ msg: 'Server error' });
    }
};
