import { NextResponse } from 'next/server';
import { db, mockDb } from '@/db';
import { datasets } from '@/db/schema';
import { desc } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (db) {
     try {
       const result = await db.select().from(datasets).orderBy(desc(datasets.uploadTime));
       return NextResponse.json(result);
     } catch (err: any) {
       console.error('Database query missing:', err.message);
       return NextResponse.json([]);
     }
  } else {
     const result = [...mockDb.datasets].sort((a,b) => b.uploadTime.getTime() - a.uploadTime.getTime());
     return NextResponse.json(result);
  }
}
