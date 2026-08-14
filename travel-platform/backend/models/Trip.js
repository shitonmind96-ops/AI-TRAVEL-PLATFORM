const mongoose = require('mongoose');

const tripSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Trip title is required'],
    trim: true,
    maxlength: [100, 'Title cannot exceed 100 characters']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  destination: {
    city: { type: String, required: true },
    country: { type: String, required: true },
    coordinates: {
      lat: { type: Number },
      lng: { type: Number }
    }
  },
  startDate: {
    type: Date,
    required: [true, 'Start date is required']
  },
  endDate: {
    type: Date,
    required: [true, 'End date is required']
  },
  budget: {
    total: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'USD' },
    categories: {
      accommodation: { type: Number, default: 0 },
      transport: { type: Number, default: 0 },
      food: { type: Number, default: 0 },
      activities: { type: Number, default: 0 },
      shopping: { type: Number, default: 0 },
      other: { type: Number, default: 0 }
    }
  },
  status: {
    type: String,
    enum: ['planning', 'active', 'completed', 'cancelled'],
    default: 'planning'
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  collaborators: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    role: { type: String, enum: ['viewer', 'editor', 'admin'], default: 'editor' },
    joinedAt: { type: Date, default: Date.now }
  }],
  coverImage: {
    type: String,
    default: null
  },
  tags: [{ type: String, trim: true }],
  timeline: [{
    date: { type: Date },
    title: { type: String },
    description: { type: String },
    type: { type: String, enum: ['arrival', 'departure', 'activity', 'accommodation', 'transport', 'custom'] },
    location: { type: String },
    cost: { type: Number, default: 0 }
  }],
  documents: [{
    name: { type: String },
    type: { type: String },
    url: { type: String },
    uploadedAt: { type: Date, default: Date.now },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  }],
  aiInsights: {
    lastGenerated: { type: Date },
    insights: [{ type: String }],
    recommendations: [{ type: String }],
    riskScore: { type: Number, min: 0, max: 100 },
    savingsOpportunities: { type: Number, default: 0 }
  },
  weatherData: {
    lastFetched: { type: Date },
    forecast: [mongoose.Schema.Types.Mixed]
  },
  isPublic: { type: Boolean, default: false },
  totalSpent: { type: Number, default: 0 }
}, { timestamps: true });

// Virtual for duration
tripSchema.virtual('duration').get(function() {
  return Math.ceil((this.endDate - this.startDate) / (1000 * 60 * 60 * 24));
});

// Virtual for budget remaining
tripSchema.virtual('budgetRemaining').get(function() {
  return this.budget.total - this.totalSpent;
});

tripSchema.set('toJSON', { virtuals: true });
tripSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Trip', tripSchema);
