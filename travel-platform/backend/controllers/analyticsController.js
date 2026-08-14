const Trip = require('../models/Trip');
const Expense = require('../models/Expense');
const { predictBudget } = require('../services/aiService');

exports.getDashboardStats = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const trips = await Trip.find({
      $or: [{ owner: userId }, { 'collaborators.user': userId }]
    });

    const tripIds = trips.map(t => t._id);

    const [expenses, categoryBreakdown, monthlySpending] = await Promise.all([
      Expense.find({ trip: { $in: tripIds } }),
      Expense.aggregate([
        { $match: { trip: { $in: tripIds } } },
        { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { total: -1 } }
      ]),
      Expense.aggregate([
        { $match: { trip: { $in: tripIds } } },
        {
          $group: {
            _id: {
              year: { $year: '$date' },
              month: { $month: '$date' }
            },
            total: { $sum: '$amount' },
            count: { $sum: 1 }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
        { $limit: 12 }
      ])
    ]);

    const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);
    const totalBudget = trips.reduce((sum, t) => sum + t.budget.total, 0);
    const activeTrips = trips.filter(t => t.status === 'active').length;
    const completedTrips = trips.filter(t => t.status === 'completed').length;

    const avgDailySpend = expenses.length > 0 ? totalSpent / Math.max(1, trips.length * 7) : 0;

    const topDestinations = trips
      .reduce((acc, trip) => {
        const key = `${trip.destination.city}, ${trip.destination.country}`;
        const existing = acc.find(d => d.destination === key);
        if (existing) existing.count++;
        else acc.push({ destination: key, count: 1 });
        return acc;
      }, [])
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    res.json({
      success: true,
      data: {
        overview: {
          totalTrips: trips.length,
          activeTrips,
          completedTrips,
          totalSpent,
          totalBudget,
          budgetUsedPercent: totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0,
          avgDailySpend,
          totalExpenses: expenses.length
        },
        categoryBreakdown,
        monthlySpending: monthlySpending.map(m => ({
          month: `${m._id.year}-${String(m._id.month).padStart(2, '0')}`,
          total: m.total,
          count: m.count
        })),
        topDestinations,
        recentTrips: trips.slice(0, 5)
      }
    });
  } catch (error) {
    next(error);
  }
};

exports.getTripAnalytics = async (req, res, next) => {
  try {
    const trip = await Trip.findById(req.params.tripId);
    if (!trip) return res.status(404).json({ success: false, message: 'Trip not found' });

    const expenses = await Expense.find({ trip: trip._id })
      .populate('paidBy', 'name email')
      .sort({ date: 1 });

    const categoryBreakdown = await Expense.aggregate([
      { $match: { trip: trip._id } },
      { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 }, avg: { $avg: '$amount' } } },
      { $sort: { total: -1 } }
    ]);

    const dailySpending = await Expense.aggregate([
      { $match: { trip: trip._id } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    const spendingByPerson = await Expense.aggregate([
      { $match: { trip: trip._id } },
      { $group: { _id: '$paidBy', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
      { $unwind: '$user' },
      { $project: { total: 1, count: 1, name: '$user.name', email: '$user.email' } }
    ]);

    const cumulativeSpending = expenses.reduce((acc, expense) => {
      const last = acc.length > 0 ? acc[acc.length - 1].cumulative : 0;
      acc.push({
        date: expense.date,
        amount: expense.amount,
        cumulative: last + expense.amount,
        title: expense.title
      });
      return acc;
    }, []);

    const prediction = await predictBudget(trip, expenses);

    res.json({
      success: true,
      data: {
        trip,
        expenses,
        categoryBreakdown,
        dailySpending,
        spendingByPerson,
        cumulativeSpending,
        prediction,
        summary: {
          totalExpenses: expenses.length,
          totalSpent: trip.totalSpent,
          budgetRemaining: trip.budget.total - trip.totalSpent,
          budgetUsedPercent: (trip.totalSpent / trip.budget.total) * 100,
          avgDailySpend: dailySpending.length > 0 ? 
            trip.totalSpent / dailySpending.length : 0,
          daysLeft: Math.max(0, Math.ceil((new Date(trip.endDate) - new Date()) / (1000 * 60 * 60 * 24)))
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

exports.getSpendingInsights = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const trips = await Trip.find({ owner: userId });
    const tripIds = trips.map(t => t._id);

    const insights = [];

    // Highest spending category
    const topCategory = await Expense.aggregate([
      { $match: { trip: { $in: tripIds } } },
      { $group: { _id: '$category', total: { $sum: '$amount' } } },
      { $sort: { total: -1 } },
      { $limit: 1 }
    ]);

    if (topCategory.length > 0) {
      insights.push({
        type: 'spending_pattern',
        title: 'Top Spending Category',
        message: `Your highest expense category is ${topCategory[0]._id} ($${topCategory[0].total.toFixed(2)} total)`,
        icon: '💸'
      });
    }

    // Average trip cost
    const avgTripCost = trips.length > 0 ?
      trips.reduce((sum, t) => sum + t.totalSpent, 0) / trips.length : 0;

    if (avgTripCost > 0) {
      insights.push({
        type: 'average',
        title: 'Average Trip Cost',
        message: `You spend an average of $${avgTripCost.toFixed(0)} per trip`,
        icon: '📊'
      });
    }

    // Over budget trips
    const overBudgetTrips = trips.filter(t => t.totalSpent > t.budget.total);
    if (overBudgetTrips.length > 0) {
      insights.push({
        type: 'warning',
        title: 'Budget Overruns',
        message: `${overBudgetTrips.length} of your trips went over budget. Consider setting a 10% buffer.`,
        icon: '⚠️'
      });
    }

    // Savings opportunity
    const completedTrips = trips.filter(t => t.status === 'completed');
    const underBudgetAmount = completedTrips.reduce((sum, t) => {
      return sum + Math.max(0, t.budget.total - t.totalSpent);
    }, 0);

    if (underBudgetAmount > 0) {
      insights.push({
        type: 'success',
        title: 'Savings Achievement',
        message: `Great job! You saved $${underBudgetAmount.toFixed(0)} across your completed trips.`,
        icon: '🎉'
      });
    }

    // Voice entries usage
    const voiceExpenses = await Expense.countDocuments({
      trip: { $in: tripIds },
      isVoiceEntry: true
    });
    if (voiceExpenses > 0) {
      insights.push({
        type: 'tip',
        title: 'Voice Tracking Pro',
        message: `You've logged ${voiceExpenses} expenses via voice. Keep it up!`,
        icon: '🎤'
      });
    }

    res.json({ success: true, data: insights });
  } catch (error) {
    next(error);
  }
};
