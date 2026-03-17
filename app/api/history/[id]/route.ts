import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// UPDATE a specific record
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const id = parseInt(params.id);
  if (isNaN(id)) {
    return NextResponse.json({ error: 'Invalid record ID.' }, { status: 400 });
  }

  try {
    const body = await req.json();
    const { notes, condition, startDate, endDate } = body;

    // Validate date range if provided
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        return NextResponse.json({ error: 'Invalid date format. Use YYYY-MM-DD.' }, { status: 400 });
      }
      if (end < start) {
        return NextResponse.json({ error: 'End date must be on or after start date.' }, { status: 400 });
      }
    }

    const updated = await prisma.weatherQuery.update({
      where: { id },
      data: {
        ...(notes !== undefined && { notes }),
        ...(condition !== undefined && { condition }),
        ...(startDate !== undefined && { startDate }),
        ...(endDate !== undefined && { endDate }),
      },
    });

    return NextResponse.json({ record: updated });
  } catch (error: any) {
    if (error.code === 'P2025') {
      return NextResponse.json({ error: 'Record not found.' }, { status: 404 });
    }
    console.error('PATCH /api/history error:', error);
    return NextResponse.json({ error: 'Failed to update record.' }, { status: 500 });
  }
}

// DELETE a specific record
export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const id = parseInt(params.id);
  if (isNaN(id)) {
    return NextResponse.json({ error: 'Invalid record ID.' }, { status: 400 });
  }

  try {
    await prisma.weatherQuery.delete({ where: { id } });
    return NextResponse.json({ message: 'Record deleted successfully.' });
  } catch (error: any) {
    if (error.code === 'P2025') {
      return NextResponse.json({ error: 'Record not found.' }, { status: 404 });
    }
    console.error('DELETE /api/history error:', error);
    return NextResponse.json({ error: 'Failed to delete record.' }, { status: 500 });
  }
}
