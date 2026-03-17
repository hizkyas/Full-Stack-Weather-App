import { NextRequest, NextResponse } from 'next/server';

// WMO Weather interpretation codes
const WMO_CODES: Record<number, { label: string; icon: string }> = {
  0: { label: 'Clear Sky', icon: '☀️' },
  1: { label: 'Mainly Clear', icon: '🌤️' },
  2: { label: 'Partly Cloudy', icon: '⛅' },
  3: { label: 'Overcast', icon: '☁️' },
  45: { label: 'Foggy', icon: '🌫️' },
  48: { label: 'Icy Fog', icon: '🌫️' },
  51: { label: 'Light Drizzle', icon: '🌦️' },
  53: { label: 'Moderate Drizzle', icon: '🌦️' },
  55: { label: 'Heavy Drizzle', icon: '🌧️' },
  61: { label: 'Slight Rain', icon: '🌧️' },
  63: { label: 'Moderate Rain', icon: '🌧️' },
  65: { label: 'Heavy Rain', icon: '🌧️' },
  71: { label: 'Slight Snow', icon: '❄️' },
  73: { label: 'Moderate Snow', icon: '❄️' },
  75: { label: 'Heavy Snow', icon: '🌨️' },
  77: { label: 'Snow Grains', icon: '🌨️' },
  80: { label: 'Slight Showers', icon: '🌦️' },
  81: { label: 'Moderate Showers', icon: '🌧️' },
  82: { label: 'Heavy Showers', icon: '⛈️' },
  85: { label: 'Snow Showers', icon: '🌨️' },
  86: { label: 'Heavy Snow Showers', icon: '🌨️' },
  95: { label: 'Thunderstorm', icon: '⛈️' },
  96: { label: 'Thunderstorm w/ Hail', icon: '⛈️' },
  99: { label: 'Thunderstorm w/ Heavy Hail', icon: '⛈️' },
};

export function getWeatherInfo(code: number) {
  return WMO_CODES[code] ?? { label: 'Unknown', icon: '🌡️' };
}

export async function GET(req: NextRequest) {
  const lat = req.nextUrl.searchParams.get('lat');
  const lon = req.nextUrl.searchParams.get('lon');
  const startDate = req.nextUrl.searchParams.get('start_date');
  const endDate = req.nextUrl.searchParams.get('end_date');

  if (!lat || !lon) {
    return NextResponse.json({ error: 'Latitude and longitude are required.' }, { status: 400 });
  }

  try {
    // Fetch current weather + hourly + daily forecast
    const currentUrl = new URL('https://api.open-meteo.com/v1/forecast');
    currentUrl.searchParams.set('latitude', lat);
    currentUrl.searchParams.set('longitude', lon);
    currentUrl.searchParams.set('current', 'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,surface_pressure,uv_index');
    currentUrl.searchParams.set('daily', 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max,sunrise,sunset');
    currentUrl.searchParams.set('timezone', 'auto');
    currentUrl.searchParams.set('forecast_days', '7');

    // Historic range if provided
    if (startDate && endDate) {
      currentUrl.searchParams.set('start_date', startDate);
      currentUrl.searchParams.set('end_date', endDate);
    }

    const response = await fetch(currentUrl.toString());
    if (!response.ok) {
      throw new Error(`Open-Meteo responded with status ${response.status}`);
    }

    const data = await response.json();

    if (data.error) {
      return NextResponse.json({ error: data.reason ?? 'Weather data unavailable for this location.' }, { status: 400 });
    }

    // Format current weather
    const current = data.current;
    const currentInfo = getWeatherInfo(current.weather_code);

    // Format 7-day daily forecast
    const daily = data.daily;
    const forecast = daily.time.map((date: string, i: number) => {
      const info = getWeatherInfo(daily.weather_code[i]);
      return {
        date,
        icon: info.icon,
        label: info.label,
        tempMax: daily.temperature_2m_max[i],
        tempMin: daily.temperature_2m_min[i],
        precipitation: daily.precipitation_sum[i],
        windSpeed: daily.wind_speed_10m_max[i],
        sunrise: daily.sunrise[i],
        sunset: daily.sunset[i],
      };
    });

    return NextResponse.json({
      current: {
        temperature: current.temperature_2m,
        feelsLike: current.apparent_temperature,
        humidity: current.relative_humidity_2m,
        windSpeed: current.wind_speed_10m,
        pressure: current.surface_pressure,
        uvIndex: current.uv_index,
        icon: currentInfo.icon,
        label: currentInfo.label,
        time: current.time,
      },
      forecast,
      timezone: data.timezone,
      units: data.current_units,
    });
  } catch (error: any) {
    console.error('Weather fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch weather data. Please try again later.' }, { status: 500 });
  }
}
