const weatherForm = document.getElementById('weather-form');
const cityInput = document.getElementById('city-input');
const statusMessage = document.getElementById('status-message');
const weatherResult = document.getElementById('weather-result');

const cityNameEl = document.getElementById('city-name');
const tempValueEl = document.getElementById('temp-value');
const weatherDescEl = document.getElementById('weather-desc');
const windSpeedEl = document.getElementById('wind-speed');
const humidityValueEl = document.getElementById('humidity-value');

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

weatherForm.addEventListener('submit', async function (event) {
  event.preventDefault();
  const city = cityInput.value.trim();
  if (!city) return;

  statusMessage.textContent = 'Fetching weather data...';
  weatherResult.classList.add('hidden');

  try {
    // 1. Convert city name to coordinates using Open-Meteo Geocoding API
    const geoResponse = await fetch(
      `https://open-meteo.com{encodeURIComponent(city)}&count=1&language=en&format=json`
    );
    const geoData = await geoResponse.json();

    if (!geoData.results || geoData.results.length === 0) {
      statusMessage.textContent = 'City not found. Please try another name.';
      return;
    }

    const { latitude, longitude, name, country } = geoData.results[0];

    // 2. Fetch current weather conditions for those coordinates
    const weatherResponse = await fetch(
      `https://open-meteo.com{latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m`
    );
    const weatherData = await weatherResponse.json();
    const current = weatherData.current;

    // 3. Update the UI
    cityNameEl.textContent = `${name}, ${country}`;
    tempValueEl.textContent = Math.round(current.temperature_2m);
    weatherDescEl.textContent = weatherDescriptions[current.weather_code] || 'Current conditions';
    windSpeedEl.textContent = current.wind_speed_10m;
    humidityValueEl.textContent = current.relative_humidity_2m;

    statusMessage.textContent = '';
    weatherResult.classList.remove('hidden');
  } catch (error) {
    statusMessage.textContent = 'Unable to fetch weather data. Please try again.';
  }
});
