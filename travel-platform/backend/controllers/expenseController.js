const Expense = require('../models/Expense');
const Trip = require('../models/Trip');
const Notification = require('../models/Notification');
const { autoCategorizeExpense } = require('../services/aiService');

exports.getExpenses = async (req, res, next) => {
  try {
    const { tripId, category, startDate, endDate, page = 1, limit = 50 } = req.query;
    const query = {};

    if (tripId) {
      query.trip = tripId;
    } else {
      const trips = await Trip.find({
        $or: [{ owner: req.user._id }, { 'collaborators.user': req.user._id }]
      }).select('_id');
      query.trip = { $in: trips.map(t => t._id) };
    }

    if (category) query.category = category;
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    const skip = (page - 1) * limit;
    const [expenses, total] = await Promise.all([
      Expense.find(query)
        .populate('paidBy', 'name email avatar')
        .populate('splitWith.user', 'name email avatar')
        .sort({ date: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Expense.countDocuments(query)
    ]);

    res.json({
      success: true,
      data: expenses,
      pagination: { page: parseInt(page), limit: parseInt(limit), total }
    });
  } catch (error) {
    next(error);
  }
};

exports.createExpense = async (req, res, next) => {
  try {
    const trip = await Trip.findById(req.body.trip);
    if (!trip) return res.status(404).json({ success: false, message: 'Trip not found' });

    const hasAccess = trip.owner.toString() === req.user._id.toString() ||
      trip.collaborators.some(c => c.user.toString() === req.user._id.toString());

    if (!hasAccess) return res.status(403).json({ success: false, message: 'Access denied' });

    let category = req.body.category;
    let aiCategorized = false;
    if (!category || category === 'other') {
      category = await autoCategorizeExpense(req.body.title);
      aiCategorized = true;
    }

    const expense = await Expense.create({
      ...req.body,
      paidBy: req.user._id,
      category,
      aiCategorized
    });

    const populated = await Expense.findById(expense._id)
      .populate('paidBy', 'name email avatar')
      .populate('splitWith.user', 'name email avatar');

    // Budget alert check
    const updatedTrip = await Trip.findById(trip._id);
    const budgetUsedPercent = (updatedTrip.totalSpent / updatedTrip.budget.total) * 100;

    if (budgetUsedPercent >= req.user.preferences?.budgetAlertThreshold || 80) {
      await Notification.create({
        user: trip.owner,
        title: '⚠️ Budget Alert',
        message: `You've used ${budgetUsedPercent.toFixed(0)}% of your budget for "${trip.title}"`,
        type: 'budget_alert',
        trip: trip._id,
        priority: budgetUsedPercent >= 90 ? 'high' : 'medium'
      });
    }

    // Notify collaborators
    for (const collab of trip.collaborators) {
      if (collab.user.toString() !== req.user._id.toString()) {
        await Notification.create({
          user: collab.user,
          title: 'New Expense Added',
          message: `${req.user.name} added $${expense.amount} for ${expense.title}`,
          type: 'expense_added',
          trip: trip._id,
          priority: 'low'
        });
      }
    }

    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    next(error);
  }
};

exports.updateExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findById(req.params.id);
    if (!expense) return res.status(404).json({ success: false, message: 'Expense not found' });

    if (expense.paidBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const updated = await Expense.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    }).populate('paidBy', 'name email avatar').populate('splitWith.user', 'name email avatar');

    res.json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

exports.deleteExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findById(req.params.id);
    if (!expense) return res.status(404).json({ success: false, message: 'Expense not found' });

    if (expense.paidBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    await Expense.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Expense deleted' });
  } catch (error) {
    next(error);
  }
};

exports.settleExpense = async (req, res, next) => {
  try {
    const { splitUserId } = req.body;
    const expense = await Expense.findById(req.params.id);
    if (!expense) return res.status(404).json({ success: false, message: 'Expense not found' });

    const splitEntry = expense.splitWith.find(s => s.user.toString() === splitUserId);
    if (!splitEntry) return res.status(404).json({ success: false, message: 'Split entry not found' });

    splitEntry.settled = true;
    splitEntry.settledAt = new Date();
    await expense.save();

    res.json({ success: true, data: expense });
  } catch (error) {
    next(error);
  }
};

exports.voiceExpense = async (req, res, next) => {
  try {
    const { transcript, tripId } = req.body;
    const parsed = parseVoiceTranscript(transcript);

    const trip = await Trip.findById(tripId);
    if (!trip) return res.status(404).json({ success: false, message: 'Trip not found' });

    if (!parsed.amount) {
      return res.status(400).json({ success: false, message: 'Could not extract amount from voice input' });
    }

    const category = await autoCategorizeExpense(parsed.title || transcript);

    const expense = await Expense.create({
      trip: tripId,
      title: parsed.title || `Voice entry: ${transcript.substring(0, 50)}`,
      amount: parsed.amount,
      category,
      date: new Date(),
      paidBy: req.user._id,
      notes: `Voice entry: "${transcript}"`,
      isVoiceEntry: true,
      aiCategorized: true
    });

    const populated = await Expense.findById(expense._id).populate('paidBy', 'name email avatar');
    res.status(201).json({ success: true, data: populated, parsed });
  } catch (error) {
    next(error);
  }
};

function parseVoiceTranscript(transcript) {
  const lower = transcript.toLowerCase();
  const amountMatch = lower.match(/\$?(\d+(?:\.\d{1,2})?)/);
  const amount = amountMatch ? parseFloat(amountMatch[1]) : null;

  let title = transcript;
  const forMatch = lower.match(/(?:spent|paid|bought|for)\s+(.+?)(?:\s+\d|\s+dollar|\s+buck|$)/i);
  if (forMatch) title = forMatch[1];

  return { amount, title: title.trim() };
}
