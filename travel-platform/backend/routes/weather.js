const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const Trip = require('../models/Trip');
const { getWeatherForecast } = require('../services/weatherService');
const { getSmartRecommendations } = require('../services/aiService');

router.use(authenticate);

router.get('/forecast', async (req, res, next) => {
  try {
    const { city, country, lat, lon } = req.query;
    if (!city) return res.status(400).json({ success: false, message: 'City is required' });

    const weather = await getWeatherForecast(city, country, lat, lon);
    res.json({ success: true, data: weather });
  } catch (error) {
    next(error);
  }
});

router.get('/trip/:tripId', async (req, res, next) => {
  try {
    const trip = await Trip.findById(req.params.tripId);
    if (!trip) return res.status(404).json({ success: false, message: 'Trip not found' });

    // Use cached data if fresh (< 3 hours)
    if (trip.weatherData?.lastFetched) {
      const age = (new Date() - new Date(trip.weatherData.lastFetched)) / (1000 * 60 * 60);
      if (age < 3 && trip.weatherData.forecast?.length > 0) {
        return res.json({ success: true, data: trip.weatherData, cached: true });
      }
    }

    const { city, country, coordinates } = trip.destination;
    const weather = await getWeatherForecast(city, country, coordinates?.lat, coordinates?.lng);

    trip.weatherData = { lastFetched: new Date(), forecast: weather.forecast, ...weather };
    await trip.save();

    res.json({ success: true, data: weather });
  } catch (error) {
    next(error);
  }
});

router.get('/recommendations/:tripId', async (req, res, next) => {
  try {
    const trip = await Trip.findById(req.params.tripId);
    if (!trip) return res.status(404).json({ success: false, message: 'Trip not found' });

    const recommendations = await getSmartRecommendations(
      trip.destination,
      trip.budget.total,
      Math.ceil((new Date(trip.endDate) - new Date(trip.startDate)) / (1000 * 60 * 60 * 24))
    );

    res.json({ success: true, data: recommendations });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
