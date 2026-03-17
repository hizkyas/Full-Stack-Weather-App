import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET all weather query records
export async function GET(req: NextRequest) {
  try {
    const records = await prisma.weatherQuery.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ records });
  } catch (error: any) {
    console.error('GET /api/history error:', error);
    return NextResponse.json({ error: 'Failed to retrieve history.' }, { status: 500 });
  }
}

// CREATE a new weather query record
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { location, latitude, longitude, startDate, endDate, temperature, feelsLike, humidity, windSpeed, condition, notes } = body;

    // Validate required fields
    if (!location || latitude == null || longitude == null || !startDate || !endDate) {
      return NextResponse.json({ error: 'Missing required fields: location, latitude, longitude, startDate, endDate.' }, { status: 400 });
    }

    // Validate date range
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return NextResponse.json({ error: 'Invalid date format. Use YYYY-MM-DD.' }, { status: 400 });
    }
    if (end < start) {
      return NextResponse.json({ error: 'End date must be on or after start date.' }, { status: 400 });
    }

    const record = await prisma.weatherQuery.create({
      data: {
        location,
        latitude,
        longitude,
        startDate,
        endDate,
        temperature: temperature ?? null,
        feelsLike: feelsLike ?? null,
        humidity: humidity ?? null,
        windSpeed: windSpeed ?? null,
        condition: condition ?? null,
        notes: notes ?? null,
      },
    });

    return NextResponse.json({ record }, { status: 201 });
  } catch (error: any) {
    console.error('POST /api/history error:', error);
    return NextResponse.json({ error: 'Failed to save record.' }, { status: 500 });
  }
}
