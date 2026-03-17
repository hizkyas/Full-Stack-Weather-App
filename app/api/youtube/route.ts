import { NextRequest, NextResponse } from 'next/server';

interface YouTubeSnippet {
  title: string;
  description: string;
  thumbnails: {
    medium?: { url: string; width: number; height: number };
    default?: { url: string };
  };
  publishedAt: string;
  channelTitle: string;
}

interface YouTubeItem {
  id: { videoId: string };
  snippet: YouTubeSnippet;
}

interface YouTubeAPIResponse {
  items?: YouTubeItem[];
  error?: { message: string };
}

export async function GET(req: NextRequest) {
  const location = req.nextUrl.searchParams.get('location');
  if (!location) {
    return NextResponse.json({ error: 'location parameter is required.' }, { status: 400 });
  }

  const apiKey = process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'YouTube API key not configured.' }, { status: 500 });
  }

  try {
    const query = encodeURIComponent(`${location} travel tourism`);
    const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${query}&type=video&maxResults=4&relevanceLanguage=en&key=${apiKey}`;

    const res = await fetch(url);
    const data = await res.json() as YouTubeAPIResponse;

    if (!res.ok || data.error) {
      console.error('YouTube API error:', data.error);
      return NextResponse.json({ error: data.error?.message ?? 'YouTube API request failed.' }, { status: 502 });
    }

    const videos = (data.items ?? []).map((item) => ({
      videoId: item.id.videoId,
      title: item.snippet.title,
      description: item.snippet.description,
      thumbnail: item.snippet.thumbnails.medium?.url ?? item.snippet.thumbnails.default?.url ?? '',
      channelTitle: item.snippet.channelTitle,
      publishedAt: item.snippet.publishedAt,
      url: `https://www.youtube.com/watch?v=${item.id.videoId}`,
      embedUrl: `https://www.youtube.com/embed/${item.id.videoId}`,
    }));

    return NextResponse.json({ videos });
  } catch (error: unknown) {
    console.error('YouTube fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch YouTube videos.' }, { status: 500 });
  }
}
