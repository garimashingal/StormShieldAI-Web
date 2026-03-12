import { NextResponse } from 'next/server';
import prisma from '@/lib/db';

export async function GET() {
    try {
        const history = await prisma.generatedAlert.findMany({
            orderBy: { generated_at: 'desc' },
            take: 20
        });
        return NextResponse.json(history);
    } catch (error) {
        console.error("Error fetching alert history:", error);
        return NextResponse.json({ error: "Failed to fetch history" }, { status: 500 });
    }
}
