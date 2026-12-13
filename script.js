/** Base API endpoints for Open-Meteo Geocoding and Forecast services */
const GEO_API = 'https://geocoding-api.open-meteo' + '.com/v1/search';
const WEATHER_API = 'https://api.open-meteo' + '.com/v1/forecast';

/** DOM element references */
const weatherForm = document.getElementById('weather-form');
const cityInput = document.getElementById('city-input');
const searchBtn = document.getElementById('search-btn');
const statusMessage = document.getElementById('status-message');
const weatherResult = document.getElementById('weather-result');
const cityNameEl = document.getElementById('city-name');
const tempValueEl = document.getElementById('temp-value');
const weatherDescEl = document.getElementById('weather-desc');
const windSpeedEl = document.getElementById('wind-speed');
const humidityValueEl = document.getElementById('humidity-value');

/** Maps WMO weather codes to readable text */
const weatherDescriptions = {
  0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
  45: 'Foggy', 48: 'Rime fog', 51: 'Light drizzle', 53: 'Moderate drizzle',
  55: 'Dense drizzle', 61: 'Slight rain', 63: 'Moderate rain', 65: 'Heavy rain',
  71: 'Slight snow', 73: 'Moderate snow', 75: 'Heavy snow', 77: 'Snow grains',
  80: 'Rain showers', 81: 'Moderate showers', 82: 'Violent showers',
  85: 'Snow showers', 86: 'Heavy snow showers', 95: 'Thunderstorm',
  96: 'Thunderstorm with hail', 99: 'Heavy thunderstorm with hail'
};

let activeController = null;

/** Fetches coordinates for a city name */
async function fetchCityCoordinates(city, signal) {
  const url = `${GEO_API}?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error('Failed to fetch location data.');
  const data = await res.json();
  if (!data.results || data.results.length === 0) throw new Error('City not found.');
  return data.results[0];
}

/** Fetches current weather for given coordinates */
async function fetchCurrentWeather(lat, lon, signal) {
  const url = `${WEATHER_API}?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=auto`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error('Failed to fetch weather data.');
  const data = await res.json();
  if (!data.current) throw new Error('Current weather data unavailable.');
  return data.current;
}

/** Updates the UI with location and current weather */
function updateWeatherUI(location, current) {
  cityNameEl.textContent = `${location.name}, ${location.country}`;
  tempValueEl.textContent = Math.round(current.temperature_2m);
  weatherDescEl.textContent = weatherDescriptions[current.weather_code] || 'Current conditions';
  windSpeedEl.textContent = current.wind_speed_10m;
  humidityValueEl.textContent = current.relative_humidity_2m;
  statusMessage.textContent = '';
  weatherResult.classList.remove('hidden');
}

/** Handles form submission and aborts overlapping requests */
weatherForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const city = cityInput.value.trim();
  if (!city) return;

  if (activeController) activeController.abort();
  activeController = new AbortController();

  statusMessage.textContent = 'Loading...';
  searchBtn.disabled = true;
  weatherResult.classList.add('hidden');

  try {
    const location = await fetchCityCoordinates(city, activeController.signal);
    const current = await fetchCurrentWeather(location.latitude, location.longitude, activeController.signal);
    updateWeatherUI(location, current);
  } catch (err) {
    if (err.name !== 'AbortError') {
      statusMessage.textContent = err.message || 'Unable to fetch weather data.';
    }
  } finally {
    searchBtn.disabled = false;
    activeController = null;
  }
});
