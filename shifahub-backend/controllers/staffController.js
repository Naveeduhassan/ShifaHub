// controllers/staffController.js
import User from '../models/User.js';
import { body, validationResult } from 'express-validator';
import bcrypt from 'bcryptjs';

export const validateStaff = [
    body('name')
        .notEmpty().withMessage('Name is required')
        .trim()
        .isLength({ max: 100 }).withMessage('Name too long'),
    body('email')
        .isEmail().withMessage('Valid email is required')
        .normalizeEmail(),
    body('password')
        .optional()
        .isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('permissions')
        .optional()
        .isArray().withMessage('Permissions must be an array')
        .custom((value) => {
            const validPermissions = [
                'view_dashboard',
                'manage_medicines',
                'manage_sales',
                'manage_suppliers',
                'manage_customers',
                'view_reports',
                'manage_staff',
                'delete_records'
            ];
            return value.every(p => validPermissions.includes(p));
        }).withMessage('Invalid permission')
];

// ✅ Get All Staff (Owner only)
export const getStaff = async (req, res) => {
    try {
        const staff = await User.find({
            storeId: req.storeId,
            role: 'staff',
            isActive: true
        }).select('-password -__v');

        res.json({ staff });
    } catch (err) {
        console.error('Get Staff Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Add New Staff Member (Owner only)
export const addStaff = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    const { name, email, password, permissions } = req.body;
    const storeId = req.storeId;

    // ✅ Enforce Max Staff Limit
    try {
        const plan = req.store.subscriptionId?.planId;
        // If no plan (trial expired) or no active sub, strict mode says they shouldn't be here (middleware handles locking).
        // But double check limits just in case.
        if (plan) {
            const currentStaffCount = await User.countDocuments({ storeId, role: 'staff', isActive: true });
            if (currentStaffCount >= plan.maxStaff) {
                return res.status(400).json({
                    msg: `Upgrade Plan! You have reached your limit of ${plan.maxStaff} staff members.`
                });
            }
        }
    } catch (err) {
        console.error('Limit Check Error:', err);
        return res.status(500).json({ msg: 'Error checking limits' });
    }

    try {
        const existing = await User.findOne({ email });
        if (existing) {
            return res.status(400).json({ msg: 'Email already registered' });
        }

        // Hash password
        const hashedPassword = password
            ? await bcrypt.hash(password, 12)
            : await bcrypt.hash('default123', 12); // Temporary default

        const staff = new User({
            name,
            email,
            password: hashedPassword,
            role: 'staff',
            storeId,
            permissions: permissions || ['view_dashboard', 'manage_sales'],
            isActive: true
        });

        await staff.save();

        res.status(201).json({
            msg: 'Staff member added successfully',
            staff: {
                _id: staff._id,
                name: staff.name,
                email: staff.email,
                permissions: staff.permissions
            }
        });
    } catch (err) {
        console.error('Add Staff Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Update Staff Member (Owner only)
export const updateStaff = async (req, res) => {
    const { id } = req.params;
    const { name, email, permissions, isActive } = req.body;
    const storeId = req.storeId;

    try {
        // Find staff member
        const staff = await User.findOne({
            _id: id,
            storeId,
            role: 'staff'
        });

        if (!staff) {
            return res.status(404).json({ msg: 'Staff member not found' });
        }

        // Prevent updating to superAdmin/owner
        if (req.body.role && !['staff'].includes(req.body.role)) {
            return res.status(400).json({ msg: 'Invalid role for staff member' });
        }

        // Update fields
        if (name !== undefined) staff.name = name;
        if (email !== undefined) {
            // Check email uniqueness
            const existing = await User.findOne({ email, _id: { $ne: id } });
            if (existing) {
                return res.status(400).json({ msg: 'Email already in use' });
            }
            staff.email = email;
        }
        if (permissions !== undefined) staff.permissions = permissions;
        if (typeof isActive !== 'undefined') staff.isActive = isActive;

        await staff.save();

        res.json({
            msg: 'Staff member updated successfully',
            staff: {
                _id: staff._id,
                name: staff.name,
                email: staff.email,
                permissions: staff.permissions,
                isActive: staff.isActive
            }
        });
    } catch (err) {
        console.error('Update Staff Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Delete Staff Member (Owner only) - Soft Delete
export const deleteStaff = async (req, res) => {
    const { id } = req.params;
    const storeId = req.storeId;

    try {
        const staff = await User.findOne({
            _id: id,
            storeId,
            role: 'staff'
        });

        if (!staff) {
            return res.status(404).json({ msg: 'Staff member not found' });
        }

        staff.isActive = false;
        await staff.save();

        res.json({ msg: 'Staff member removed successfully' });
    } catch (err) {
        console.error('Delete Staff Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};

// ✅ Reset Staff Password (Owner only)
export const resetStaffPassword = async (req, res) => {
    const { id } = req.params;
    const { newPassword } = req.body;
    const storeId = req.storeId;

    if (!newPassword || newPassword.length < 6) {
        return res.status(400).json({ msg: 'Password must be at least 6 characters' });
    }

    try {
        const staff = await User.findOne({
            _id: id,
            storeId,
            role: 'staff'
        });

        if (!staff) {
            return res.status(404).json({ msg: 'Staff member not found' });
        }

        // ✅ CRITICAL: Hash password
        staff.password = await bcrypt.hash(newPassword, 12);
        await staff.save();

        res.json({ msg: 'Password reset successfully' });
    } catch (err) {
        console.error('Reset Password Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};