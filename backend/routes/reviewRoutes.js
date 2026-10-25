const express = require('express');
const router = express.Router();
const Review = require('../models/Review');
const Order = require('../models/Order');
const User = require('../models/User');
const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');

// GET all reviews for a specific product
router.get('/:productId', async (req, res) => {
  try {
    const reviews = await Review.find({ product: req.params.productId }).sort({ createdAt: -1 });
    res.json(reviews);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET a summary (average rating + review count) for every reviewed product,
// used by the shop assistant to answer "what's best/most reviewed" questions
router.get('/summary/all', async (req, res) => {
  try {
    const summary = await Review.aggregate([
      {
        $group: {
          _id: '$product',
          avgRating: { $avg: '$rating' },
          reviewCount: { $sum: 1 },
        },
      },
    ]);
    res.json(summary);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST a new review (requires login + must have purchased the product, unless admin)
router.post('/:productId', authMiddleware, async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const user = await User.findById(req.userId);

    if (user.role !== 'admin') {
      const hasPurchased = await Order.findOne({
        user: req.userId,
        'items.product': req.params.productId,
      });

      if (!hasPurchased) {
        return res.status(403).json({ message: 'You can only review products you have purchased.' });
      }
    }

    const review = new Review({
      product: req.params.productId,
      user: req.userId,
      userName: user.name,
      rating,
      comment,
    });

    const savedReview = await review.save();
    res.status(201).json(savedReview);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE a review - either the review's own author, or any admin
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ message: 'Review not found' });

    const user = await User.findById(req.userId);

    if (review.user.toString() !== req.userId && user.role !== 'admin') {
      return res.status(403).json({ message: 'You can only delete your own review' });
    }

    await Review.findByIdAndDelete(req.params.id);
    res.json({ message: 'Review deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT - admin reply to a review
router.put('/:id/reply', adminMiddleware, async (req, res) => {
  try {
    const { reply } = req.body;
    const updatedReview = await Review.findByIdAndUpdate(
      req.params.id,
      { adminReply: reply, adminReplyAt: new Date() },
      { new: true }
    );
    if (!updatedReview) return res.status(404).json({ message: 'Review not found' });
    res.json(updatedReview);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;