const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema({
  trip: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Trip',
    required: true
  },
  title: {
    type: String,
    required: [true, 'Expense title is required'],
    trim: true,
    maxlength: [100, 'Title cannot exceed 100 characters']
  },
  amount: {
    type: Number,
    required: [true, 'Amount is required'],
    min: [0, 'Amount must be positive']
  },
  currency: {
    type: String,
    default: 'USD'
  },
  category: {
    type: String,
    enum: ['accommodation', 'transport', 'food', 'activities', 'shopping', 'other'],
    required: true
  },
  date: {
    type: Date,
    required: true,
    default: Date.now
  },
  paidBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  splitWith: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    amount: { type: Number },
    settled: { type: Boolean, default: false },
    settledAt: { type: Date }
  }],
  splitType: {
    type: String,
    enum: ['equal', 'custom', 'percentage', 'none'],
    default: 'none'
  },
  notes: {
    type: String,
    trim: true,
    maxlength: [300, 'Notes cannot exceed 300 characters']
  },
  receipt: {
    type: String,
    default: null
  },
  location: {
    name: { type: String },
    coordinates: {
      lat: { type: Number },
      lng: { type: Number }
    }
  },
  tags: [{ type: String }],
  isVoiceEntry: {
    type: Boolean,
    default: false
  },
  aiCategorized: {
    type: Boolean,
    default: false
  },
  recurring: {
    type: Boolean,
    default: false
  }
}, { timestamps: true });

// Update trip totalSpent on save
expenseSchema.post('save', async function() {
  const Trip = require('./Trip');
  const result = await mongoose.model('Expense').aggregate([
    { $match: { trip: this.trip } },
    { $group: { _id: null, total: { $sum: '$amount' } } }
  ]);
  const total = result.length > 0 ? result[0].total : 0;
  await Trip.findByIdAndUpdate(this.trip, { totalSpent: total });
});

expenseSchema.post('findOneAndDelete', async function(doc) {
  if (doc) {
    const Trip = require('./Trip');
    const result = await mongoose.model('Expense').aggregate([
      { $match: { trip: doc.trip } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    const total = result.length > 0 ? result[0].total : 0;
    await Trip.findByIdAndUpdate(doc.trip, { totalSpent: total });
  }
});

module.exports = mongoose.model('Expense', expenseSchema);
