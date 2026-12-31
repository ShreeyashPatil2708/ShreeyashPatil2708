// Current weather from Open-Meteo. No API key, no account.

import { CITY } from '../config.mjs';

const URL = 'https://api.open-meteo.com/v1/forecast';

export async function fetchWeather() {
  const params = new URLSearchParams({
    latitude: CITY.latitude,
    longitude: CITY.longitude,
    current: 'temperature_2m,is_day,precipitation,weather_code,cloud_cover,wind_speed_10m',
    daily: 'sunrise,sunset',
    timezone: CITY.timezone,
    forecast_days: '1',
  });

  const res = await fetch(`${URL}?${params}`);
  if (!res.ok) throw new Error(`Open-Meteo returned ${res.status}`);
  const data = await res.json();

  return {
    tempC: Math.round(data.current.temperature_2m),
    code: data.current.weather_code,
    isDay: data.current.is_day === 1,
    cloudCover: data.current.cloud_cover,
    precipitation: data.current.precipitation,
    windKph: data.current.wind_speed_10m,
    sunrise: data.daily.sunrise[0],
    sunset: data.daily.sunset[0],
    localTime: data.current.time,
    label: describe(data.current.weather_code),
  };
}

// WMO weather codes, grouped into the handful of scenes we actually draw.
export function describe(code) {
  if (code === 0) return 'clear';
  if (code <= 2) return 'partly cloudy';
  if (code === 3) return 'overcast';
  if (code <= 48) return 'fog';
  if (code <= 57) return 'drizzle';
  if (code <= 67) return 'rain';
  if (code <= 77) return 'snow';
  if (code <= 82) return 'showers';
  if (code <= 86) return 'snow';
  return 'thunderstorm';
}

export function sceneFor(code) {
  const label = describe(code);
  if (label === 'fog') return 'fog';
  if (label === 'snow') return 'snow';
  if (label === 'thunderstorm') return 'thunder';
  if (['drizzle', 'rain', 'showers'].includes(label)) return 'rain';
  if (label === 'overcast') return 'overcast';
  if (label === 'partly cloudy') return 'cloudy';
  return 'clear';
}
