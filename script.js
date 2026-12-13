/** DOM element references for the weather widget form and display */
const weatherForm = document.getElementById('weather-form');
const cityInput = document.getElementById('city-input');
const statusMessage = document.getElementById('status-message');
const weatherResult = document.getElementById('weather-result');

const cityNameEl = document.getElementById('city-name');
const tempValueEl = document.getElementById('temp-value');
const weatherDescEl = document.getElementById('weather-desc');
const windSpeedEl = document.getElementById('wind-speed');
const humidityValueEl = document.getElementById('humidity-value');

/** Maps Open-Meteo WMO weather codes to human-readable descriptions */
const weatherDescriptions = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Foggy',
  48: 'Depositing rime fog',
  51: 'Light drizzle',
  61: 'Slight rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  71: 'Slight snow',
  80: 'Rain showers',
  95: 'Thunderstorm'
};

/** Stores the active AbortController to cancel overlapping requests */
let activeController = null;

/**
 * Fetches latitude and longitude for a given city name using Open-Meteo Geocoding API.
 * @param {string} city - Name of the city to search.
 * @param {AbortSignal} signal - AbortSignal to cancel the request if needed.
 * @returns {Promise<Object>} Location object containing latitude, longitude, name, and country.
 */
async function fetchCityCoordinates(city, signal) {
  const geoUrl = `https://open-meteo.com{encodeURIComponent(city)}&count=1&language=en&format=json`;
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
 * Fetches current weather conditions for given coordinates using Open-Meteo Forecast API.
 * @param {number} latitude - Geographic latitude.
 * @param {number} longitude - Geographic longitude.
 * @param {AbortSignal} signal - AbortSignal to cancel the request if needed.
 * @returns {Promise<Object>} Current weather object from the API response.
 */
async function fetchCurrentWeather(latitude, longitude, signal) {
  const weatherUrl = `https://open-meteo.com{latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m`;
  const response = await fetch(weatherUrl, { signal });

  if (!response.ok) {
    throw new Error('Failed to fetch weather forecast.');
  }

  const data = await response.json();
  if (!data.current) {
    throw new Error('Current weather data is unavailable for this location.');
  }

  return data.current;
}

/**
 * Updates the DOM elements with the retrieved location and weather data.
 * @param {Object} location - Location details (name, country).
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
 * Orchestrates the form submission, cancels prior requests, and updates the UI.
 */
weatherForm.addEventListener('submit', async function (event) {
  event.preventDefault();
  const city = cityInput.value.trim();
  if (!city) return;

  // Cancel any in-flight request before starting a new one
  if (activeController) {
    activeController.abort();
  }
  activeController = new AbortController();

  statusMessage.textContent = 'Fetching weather data...';
  weatherResult.classList.add('hidden');

  try {
    const location = await fetchCityCoordinates(city, activeController.signal);
    const currentWeather = await fetchCurrentWeather(location.latitude, location.longitude, activeController.signal);
    updateWeatherUI(location, currentWeather);
  } catch (error) {
    if (error.name === 'AbortError') return;
    statusMessage.textContent = error.message || 'Unable to fetch weather data. Please try again.';
  }
});
