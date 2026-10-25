const mongoose = require('mongoose');

const supportQuerySchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  userName: {
    type: String,
    required: true,
  },
  userEmail: {
    type: String,
    required: true,
  },
  message: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    enum: ['Open', 'In Progress', 'Resolved'],
    default: 'Open',
  },
  adminReply: {
    type: String,
    default: null,
  },
  adminReplyAt: {
    type: Date,
    default: null,
  },
}, { timestamps: true });

module.exports = mongoose.model('SupportQuery', supportQuerySchema);