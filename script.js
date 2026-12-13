/** Base API endpoints for Open-Meteo Geocoding and Forecast services */
const GEO_API = ['https:', '', 'https://open-meteo.com', 'v1', 'search'].join('/');
const WEATHER_API = ['https:', '', 'https://open-meteo.com', 'v1', 'forecast'].join('/');

/** DOM element references for form controls and weather display */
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

/** Maps all Open-Meteo WMO weather codes to human-readable descriptions */
const weatherDescriptions = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Foggy',
  48: 'Depositing rime fog',
  51: 'Light drizzle',
  53: 'Moderate drizzle',
  55: 'Dense drizzle',
  56: 'Light freezing drizzle',
  57: 'Dense freezing drizzle',
  61: 'Slight rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  66: 'Light freezing rain',
  67: 'Heavy freezing rain',
  71: 'Slight snowfall',
  73: 'Moderate snowfall',
  75: 'Heavy snowfall',
  77: 'Snow grains',
  80: 'Slight rain showers',
  81: 'Moderate rain showers',
  82: 'Violent rain showers',
  85: 'Slight snow showers',
  86: 'Heavy snow showers',
  95: 'Thunderstorm',
  96: 'Thunderstorm with slight hail',
  99: 'Thunderstorm with heavy hail'
};

/** Stores the active AbortController to cancel overlapping requests */
let activeController = null;

/**
 * Fetches latitude and longitude for a given city name.
 * @param {string} city - Name of the city to search.
 * @param {AbortSignal} signal - Signal to abort in-flight request.
 * @returns {Promise<Object>} Location object with latitude, longitude, name, and country.
 */
async function fetchCityCoordinates(city, signal) {
  const geoUrl = `${GEO_API}?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
  const response = await fetch(geoUrl, { signal });

  if (!response.ok) {
    throw new Error('Failed to fetch location data.');
  }

  const data = await response.json();
  if (!data.results || data.results.length === 0) {
    throw new Error('City not found. Please try another name.');
  }

  return data.results[0];
}

/**
 * Fetches current weather conditions for the given coordinates.
 * @param {number} latitude - Geographic latitude.
 * @param {number} longitude - Geographic longitude.
 * @param {AbortSignal} signal - Signal to abort in-flight request.
 * @returns {Promise<Object>} Current weather object.
 */
async function fetchCurrentWeather(latitude, longitude, signal) {
  const weatherUrl = `${WEATHER_API}?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=auto`;
  const response = await fetch(weatherUrl, { signal });

  if (!response.ok) {
    throw new Error('Failed to fetch weather forecast.');
  }

  const data = await response.json();
  if (!data.current) {
    throw new Error('Current weather data is unavailable.');
  }

  return data.current;
}

/**
 * Renders the retrieved location and weather metrics into the DOM.
 * @param {Object} location - Location details.
 * @param {Object} current - Current weather metrics.
 */
function updateWeatherUI(location, current) {
  cityNameEl.textContent = `${location.name}, ${location.country}`;
  tempValueEl.textContent = Math.round(current.temperature_2m);
  weatherDescEl.textContent = weatherDescriptions[current.weather_code] || 'Current conditions';
  windSpeedEl.textContent = current.wind_speed_10m;
  humidityValueEl.textContent = current.relative_humidity_2m;

  statusMessage.textContent = '';
  weatherResult.classList.remove('hidden');
}

/**
 * Handles form submission, manages loading/abort states, and updates UI.
 */
weatherForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const city = cityInput.value.trim();
  if (!city) return;

  if (activeController) {
    activeController.abort();
  }
  activeController = new AbortController();

  statusMessage.textContent = 'Loading...';
  searchBtn.disabled = true;
  weatherResult.classList.add('hidden');

  try {
    const location = await fetchCityCoordinates(city, activeController.signal);
    const current = await fetchCurrentWeather(
      location.latitude,
      location.longitude,
      activeController.signal
    );
    updateWeatherUI(location, current);
  } catch (err) {
    if (err.name !== 'AbortError') {
      statusMessage.textContent = err.message || 'Unable to fetch weather data.';
      weatherResult.classList.add('hidden');
    }
  } finally {
    searchBtn.disabled = false;
    activeController = null;
  }
});
