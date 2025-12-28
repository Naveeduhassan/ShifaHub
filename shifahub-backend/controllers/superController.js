// controllers/superController.js
import Store from '../models/Store.js';
import User from '../models/User.js';
import Sale from '../models/Sale.js';

// Create New Store + Owner Account
export const createStore = async (req, res) => {
  const { name, address, phone, ownerName, ownerEmail, ownerPassword } = req.body;

  try {
    // Create Owner User
    let user = await User.findOne({ email: ownerEmail });
    if (user) {
      return res.status(400).json({ msg: 'Owner email already exists' });
    }

    user = new User({
      name: ownerName,
      email: ownerEmail,
      password: ownerPassword,
      role: 'owner',
    });

    await user.save();

    // Create Store
    const store = new Store({
      name,
      address,
      phone,
      ownerId: user._id,
    });

    await store.save();

    // Assign storeId to owner
    user.storeId = store._id;
    await user.save();

    res.status(201).json({
      msg: 'Store and Owner created successfully',
      store,
      owner: { id: user._id, name: user.name, email: user.email },
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
};

// Get All Stores
export const getAllStores = async (req, res) => {
  try {
    const stores = await Store.find().populate('ownerId', 'name email');
    res.json(stores);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
};

// Get Single Store
export const getStoreById = async (req, res) => {
  try {
    const store = await Store.findById(req.params.id).populate('ownerId', 'name email');
    if (!store) return res.status(404).json({ msg: 'Store not found' });
    res.json(store);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
};

// Update Store
export const updateStore = async (req, res) => {
  const { name, address, phone, alertDays, language, isActive } = req.body;

  try {
    let store = await Store.findById(req.params.id);
    if (!store) return res.status(404).json({ msg: 'Store not found' });

    store.name = name || store.name;
    store.address = address || store.address;
    store.phone = phone || store.phone;
    store.alertDays = alertDays !== undefined ? alertDays : store.alertDays;
    store.language = language || store.language;
    store.isActive = isActive !== undefined ? isActive : store.isActive;

    await store.save();

    res.json({ msg: 'Store updated', store });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
};

// Delete Store (Soft Delete Recommended)
export const deleteStore = async (req, res) => {
  try {
    const store = await Store.findById(req.params.id);
    if (!store) return res.status(404).json({ msg: 'Store not found' });

    // Soft delete: mark as inactive
    store.isActive = false;
    await store.save();

    res.json({ msg: 'Store deactivated successfully' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
};

// --- User Management ---

// Create New User (Super Admin/Staff)
export const createUser = async (req, res) => {
  const { name, email, password, role, storeId } = req.body;

  try {
    let user = await User.findOne({ email });
    if (user) return res.status(400).json({ msg: 'User already exists' });

    user = new User({
      name,
      email,
      password, // Will be hashed by pre-save hook
      role: role || 'staff',
      storeId: storeId || null
    });

    await user.save();
    res.status(201).json({ msg: 'User created successfully', user: { id: user._id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
};

// Get All Users
export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find().populate('storeId', 'name').select('-password');
    res.json(users);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
};

// Get User by ID
export const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).populate('storeId', 'name').select('-password');
    if (!user) return res.status(404).json({ msg: 'User not found' });
    res.json(user);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
};

// Update User
export const updateUser = async (req, res) => {
  const { name, email, role, storeId } = req.body;

  try {
    let user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ msg: 'User not found' });

    user.name = name || user.name;
    user.email = email || user.email;
    user.role = role || user.role;
    user.storeId = storeId || user.storeId;

    await user.save();
    res.json({ msg: 'User updated successfully', user });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
};

// Delete/Deactivate User
export const deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ msg: 'User not found' });
    await User.findByIdAndDelete(req.params.id);
    res.json({ msg: 'User deleted successfully' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
};

// Get Recent Activity (Latest Stores and Users)
export const getRecentActivity = async (req, res) => {
  try {
    const [recentStores, recentUsers] = await Promise.all([
      Store.find().sort({ createdAt: -1 }).limit(5),
      User.find({ role: { $ne: 'superAdmin' } }).sort({ createdAt: -1 }).limit(5).populate('storeId', 'name')
    ]);

    const activities = [
      ...recentStores.map(s => ({
        id: s._id,
        type: 'store',
        title: 'New Store Registered',
        subtitle: s.name,
        time: s.createdAt,
        icon: 'store'
      })),
      ...recentUsers.map(u => ({
        id: u._id,
        type: 'user',
        title: 'New User Account',
        subtitle: `${u.name} (${u.role}) ${u.storeId ? 'at ' + u.storeId.name : ''}`,
        time: u.createdAt,
        icon: 'user'
      }))
    ].sort((a, b) => new Date(b.time) - new Date(a.time)).slice(0, 8);

    res.json(activities);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
};

export const getSystemStats = async (req, res) => {
  try {
    const totalStores = await Store.countDocuments();
    const totalUsers = await User.countDocuments();

    const salesStats = await Sale.aggregate([
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$netAmount' },
          totalSalesCount: { $sum: 1 }
        }
      }
    ]);

    const stats = {
      totalStores,
      totalUsers,
      totalRevenue: salesStats.length > 0 ? salesStats[0].totalRevenue : 0,
      totalSalesCount: salesStats.length > 0 ? salesStats[0].totalSalesCount : 0
    };

    res.json(stats);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
};
