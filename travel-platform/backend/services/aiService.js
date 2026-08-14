/**
 * AI Service - Smart Travel Intelligence Engine
 * Provides AI-powered insights, predictions, and recommendations
 * Uses algorithmic intelligence (no external AI API required)
 */

const CATEGORY_KEYWORDS = {
  accommodation: ['hotel', 'hostel', 'airbnb', 'motel', 'resort', 'stay', 'room', 'lodge', 'inn', 'bnb', 'booking', 'apartment'],
  transport: ['flight', 'taxi', 'uber', 'bus', 'train', 'metro', 'subway', 'car', 'rental', 'ferry', 'boat', 'tuk', 'grab', 'lyft', 'ticket', 'fare', 'gas', 'fuel', 'parking', 'toll'],
  food: ['restaurant', 'cafe', 'coffee', 'lunch', 'dinner', 'breakfast', 'food', 'eat', 'meal', 'pizza', 'burger', 'sushi', 'street food', 'bar', 'pub', 'drink', 'beer', 'wine', 'snack'],
  activities: ['tour', 'museum', 'ticket', 'attraction', 'show', 'concert', 'spa', 'yoga', 'diving', 'hiking', 'ski', 'climb', 'safari', 'adventure', 'park', 'entry', 'guide', 'excursion'],
  shopping: ['shop', 'mall', 'market', 'souvenir', 'clothes', 'gift', 'store', 'buy', 'purchase', 'pharmacy', 'supermarket', 'grocery'],
  other: ['insurance', 'visa', 'passport', 'fee', 'tip', 'misc', 'other', 'medical', 'laundry', 'atm', 'exchange']
};

const DESTINATION_COSTS = {
  // Cost index per day (USD) for different destination types
  high: { accommodation: 150, food: 60, transport: 40, activities: 50 },
  medium: { accommodation: 80, food: 35, transport: 20, activities: 30 },
  low: { accommodation: 30, food: 15, transport: 8, activities: 15 }
};

const HIGH_COST_COUNTRIES = ['United States', 'UK', 'Norway', 'Switzerland', 'Japan', 'Australia', 'Singapore', 'Denmark', 'Sweden', 'Finland', 'Iceland', 'France', 'Germany'];
const LOW_COST_COUNTRIES = ['Thailand', 'Vietnam', 'India', 'Nepal', 'Cambodia', 'Indonesia', 'Philippines', 'Morocco', 'Egypt', 'Peru', 'Bolivia', 'Bangladesh', 'Pakistan'];

function getCostIndex(country) {
  if (HIGH_COST_COUNTRIES.some(c => country?.toLowerCase().includes(c.toLowerCase()))) return 'high';
  if (LOW_COST_COUNTRIES.some(c => country?.toLowerCase().includes(c.toLowerCase()))) return 'low';
  return 'medium';
}

/**
 * Auto-categorize expense based on title keywords
 */
async function autoCategorizeExpense(title) {
  if (!title) return 'other';
  const lower = title.toLowerCase();
  
  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some(kw => lower.includes(kw))) {
      return category;
    }
  }
  return 'other';
}

/**
 * Generate comprehensive AI insights for a trip
 */
async function generateAIInsights(trip, expenses) {
  const insights = [];
  const recommendations = [];
  
  const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);
  const budget = trip.budget.total;
  const budgetUsedPercent = budget > 0 ? (totalSpent / budget) * 100 : 0;
  const duration = Math.ceil((new Date(trip.endDate) - new Date(trip.startDate)) / (1000 * 60 * 60 * 24));
  const daysElapsed = Math.max(1, Math.min(duration, Math.ceil((new Date() - new Date(trip.startDate)) / (1000 * 60 * 60 * 24))));
  const daysRemaining = Math.max(0, duration - daysElapsed);
  
  const costIndex = getCostIndex(trip.destination?.country);
  const costs = DESTINATION_COSTS[costIndex];
  
  // Category analysis
  const categoryTotals = {};
  expenses.forEach(e => {
    categoryTotals[e.category] = (categoryTotals[e.category] || 0) + e.amount;
  });
  
  // Spending pace analysis
  if (expenses.length > 0) {
    const dailyRate = totalSpent / daysElapsed;
    const projectedTotal = dailyRate * duration;
    
    if (projectedTotal > budget * 1.1) {
      insights.push(`⚠️ At current pace ($${dailyRate.toFixed(0)}/day), you'll exceed budget by $${(projectedTotal - budget).toFixed(0)}`);
      recommendations.push(`Reduce daily spending by $${((projectedTotal - budget) / Math.max(1, daysRemaining)).toFixed(0)} to stay on track`);
    } else if (projectedTotal < budget * 0.85) {
      insights.push(`✅ You're spending efficiently at $${dailyRate.toFixed(0)}/day — $${(budget - projectedTotal).toFixed(0)} under projected budget`);
    }
  }
  
  // Category-specific insights
  const accommodationSpent = categoryTotals.accommodation || 0;
  const foodSpent = categoryTotals.food || 0;
  const transportSpent = categoryTotals.transport || 0;
  
  if (accommodationSpent > budget * 0.5) {
    insights.push(`🏨 Accommodation is consuming ${((accommodationSpent / budget) * 100).toFixed(0)}% of your budget`);
    recommendations.push('Consider hostels, Couchsurfing, or extended-stay discounts to reduce accommodation costs');
  }
  
  if (foodSpent > 0) {
    const dailyFood = foodSpent / daysElapsed;
    if (dailyFood > costs.food * 1.5) {
      insights.push(`🍽️ Food spending ($${dailyFood.toFixed(0)}/day) is above average for ${trip.destination?.country || 'this destination'}`);
      recommendations.push('Try local street food and markets — they\'re cheaper and more authentic');
    }
  }
  
  if (transportSpent > budget * 0.3) {
    insights.push(`🚌 Transport is a major expense at $${transportSpent.toFixed(0)} total`);
    recommendations.push('Look into city passes, day tickets, or walking for short distances');
  }
  
  // Smart destination tips
  if (costIndex === 'low') {
    recommendations.push(`${trip.destination?.city || 'This destination'} is a budget-friendly destination — your money goes far here!`);
  }
  
  if (daysRemaining > 0 && budget > totalSpent) {
    const remainingBudgetPerDay = (budget - totalSpent) / daysRemaining;
    insights.push(`💰 Remaining budget: $${(budget - totalSpent).toFixed(0)} — that's $${remainingBudgetPerDay.toFixed(0)}/day for ${daysRemaining} days`);
  }
  
  // Savings opportunities
  const savingsOpportunities = Math.max(0, budget * 0.15 - (budget - totalSpent));
  
  if (expenses.length === 0) {
    insights.push(`🚀 Trip to ${trip.destination?.city} planned! Budget set at $${budget}. Ready to track expenses.`);
    recommendations.push(`Expected daily budget: $${(budget / Math.max(duration, 1)).toFixed(0)}/day based on your total budget`);
    recommendations.push(`${costIndex === 'high' ? 'This is a high-cost destination — book accommodation early' : costIndex === 'low' ? 'Great value destination — consider extending your stay!' : 'Moderate cost destination — good balance of comfort and value'}`);
  }
  
  const riskScore = Math.min(100, Math.round(budgetUsedPercent));
  
  return {
    insights: insights.slice(0, 5),
    recommendations: recommendations.slice(0, 4),
    riskScore,
    savingsOpportunities: Math.abs(savingsOpportunities)
  };
}

/**
 * Predictive budget estimation
 */
async function predictBudget(trip, expenses) {
  const duration = Math.ceil((new Date(trip.endDate) - new Date(trip.startDate)) / (1000 * 60 * 60 * 24));
  const daysElapsed = Math.max(1, Math.min(duration, Math.ceil((new Date() - new Date(trip.startDate)) / (1000 * 60 * 60 * 24))));
  const daysRemaining = Math.max(0, duration - daysElapsed);
  const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);
  const dailyRate = totalSpent / daysElapsed;
  
  const costIndex = getCostIndex(trip.destination?.country);
  const costs = DESTINATION_COSTS[costIndex];
  const benchmarkDailyRate = costs.accommodation + costs.food + costs.transport + costs.activities;
  
  // Weighted prediction: 70% actual, 30% benchmark
  const predictedDailyRate = expenses.length > 0
    ? (dailyRate * 0.7 + benchmarkDailyRate * 0.3)
    : benchmarkDailyRate;
  
  const projectedTotal = totalSpent + (predictedDailyRate * daysRemaining);
  const projectedOverUnder = trip.budget.total - projectedTotal;
  
  // Category predictions
  const categoryBreakdown = {};
  const categoryTotals = {};
  expenses.forEach(e => { categoryTotals[e.category] = (categoryTotals[e.category] || 0) + e.amount; });
  
  for (const [cat, benchmark] of Object.entries(costs)) {
    const actual = categoryTotals[cat] || 0;
    const benchmarkTotal = benchmark * duration;
    categoryBreakdown[cat] = {
      spent: actual,
      projected: actual + (benchmark * daysRemaining),
      benchmark: benchmarkTotal,
      status: actual > benchmarkTotal * 1.1 ? 'over' : actual < benchmarkTotal * 0.8 ? 'under' : 'on_track'
    };
  }
  
  return {
    projectedTotal: Math.round(projectedTotal),
    projectedOverUnder: Math.round(projectedOverUnder),
    dailyRate: Math.round(dailyRate),
    predictedDailyRate: Math.round(predictedDailyRate),
    benchmarkDailyRate: Math.round(benchmarkDailyRate),
    daysRemaining,
    confidence: expenses.length >= 5 ? 'high' : expenses.length >= 2 ? 'medium' : 'low',
    categoryBreakdown,
    willExceedBudget: projectedTotal > trip.budget.total,
    costIndex
  };
}

/**
 * Smart destination recommendations
 */
async function getSmartRecommendations(destination, budget, duration) {
  const costIndex = getCostIndex(destination?.country);
  const costs = DESTINATION_COSTS[costIndex];
  const dailyBudget = budget / Math.max(duration, 1);
  
  const recommendations = [];
  
  if (dailyBudget < costs.accommodation) {
    recommendations.push({
      type: 'accommodation',
      priority: 'high',
      title: 'Budget Accommodation Tips',
      description: `With $${dailyBudget.toFixed(0)}/day, consider hostels or guesthouses in ${destination?.city}`,
      savings: costs.accommodation - dailyBudget * 0.4
    });
  }
  
  recommendations.push({
    type: 'food',
    priority: 'medium',
    title: 'Food Budget Strategy',
    description: `Budget $${Math.round(costs.food)}/day for food. Street markets are 40-60% cheaper than restaurants.`,
    savings: costs.food * 0.4 * duration
  });
  
  recommendations.push({
    type: 'transport',
    priority: 'medium',
    title: 'Getting Around Smart',
    description: costIndex === 'high'
      ? 'Use public transit passes — can save up to 70% vs single tickets'
      : 'Local transport is inexpensive here. Avoid tourist taxi scams.',
    savings: costs.transport * 0.3 * duration
  });
  
  if (costIndex === 'low') {
    recommendations.push({
      type: 'opportunity',
      priority: 'low',
      title: 'Value Extension Opportunity',
      description: `${destination?.city} has a low cost of living. Extending your stay by 3 days costs only ~$${(costs.accommodation + costs.food + costs.transport) * 3} extra.`,
      savings: 0
    });
  }
  
  return recommendations;
}

module.exports = { autoCategorizeExpense, generateAIInsights, predictBudget, getSmartRecommendations };
