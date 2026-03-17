import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

function toCSV(records: any[]): string {
  if (!records.length) return '';
  const headers = Object.keys(records[0]).join(',');
  const rows = records.map((r) =>
    Object.values(r)
      .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
      .join(',')
  );
  return [headers, ...rows].join('\n');
}

function toMarkdown(records: any[]): string {
  if (!records.length) return '# Weather History\n\nNo records found.';
  const headers = Object.keys(records[0]);
  const headerRow = '| ' + headers.join(' | ') + ' |';
  const divider = '| ' + headers.map(() => '---').join(' | ') + ' |';
  const rows = records.map(
    (r) => '| ' + headers.map((h) => String(r[h] ?? '')).join(' | ') + ' |'
  );
  return ['# Weather History', '', headerRow, divider, ...rows].join('\n');
}

function toXML(records: any[]): string {
  const items = records
    .map((r) => {
      const fields = Object.entries(r)
        .map(([k, v]) => `    <${k}>${String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</${k}>`)
        .join('\n');
      return `  <record>\n${fields}\n  </record>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<weatherHistory>\n${items}\n</weatherHistory>`;
}

export async function GET(req: NextRequest) {
  const format = req.nextUrl.searchParams.get('format') ?? 'json';

  try {
    const records = await prisma.weatherQuery.findMany({
      orderBy: { createdAt: 'desc' },
    });

    const plain = records.map((r) => ({
      id: r.id,
      location: r.location,
      latitude: r.latitude,
      longitude: r.longitude,
      startDate: r.startDate,
      endDate: r.endDate,
      temperature: r.temperature,
      feelsLike: r.feelsLike,
      humidity: r.humidity,
      windSpeed: r.windSpeed,
      condition: r.condition,
      notes: r.notes,
      createdAt: r.createdAt.toISOString(),
    }));

    switch (format) {
      case 'csv':
        return new Response(toCSV(plain), {
          headers: {
            'Content-Type': 'text/csv',
            'Content-Disposition': 'attachment; filename="weather_history.csv"',
          },
        });
      case 'xml':
        return new Response(toXML(plain), {
          headers: {
            'Content-Type': 'application/xml',
            'Content-Disposition': 'attachment; filename="weather_history.xml"',
          },
        });
      case 'md':
        return new Response(toMarkdown(plain), {
          headers: {
            'Content-Type': 'text/markdown',
            'Content-Disposition': 'attachment; filename="weather_history.md"',
          },
        });
      default:
        return new Response(JSON.stringify(plain, null, 2), {
          headers: {
            'Content-Type': 'application/json',
            'Content-Disposition': 'attachment; filename="weather_history.json"',
          },
        });
    }
  } catch (error: any) {
    console.error('Export error:', error);
    return NextResponse.json({ error: 'Failed to export data.' }, { status: 500 });
  }
}
