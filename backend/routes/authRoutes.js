const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const BlockedEmail = require('../models/BlockedEmail');
const authMiddleware = require('../middleware/authMiddleware');
const sendEmail = require('../utils/sendEmail');

// SIGNUP
router.post('/signup', async (req, res) => {
  try {
    const { name, email, phone, password, recipientName, street, city, pincode } = req.body;

    const blocked = await BlockedEmail.findOne({ email });
    if (blocked) {
      return res.status(403).json({ message: 'This email address is not allowed to register.' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new User({
      name,
      email,
      phone,
      password: hashedPassword,
      address: {
        recipientName: recipientName || name,
        phone: phone,
        street,
        city,
        pincode,
      },
    });

    await newUser.save();

    // Send a welcome email - failure here should never block signup itself
    sendEmail(
      newUser.email,
      'Welcome to EcoCart! 🌿',
      `
        <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
          <h2 style="color: #14532d;">Welcome to EcoCart, ${newUser.name}!</h2>
          <p>Thanks for signing up. We're excited to have you shopping sustainably with us.</p>
          <p>Browse our eco-friendly products, track your orders, and enjoy a greener way to shop — all in one place.</p>
          <p style="margin-top: 24px;">If you ever need help, we're just a message away:</p>
          <ul style="padding-left: 18px; color: #233426;">
            <li>Call/WhatsApp us: <strong>+91 98787 24188</strong></li>
            <li>Email us: <strong>ecocart.noreply@gmail.com</strong></li>
          </ul>
          <p style="color: #6b7a6f; font-size: 13px; margin-top: 24px;">Happy shopping,<br/>The EcoCart Team 🌱</p>
        </div>
      `
    ).catch((err) => console.error('Welcome email failed to send:', err.message));

    res.status(201).json({ message: 'User created successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// LOGIN
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid email or password' });
    }

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        address: user.address,
        role: user.role,
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// FORGOT PASSWORD
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      return res.json({ message: 'If that email exists, a reset link has been sent.' });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');

    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = Date.now() + 30 * 60 * 1000;
    await user.save();

    const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;

    await sendEmail(
      user.email,
      'Reset your EcoCart password',
      `
        <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
          <h2 style="color: #14532d;">Reset your password</h2>
          <p>We received a request to reset your EcoCart account password. This link expires in 30 minutes.</p>
          <a href="${resetUrl}" style="display: inline-block; padding: 12px 24px; background-color: #2f855a; color: white; text-decoration: none; border-radius: 8px; margin: 16px 0;">Reset Password</a>
          <p style="color: #6b7a6f; font-size: 13px;">If you didn't request this, you can safely ignore this email.</p>
        </div>
      `
    );

    res.json({ message: 'If that email exists, a reset link has been sent.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// RESET PASSWORD
router.post('/reset-password/:token', async (req, res) => {
  try {
    const { password } = req.body;
    const hashedToken = crypto.createHash('sha256').update(req.params.token).digest('hex');

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ message: 'Reset link is invalid or has expired.' });
    }

    user.password = await bcrypt.hash(password, 10);
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await user.save();

    res.json({ message: 'Password reset successfully. You can now log in.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET current logged-in user's full profile
router.get('/profile', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// UPDATE profile (name, email, phone, address)
router.put('/profile', authMiddleware, async (req, res) => {
  try {
    const { name, email, phone, address } = req.body;

    if (email) {
      const existing = await User.findOne({ email, _id: { $ne: req.userId } });
      if (existing) {
        return res.status(400).json({ message: 'That email is already in use by another account.' });
      }
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.userId,
      { name, email, phone, address },
      { new: true }
    ).select('-password');

    res.json(updatedUser);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;