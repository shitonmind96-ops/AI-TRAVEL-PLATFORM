const Trip = require('../models/Trip');
const Expense = require('../models/Expense');
const Notification = require('../models/Notification');
const { generateAIInsights } = require('../services/aiService');

exports.getTrips = async (req, res, next) => {
  try {
    const { status, search, page = 1, limit = 10 } = req.query;
    const query = {
      $or: [
        { owner: req.user._id },
        { 'collaborators.user': req.user._id }
      ]
    };
    if (status) query.status = status;
    if (search) {
      query.$and = [
        { $or: [
          { title: { $regex: search, $options: 'i' } },
          { 'destination.city': { $regex: search, $options: 'i' } },
          { 'destination.country': { $regex: search, $options: 'i' } }
        ]}
      ];
    }

    const skip = (page - 1) * limit;
    const [trips, total] = await Promise.all([
      Trip.find(query)
        .populate('owner', 'name email avatar')
        .populate('collaborators.user', 'name email avatar')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Trip.countDocuments(query)
    ]);

    res.json({
      success: true,
      data: trips,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    next(error);
  }
};

exports.getTrip = async (req, res, next) => {
  try {
    const trip = await Trip.findById(req.params.id)
      .populate('owner', 'name email avatar')
      .populate('collaborators.user', 'name email avatar')
      .populate('documents.uploadedBy', 'name email');

    if (!trip) return res.status(404).json({ success: false, message: 'Trip not found' });

    const hasAccess = trip.owner._id.toString() === req.user._id.toString() ||
      trip.collaborators.some(c => c.user && c.user._id.toString() === req.user._id.toString());

    if (!hasAccess && !trip.isPublic) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    res.json({ success: true, data: trip });
  } catch (error) {
    next(error);
  }
};

exports.createTrip = async (req, res, next) => {
  try {
    const tripData = { ...req.body, owner: req.user._id };
    const trip = await Trip.create(tripData);

    // Generate initial AI insights
    const insights = await generateAIInsights(trip, []);
    trip.aiInsights = { ...insights, lastGenerated: new Date() };
    await trip.save();

    await Notification.create({
      user: req.user._id,
      title: 'Trip Created! ✈️',
      message: `Your trip to ${trip.destination.city} has been created. AI insights are ready.`,
      type: 'trip_reminder',
      trip: trip._id,
      priority: 'low'
    });

    res.status(201).json({ success: true, data: trip });
  } catch (error) {
    next(error);
  }
};

exports.updateTrip = async (req, res, next) => {
  try {
    const trip = await Trip.findById(req.params.id);
    if (!trip) return res.status(404).json({ success: false, message: 'Trip not found' });

    const isOwner = trip.owner.toString() === req.user._id.toString();
    const isAdmin = trip.collaborators.some(
      c => c.user.toString() === req.user._id.toString() && c.role === 'admin'
    );

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this trip' });
    }

    const updatedTrip = await Trip.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    }).populate('owner', 'name email avatar').populate('collaborators.user', 'name email avatar');

    res.json({ success: true, data: updatedTrip });
  } catch (error) {
    next(error);
  }
};

exports.deleteTrip = async (req, res, next) => {
  try {
    const trip = await Trip.findById(req.params.id);
    if (!trip) return res.status(404).json({ success: false, message: 'Trip not found' });

    if (trip.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only the owner can delete this trip' });
    }

    await Expense.deleteMany({ trip: trip._id });
    await Trip.findByIdAndDelete(req.params.id);

    res.json({ success: true, message: 'Trip deleted successfully' });
  } catch (error) {
    next(error);
  }
};

exports.addCollaborator = async (req, res, next) => {
  try {
    const { email, role } = req.body;
    const User = require('../models/User');

    const trip = await Trip.findById(req.params.id);
    if (!trip) return res.status(404).json({ success: false, message: 'Trip not found' });

    if (trip.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only the owner can add collaborators' });
    }

    const userToAdd = await User.findOne({ email });
    if (!userToAdd) return res.status(404).json({ success: false, message: 'User not found' });

    const alreadyCollaborator = trip.collaborators.some(
      c => c.user.toString() === userToAdd._id.toString()
    );
    if (alreadyCollaborator) {
      return res.status(400).json({ success: false, message: 'User is already a collaborator' });
    }

    trip.collaborators.push({ user: userToAdd._id, role: role || 'editor' });
    await trip.save();

    await Notification.create({
      user: userToAdd._id,
      title: 'Trip Invitation! 🤝',
      message: `${req.user.name} added you to the trip "${trip.title}"`,
      type: 'collaborator_joined',
      trip: trip._id,
      priority: 'medium'
    });

    const updatedTrip = await Trip.findById(trip._id)
      .populate('owner', 'name email avatar')
      .populate('collaborators.user', 'name email avatar');

    res.json({ success: true, data: updatedTrip });
  } catch (error) {
    next(error);
  }
};

exports.addTimelineEvent = async (req, res, next) => {
  try {
    const trip = await Trip.findById(req.params.id);
    if (!trip) return res.status(404).json({ success: false, message: 'Trip not found' });

    trip.timeline.push(req.body);
    trip.timeline.sort((a, b) => new Date(a.date) - new Date(b.date));
    await trip.save();

    res.json({ success: true, data: trip.timeline });
  } catch (error) {
    next(error);
  }
};

exports.refreshAIInsights = async (req, res, next) => {
  try {
    const trip = await Trip.findById(req.params.id);
    if (!trip) return res.status(404).json({ success: false, message: 'Trip not found' });

    const expenses = await Expense.find({ trip: trip._id });
    const insights = await generateAIInsights(trip, expenses);
    
    trip.aiInsights = { ...insights, lastGenerated: new Date() };
    await trip.save();

    await Notification.create({
      user: req.user._id,
      title: 'AI Insights Updated 🤖',
      message: `New spending insights for your ${trip.destination.city} trip are ready.`,
      type: 'ai_insight',
      trip: trip._id,
      priority: 'medium'
    });

    res.json({ success: true, data: trip.aiInsights });
  } catch (error) {
    next(error);
  }
};
