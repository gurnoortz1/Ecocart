const express = require('express');
const router = express.Router();
const SupportQuery = require('../models/SupportQuery');
const User = require('../models/User');
const authMiddleware = require('../middleware/authMiddleware');

// POST - submit a new support query (logged-in users only)
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { message } = req.body;
    const user = await User.findById(req.userId);

    const query = new SupportQuery({
      user: req.userId,
      userName: user.name,
      userEmail: user.email,
      message,
    });

    const saved = await query.save();
    res.status(201).json(saved);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// GET - the logged-in user's own queries
router.get('/myqueries', authMiddleware, async (req, res) => {
  try {
    const queries = await SupportQuery.find({ user: req.userId }).sort({ createdAt: -1 });
    res.json(queries);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;