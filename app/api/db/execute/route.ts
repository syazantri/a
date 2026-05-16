import { NextRequest, NextResponse } from 'next/server';
import { executeQuery } from '@/db';

export async function POST(req: NextRequest) {
  try {
    const { sqlQuery } = await req.json();

    if (!sqlQuery) {
      return NextResponse.json({ error: 'sqlQuery is required' }, { status: 400 });
    }

    const result = await executeQuery(sqlQuery);
    
    return NextResponse.json({ success: true, rowsAffected: result?.rowCount ?? 0 });
  } catch (error: any) {
    console.error('SQL Execution Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to execute SQL' }, { status: 500 });
  }
}
