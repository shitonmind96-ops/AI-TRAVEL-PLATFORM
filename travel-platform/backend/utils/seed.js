require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Trip = require('../models/Trip');
const Expense = require('../models/Expense');
const Notification = require('../models/Notification');

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    await User.deleteMany({});
    await Trip.deleteMany({});
    await Expense.deleteMany({});
    await Notification.deleteMany({});

    const password = await bcrypt.hash('demo123', 12);
    const [alice, bob] = await User.insertMany([
      { name: 'Alice Walker', email: 'alice@demo.com', password, currency: 'USD' },
      { name: 'Bob Chen', email: 'bob@demo.com', password, currency: 'USD' }
    ]);

    const trips = await Trip.insertMany([
      {
        title: 'Thailand Adventure',
        description: 'Two weeks backpacking through Bangkok, Chiang Mai, and the islands',
        destination: { city: 'Bangkok', country: 'Thailand', coordinates: { lat: 13.7563, lng: 100.5018 } },
        startDate: new Date('2025-02-01'),
        endDate: new Date('2025-02-14'),
        budget: { total: 2500, currency: 'USD', categories: { accommodation: 700, food: 500, transport: 400, activities: 500, shopping: 300, other: 100 } },
        status: 'completed',
        owner: alice._id,
        collaborators: [{ user: bob._id, role: 'editor' }],
        tags: ['backpacking', 'southeast asia', 'beach'],
        totalSpent: 2180,
        aiInsights: {
          insights: ['✅ You finished 12% under budget — great discipline!', '🍽️ Food was your top value category at only $28/day', '🚌 Transport savings: chose local buses over taxis'],
          recommendations: ['Book accommodation earlier next time for 15% savings', 'Consider Grab app instead of tuk-tuks for shorter rides'],
          riskScore: 87,
          savingsOpportunities: 125,
          lastGenerated: new Date()
        }
      },
      {
        title: 'Tokyo Cherry Blossom',
        description: 'Spring sakura season in Tokyo, Kyoto, and Osaka',
        destination: { city: 'Tokyo', country: 'Japan', coordinates: { lat: 35.6762, lng: 139.6503 } },
        startDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
        endDate: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000),
        budget: { total: 4200, currency: 'USD', categories: { accommodation: 1400, food: 800, transport: 600, activities: 800, shopping: 400, other: 200 } },
        status: 'planning',
        owner: alice._id,
        tags: ['japan', 'culture', 'spring'],
        totalSpent: 0,
        aiInsights: {
          insights: ['🚀 Trip to Tokyo planned! Budget set at $4200', '💡 Japan Rail Pass saves ~40% on inter-city travel', '🏨 Book accommodation early — peak sakura season sells out'],
          recommendations: ['Purchase JR Pass before departure for $200 savings', 'Avoid hanami crowds by visiting parks early morning', 'IC card for all local transit — cashless and convenient'],
          riskScore: 20,
          savingsOpportunities: 320,
          lastGenerated: new Date()
        }
      },
      {
        title: 'European Summer',
        description: 'Barcelona → Rome → Paris — the classic European triangle',
        destination: { city: 'Barcelona', country: 'Spain', coordinates: { lat: 41.3851, lng: 2.1734 } },
        startDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        endDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
        budget: { total: 5500, currency: 'USD', categories: { accommodation: 1800, food: 1000, transport: 900, activities: 900, shopping: 600, other: 300 } },
        status: 'active',
        owner: alice._id,
        collaborators: [{ user: bob._id, role: 'editor' }],
        tags: ['europe', 'culture', 'food'],
        totalSpent: 1820,
        aiInsights: {
          insights: ['⚠️ At current pace, projected to spend $5,800 — 5% over budget', '🏨 Accommodation on track at $120/night average', '💸 Activities spending is high at $95/day'],
          recommendations: ['Use city tourist passes for museums — saves €30-50 per city', 'Lunch menus (menú del día) in Spain are 60% cheaper than dinner', 'Book Paris accommodation now before prices spike'],
          riskScore: 62,
          savingsOpportunities: 380,
          lastGenerated: new Date()
        }
      }
    ]);

    const [thailand, , europe] = trips;

    const expenses = [];

    // Thailand expenses (completed)
    const thailandExpenses = [
      { title: 'Bangkok Hotel 3 nights', amount: 156, category: 'accommodation', date: new Date('2025-02-01') },
      { title: 'Street food dinner Khao San', amount: 12, category: 'food', date: new Date('2025-02-01') },
      { title: 'Taxi from airport', amount: 18, category: 'transport', date: new Date('2025-02-01') },
      { title: 'Grand Palace entry', amount: 15, category: 'activities', date: new Date('2025-02-02') },
      { title: 'Pad Thai lunch', amount: 4, category: 'food', date: new Date('2025-02-02') },
      { title: 'Tuk tuk ride', amount: 6, category: 'transport', date: new Date('2025-02-03') },
      { title: 'Night train to Chiang Mai', amount: 28, category: 'transport', date: new Date('2025-02-04') },
      { title: 'Guesthouse Chiang Mai 4 nights', amount: 88, category: 'accommodation', date: new Date('2025-02-05') },
      { title: 'Elephant sanctuary tour', amount: 75, category: 'activities', date: new Date('2025-02-06') },
      { title: 'Thai cooking class', amount: 35, category: 'activities', date: new Date('2025-02-07') },
      { title: 'Songthaew rides', amount: 8, category: 'transport', date: new Date('2025-02-08') },
      { title: 'Clothes market', amount: 45, category: 'shopping', date: new Date('2025-02-09') },
      { title: 'Ferry to Koh Samui', amount: 22, category: 'transport', date: new Date('2025-02-10') },
      { title: 'Beach bungalow 4 nights', amount: 120, category: 'accommodation', date: new Date('2025-02-10') },
      { title: 'Snorkeling trip', amount: 40, category: 'activities', date: new Date('2025-02-11') },
      { title: 'Seafood restaurant', amount: 28, category: 'food', date: new Date('2025-02-12') },
      { title: 'Souvenir shopping', amount: 65, category: 'shopping', date: new Date('2025-02-13') },
      { title: 'Airport transfer', amount: 15, category: 'transport', date: new Date('2025-02-14') }
    ];

    for (const exp of thailandExpenses) {
      expenses.push({ ...exp, trip: thailand._id, paidBy: alice._id });
    }

    // Europe expenses (active - ongoing)
    const europeExpenses = [
      { title: 'Hotel Arts Barcelona', amount: 245, category: 'accommodation', date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000) },
      { title: 'Tapas dinner La Barceloneta', amount: 68, category: 'food', date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000) },
      { title: 'Airport bus T1', amount: 12, category: 'transport', date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000) },
      { title: 'Sagrada Familia tickets', amount: 89, category: 'activities', date: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000) },
      { title: 'Park Güell', amount: 14, category: 'activities', date: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000) },
      { title: 'Hotel Barcelona night 2', amount: 215, category: 'accommodation', date: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000) },
      { title: 'La Boqueria market food', amount: 34, category: 'food', date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000) },
      { title: 'Flamenco show', amount: 55, category: 'activities', date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000) },
      { title: 'Metro day pass x2', amount: 20, category: 'transport', date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) },
      { title: 'Dinner Camp Nou area', amount: 72, category: 'food', date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) },
      { title: 'Barcelona souvenir shop', amount: 48, category: 'shopping', date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000) },
      { title: 'Flight BCN → Rome', amount: 148, category: 'transport', date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000) },
      { title: 'Hotel Trastevere Rome', amount: 180, category: 'accommodation', date: new Date() },
      { title: 'Pasta dinner Trastevere', amount: 58, category: 'food', date: new Date() },
      { title: 'Colosseum + Forum ticket', amount: 22, category: 'activities', date: new Date() }
    ];

    for (const exp of europeExpenses) {
      expenses.push({ ...exp, trip: europe._id, paidBy: alice._id });
    }

    await Expense.insertMany(expenses);

    // Update totalSpent
    for (const trip of trips) {
      const result = await Expense.aggregate([
        { $match: { trip: trip._id } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]);
      await Trip.findByIdAndUpdate(trip._id, { totalSpent: result[0]?.total || 0 });
    }

    await Notification.insertMany([
      {
        user: alice._id,
        title: '⚠️ Budget Alert — European Summer',
        message: "You've used 62% of your budget. At current pace, you may exceed by $300.",
        type: 'budget_alert',
        trip: europe._id,
        priority: 'high',
        isRead: false
      },
      {
        user: alice._id,
        title: 'AI Insights Updated 🤖',
        message: 'New spending predictions for your Tokyo Cherry Blossom trip are ready.',
        type: 'ai_insight',
        trip: trips[1]._id,
        priority: 'medium',
        isRead: false
      },
      {
        user: alice._id,
        title: 'Welcome to TravelIQ! 🌍',
        message: 'Start your first trip and let AI guide your travel spending.',
        type: 'system',
        priority: 'low',
        isRead: true
      }
    ]);

    console.log('✅ Seed data inserted successfully!');
    console.log('   Demo credentials:');
    console.log('   Email: alice@demo.com | Password: demo123');
    console.log('   Email: bob@demo.com   | Password: demo123');
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err);
    process.exit(1);
  }
};

seed();
