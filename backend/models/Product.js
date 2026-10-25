const mongoose = require('mongoose');

const CATEGORIES = [
  'Clothing',
  'Footwear',
  'Bags',
  'Home Essentials',
  'Personal Care',
  'Kitchen',
  'Stationery',
];

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
  price: {
    type: Number,
    required: true,
  },
  category: {
    type: String,
    required: true,
    enum: CATEGORIES,
  },
  color: {
    type: String,
    default: '',
  },
  image: {
    type: String,
    required: true,
  },
  ecoTag: {
    type: String,
    default: 'Eco-Friendly',
  },
  stock: {
    type: Number,
    default: 0,
  },
}, { timestamps: true });

productSchema.statics.CATEGORIES = CATEGORIES;

module.exports = mongoose.model('Product', productSchema);