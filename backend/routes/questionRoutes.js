const express = require('express');
const router = express.Router();
const Question = require('../models/Question');
const User = require('../models/User');
const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');

// GET all questions for a specific product
router.get('/:productId', async (req, res) => {
  try {
    const questions = await Question.find({ product: req.params.productId }).sort({ createdAt: -1 });
    res.json(questions);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST a new question (any logged-in user, no purchase required)
router.post('/:productId', authMiddleware, async (req, res) => {
  try {
    const { question } = req.body;
    const user = await User.findById(req.userId);

    const newQuestion = new Question({
      product: req.params.productId,
      user: req.userId,
      userName: user.name,
      question,
    });

    const saved = await newQuestion.save();
    res.status(201).json(saved);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT - admin answers a question
router.put('/:id/answer', adminMiddleware, async (req, res) => {
  try {
    const { answer } = req.body;
    const updated = await Question.findByIdAndUpdate(
      req.params.id,
      { adminAnswer: answer, adminAnswerAt: new Date() },
      { new: true }
    );
    if (!updated) return res.status(404).json({ message: 'Question not found' });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE - only admin can remove a question
router.delete('/:id', adminMiddleware, async (req, res) => {
  try {
    await Question.findByIdAndDelete(req.params.id);
    res.json({ message: 'Question deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;