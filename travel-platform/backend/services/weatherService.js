/**
 * Weather Service - Integrates with OpenWeatherMap API
 * Falls back to intelligent mock data if API key not configured
 */

const https = require('https');

const WEATHER_CONDITIONS = [
  { main: 'Clear', description: 'clear sky', icon: '☀️' },
  { main: 'Clouds', description: 'partly cloudy', icon: '⛅' },
  { main: 'Rain', description: 'light rain', icon: '🌧️' },
  { main: 'Thunderstorm', description: 'thunderstorm', icon: '⛈️' },
  { main: 'Snow', description: 'light snow', icon: '❄️' },
  { main: 'Drizzle', description: 'drizzle', icon: '🌦️' },
  { main: 'Fog', description: 'foggy', icon: '🌫️' }
];

const CLIMATE_BY_MONTH = {
  // Northern hemisphere summer (Jun-Aug) = hot, winter (Dec-Feb) = cold
  tropical: { temp: 28, humidity: 80 },
  mediterranean: { temp: 22, humidity: 55 },
  temperate: { temp: 15, humidity: 65 },
  cold: { temp: 5, humidity: 75 }
};

function getClimate(country, month) {
  const tropicalCountries = ['Thailand', 'Vietnam', 'Indonesia', 'Philippines', 'India', 'Cambodia', 'Malaysia', 'Singapore'];
  const mediterraneanCountries = ['Spain', 'Italy', 'Greece', 'France', 'Portugal', 'Turkey', 'Morocco'];

  if (tropicalCountries.some(c => country?.includes(c))) return CLIMATE_BY_MONTH.tropical;
  if (mediterraneanCountries.some(c => country?.includes(c))) return CLIMATE_BY_MONTH.mediterranean;

  const isNorthernSummer = month >= 5 && month <= 8;
  if (isNorthernSummer) return CLIMATE_BY_MONTH.temperate;
  return CLIMATE_BY_MONTH.cold;
}

function generateMockForecast(city, country, days = 7) {
  const month = new Date().getMonth();
  const climate = getClimate(country, month);
  const forecast = [];

  for (let i = 0; i < days; i++) {
    const date = new Date();
    date.setDate(date.getDate() + i);
    
    const tempVariation = (Math.random() - 0.5) * 8;
    const condition = WEATHER_CONDITIONS[Math.floor(Math.random() * WEATHER_CONDITIONS.length)];
    
    forecast.push({
      date: date.toISOString().split('T')[0],
      temp: Math.round(climate.temp + tempVariation),
      tempMin: Math.round(climate.temp + tempVariation - 4),
      tempMax: Math.round(climate.temp + tempVariation + 4),
      humidity: Math.round(climate.humidity + (Math.random() - 0.5) * 20),
      condition: condition.main,
      description: condition.description,
      icon: condition.icon,
      windSpeed: Math.round(5 + Math.random() * 20),
      isMock: true
    });
  }

  return {
    city,
    country,
    forecast,
    source: 'AI Mock Data',
    generatedAt: new Date().toISOString()
  };
}

async function getWeatherForecast(city, country, lat, lon) {
  const apiKey = process.env.WEATHER_API_KEY;

  if (!apiKey || apiKey === 'your_openweathermap_api_key') {
    return generateMockForecast(city, country);
  }

  return new Promise((resolve, reject) => {
    const query = lat && lon ? `lat=${lat}&lon=${lon}` : `q=${encodeURIComponent(city + ',' + (country || ''))}`;
    const url = `https://api.openweathermap.org/data/2.5/forecast?${query}&appid=${apiKey}&units=metric&cnt=40`;

    https.get(url, (resp) => {
      let data = '';
      resp.on('data', chunk => data += chunk);
      resp.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          if (parsed.cod !== '200') {
            return resolve(generateMockForecast(city, country));
          }

          const dailyMap = {};
          parsed.list.forEach(item => {
            const date = item.dt_txt.split(' ')[0];
            if (!dailyMap[date]) {
              dailyMap[date] = {
                date,
                temp: item.main.temp,
                tempMin: item.main.temp_min,
                tempMax: item.main.temp_max,
                humidity: item.main.humidity,
                condition: item.weather[0].main,
                description: item.weather[0].description,
                icon: `https://openweathermap.org/img/wn/${item.weather[0].icon}.png`,
                windSpeed: item.wind.speed,
                isMock: false
              };
            }
          });

          resolve({
            city: parsed.city?.name || city,
            country: parsed.city?.country || country,
            forecast: Object.values(dailyMap).slice(0, 7),
            source: 'OpenWeatherMap',
            generatedAt: new Date().toISOString()
          });
        } catch {
          resolve(generateMockForecast(city, country));
        }
      });
    }).on('error', () => {
      resolve(generateMockForecast(city, country));
    });
  });
}

module.exports = { getWeatherForecast };
