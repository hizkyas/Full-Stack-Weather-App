import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const query = req.nextUrl.searchParams.get('q');
  if (!query) {
    return NextResponse.json({ error: 'Query parameter "q" is required.' }, { status: 400 });
  }

  try {
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=5&addressdetails=1`;
    const response = await fetch(url, {
      headers: { 'User-Agent': 'WeatherApp/1.0 (assessment@example.com)' },
    });

    if (!response.ok) {
      throw new Error(`Nominatim responded with status ${response.status}`);
    }

    const data = (await response.json()) as Array<{
      display_name: string; lat: string; lon: string; type: string;
    }>;

    if (!data || data.length === 0) {
      return NextResponse.json({ error: 'Location not found. Please try a different search term.' }, { status: 404 });
    }

    const results = data.map((item) => ({
      displayName: item.display_name,
      lat: parseFloat(item.lat),
      lon: parseFloat(item.lon),
      type: item.type,
    }));

    return NextResponse.json({ results });
  } catch (error: any) {
    console.error('Geocode error:', error);
    return NextResponse.json({ error: 'Failed to geocode location. Please try again.' }, { status: 500 });
  }
}
