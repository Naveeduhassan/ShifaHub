import User from '../models/User.js';
import { body, validationResult } from 'express-validator';
import bcrypt from 'bcryptjs';
import { logAudit } from '../services/auditService.js';
import { ALL_PERMISSIONS } from '../constants/permissions.js';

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
            return value.every(p => ALL_PERMISSIONS.includes(p));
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
        console.error('Staff Validation Errors:', JSON.stringify(errors.array(), null, 2));
        return res.status(400).json({
            msg: 'Validation failed',
            errors: errors.array()
        });
    }

    console.log('Add Staff Request Body:', JSON.stringify(req.body, null, 2));
    console.log('Store ID:', req.storeId);
    console.log('User Role:', req.user?.role);

    const { name, email, password, permissions, employeeId } = req.body;
    const storeId = req.storeId;

    // ✅ Enforce Max Staff Limit
    try {
        const plan = req.store?.subscriptionId?.planId;
        // If no plan, allow creation (trial users or stores without subscription limits)
        // The subscription middleware already blocks access if subscription is expired
        if (plan && plan.maxStaff) {
            const currentStaffCount = await User.countDocuments({ storeId, role: 'staff', isActive: true });
            if (currentStaffCount >= plan.maxStaff) {
                return res.status(400).json({
                    msg: `Upgrade Plan! You have reached your limit of ${plan.maxStaff} staff members.`
                });
            }
        }
    } catch (err) {
        console.error('Limit Check Error:', err);
        // Don't block staff creation if limit check fails, just log the error
        console.warn('Proceeding with staff creation despite limit check error');
    }

    try {
        const existing = await User.findOne({ email });
        if (existing) {
            if (existing.storeId && existing.storeId.toString() === storeId.toString()) {
                if (!existing.isActive) {
                    return res.status(400).json({
                        msg: 'This email belongs to a previous staff member who was removed. You can reactivate them from the inactive staff list (coming soon) or contact support.',
                        code: 'INACTIVE_STAFF_EXISTS'
                    });
                }
                return res.status(400).json({ msg: 'This staff member is already in your active list.' });
            }
            return res.status(400).json({ msg: 'This email is already registered with another store/account.' });
        }

        // Check duplicate Employee ID within store
        if (employeeId) {
            const existingId = await User.findOne({ storeId, employeeId });
            if (existingId) {
                return res.status(400).json({
                    msg: `Staff ID ${employeeId} is already assigned to ${existingId.name}.`
                });
            }
        }

        const staff = new User({
            name,
            email,
            password: password || 'default123', // Model's pre-save hook will hash this
            role: 'staff',
            storeId,
            permissions: permissions || ['view_dashboard', 'manage_sales'],
            isActive: true,
            employeeId: employeeId || `STAFF-${Math.floor(1000 + Math.random() * 9000)}` // Auto-gen if empty
        });

        await staff.save();

        // ✅ Log Audit
        await logAudit({
            storeId,
            staffId: req.user.id,
            action: 'STAFF_CREATED',
            details: `New staff member added: ${name} (${staff.employeeId})`,
            metadata: { staffId: staff._id, role: staff.role },
            req
        });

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
        console.error('Full Error:', err);
        res.status(500).json({ msg: 'Server error', error: err.message });
    }
};

// ✅ Update Staff Member (Owner only)
export const updateStaff = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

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

        // Set new password - model's pre-save hook will hash it
        staff.password = newPassword;
        await staff.save();

        res.json({ msg: 'Password reset successfully' });
    } catch (err) {
        console.error('Reset Password Error:', err.message);
        res.status(500).json({ msg: 'Server error' });
    }
};