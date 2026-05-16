import { NextRequest, NextResponse } from 'next/server';
import { Readable } from 'stream';
import csv from 'csv-parser';
import { db, mockDb } from '@/db';
import { datasets, rawData } from '@/db/schema';
import { v4 as uuidv4 } from 'uuid';
import { eq } from 'drizzle-orm';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    const filename = file.name;
    const datasetId = uuidv4();

    if (db) {
       await db.insert(datasets).values({
         id: datasetId,
         filename,
         status: 'processing',
         rowCount: 0
       });
    } else {
       mockDb.datasets.push({
         id: datasetId,
         filename,
         status: 'processing',
         rowCount: 0,
         uploadTime: new Date()
       });
    }

    const webStream = file.stream();
    const nodeStream = Readable.fromWeb(webStream as any);

    let rowCount = 0;
    const batchSize = 1000;
    let currentBatch: any[] = [];

    await new Promise((resolve, reject) => {
      nodeStream
        .pipe(csv())
        .on('data', async (row: any) => {
           rowCount++;
           currentBatch.push({
             datasetId,
             data: row
           });

           if (currentBatch.length >= batchSize) {
             const batchToInsert = [...currentBatch];
             currentBatch = [];
             
             if (db) {
               await db.insert(rawData).values(batchToInsert).catch(console.error);
             } else {
               mockDb.rawData.push(...batchToInsert);
             }
           }
        })
        .on('end', async () => {
           if (currentBatch.length > 0) {
             if (db) {
               await db.insert(rawData).values(currentBatch).catch(console.error);
             } else {
               mockDb.rawData.push(...currentBatch);
             }
           }
           
           if (db) {
             await db.update(datasets)
                     .set({ status: 'completed', rowCount })
                     .where(eq(datasets.id, datasetId));
           } else {
             const ds = mockDb.datasets.find(d => d.id === datasetId);
             if (ds) {
               ds.status = 'completed';
               ds.rowCount = rowCount;
             }
           }
           
           resolve(null);
        })
        .on('error', (err: any) => {
           reject(err);
        });
    });

    return NextResponse.json({ success: true, datasetId, rowCount });

  } catch (error) {
    console.error('Upload Error:', error);
    return NextResponse.json({ error: 'Failed to process file' }, { status: 500 });
  }
}
