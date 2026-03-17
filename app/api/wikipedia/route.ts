import { NextRequest, NextResponse } from 'next/server';

interface WikiGeoResult {
  pageid: number;
  title: string;
  lat: number;
  lon: number;
  dist: number;
  ns: number;
}

interface WikiPage {
  pageid: number;
  title: string;
  extract?: string;
}

export async function GET(req: NextRequest) {
  const lat = req.nextUrl.searchParams.get('lat');
  const lon = req.nextUrl.searchParams.get('lon');

  if (!lat || !lon) {
    return NextResponse.json({ summary: null, url: null, title: null });
  }

  try {
    // Use Wikipedia's Geosearch API — returns articles about places near these coordinates
    // This avoids completely unrelated text matches (like movie titles)
    const geoUrl = `https://en.wikipedia.org/w/api.php?action=query&list=geosearch&gscoord=${lat}|${lon}&gsradius=10000&gslimit=5&format=json&origin=*`;
    const geoRes = await fetch(geoUrl);
    const geoData = await geoRes.json() as { query?: { geosearch?: WikiGeoResult[] } };

    const geoResults = geoData.query?.geosearch ?? [];

    // Filter to prefer articles about populated places, cities, regions (ns=0 = main namespace)
    const best = geoResults.find((r) => r.ns === 0) ?? geoResults[0];

    if (!best) {
      return NextResponse.json({ summary: null, url: null, title: null });
    }

    // Fetch the extract for the best nearby article
    const extractUrl = `https://en.wikipedia.org/w/api.php?action=query&pageids=${best.pageid}&prop=extracts&exintro=true&explaintext=true&exsentences=5&format=json&origin=*`;
    const extractRes = await fetch(extractUrl);
    const extractData = await extractRes.json() as { query?: { pages?: Record<string, WikiPage> } };

    const pages = extractData.query?.pages ?? {};
    const page = Object.values(pages)[0];
    const extract = page?.extract ?? null;
    const summary = extract
      ? extract.slice(0, 600) + (extract.length > 600 ? '...' : '')
      : null;

    return NextResponse.json({
      title: best.title,
      summary,
      url: `https://en.wikipedia.org/wiki/${encodeURIComponent(best.title.replace(/ /g, '_'))}`,
      distanceKm: Math.round(best.dist / 100) / 10,
    });
  } catch (error: unknown) {
    console.error('Wikipedia Geosearch error:', error);
    return NextResponse.json({ summary: null, url: null, title: null });
  }
}

