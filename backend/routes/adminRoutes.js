const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const User = require('../models/User');
const BlockedEmail = require('../models/BlockedEmail');
const SupportQuery = require('../models/SupportQuery');
const adminMiddleware = require('../middleware/adminMiddleware');

// GET all orders
router.get('/orders', adminMiddleware, async (req, res) => {
  try {
    const orders = await Order.find().populate('user', 'name email').sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET all users
router.get('/users', adminMiddleware, async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET a single user's full details + their orders
router.get('/users/:id', adminMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });

    const orders = await Order.find({ user: req.params.id }).sort({ createdAt: -1 });

    res.json({ user, orders });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT - update any user's details, including email
router.put('/users/:id', adminMiddleware, async (req, res) => {
  try {
    const { name, email, phone, role, address } = req.body;

    if (email) {
      const existing = await User.findOne({ email, _id: { $ne: req.params.id } });
      if (existing) {
        return res.status(400).json({ message: 'That email is already in use by another account.' });
      }
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.params.id,
      { name, email, phone, role, address },
      { new: true }
    ).select('-password');

    if (!updatedUser) return res.status(404).json({ message: 'User not found' });
    res.json(updatedUser);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE - remove a user entirely
router.delete('/users/:id', adminMiddleware, async (req, res) => {
  try {
    const deletedUser = await User.findByIdAndDelete(req.params.id);
    if (!deletedUser) return res.status(404).json({ message: 'User not found' });
    res.json({ message: 'User deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET all blocked emails
router.get('/blocked-emails', adminMiddleware, async (req, res) => {
  try {
    const blocked = await BlockedEmail.find().sort({ createdAt: -1 });
    res.json(blocked);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST - block an email address
router.post('/blocked-emails', adminMiddleware, async (req, res) => {
  try {
    const { email, reason } = req.body;
    const existing = await BlockedEmail.findOne({ email });
    if (existing) return res.status(400).json({ message: 'That email is already blocked.' });

    const blocked = new BlockedEmail({ email, reason });
    await blocked.save();
    res.status(201).json(blocked);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE - unblock an email address
router.delete('/blocked-emails/:id', adminMiddleware, async (req, res) => {
  try {
    await BlockedEmail.findByIdAndDelete(req.params.id);
    res.json({ message: 'Email unblocked' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET all support queries (admin only)
router.get('/support', adminMiddleware, async (req, res) => {
  try {
    const queries = await SupportQuery.find().sort({ createdAt: -1 });
    res.json(queries);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT - admin replies to a support query and/or updates its status
router.put('/support/:id', adminMiddleware, async (req, res) => {
  try {
    const { status, reply } = req.body;
    const updateData = {};
    if (status) updateData.status = status;
    if (reply !== undefined) {
      updateData.adminReply = reply;
      updateData.adminReplyAt = new Date();
    }

    const updated = await SupportQuery.findByIdAndUpdate(req.params.id, updateData, { new: true });
    if (!updated) return res.status(404).json({ message: 'Query not found' });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;