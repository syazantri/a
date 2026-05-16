import { NextRequest, NextResponse } from 'next/server';
import { db, mockDb } from '@/db';
import { rawData } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { GoogleGenAI, Type } from '@google/genai';

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'GEMINI_API_KEY environment variable is missing.' }, { status: 500 });
    }
    const ai = new GoogleGenAI({ apiKey });

    const { datasetId } = await req.json();

    if (!datasetId) {
      return NextResponse.json({ error: 'datasetId is required' }, { status: 400 });
    }

    let sampleRows: any[] = [];
    if (db) {
      sampleRows = await db.select().from(rawData).where(eq(rawData.datasetId, datasetId));
      sampleRows = sampleRows.slice(0, 10);
    } else {
      sampleRows = mockDb.rawData.filter(r => r.datasetId === datasetId).slice(0, 10);
    }

    if (sampleRows.length === 0) {
      return NextResponse.json({ error: 'No data found for this dataset' }, { status: 404 });
    }

    const sampleJson = JSON.stringify(sampleRows.map(r => r.data), null, 2);

    const prompt = "You are a Senior Data Engineer.\n" +
      "I have a PostgreSQL table 'raw_data' containing raw CSV rows in a JSONB column named 'data'.\n" +
      "The table schema is:\n" +
      "- id: uuid\n" +
      "- dataset_id: uuid\n" +
      "- data: jsonb (contains the actual row data)\n\n" +
      "I have another table 'cleansed_data' with the same schema:\n" +
      "- id: uuid\n" +
      "- dataset_id: uuid\n" +
      "- data: jsonb\n\n" +
      "Please analyze the following sample data from 'raw_data' for dataset_id: " + datasetId + "\n" +
      "Sample data:\n" + sampleJson + "\n\n" +
      "Identify anomalies (e.g., inconsistent formats, wrong data types, nulls in important fields).\n" +
      "Then, write an executable PostgreSQL query using CTEs that:\n" +
      "1. Selects the rows from raw_data for this dataset_id.\n" +
      "2. Cleanses and transforms the 'data' JSONB object within the JSON structure or rebuilding it. (When casting numeric fields, ALWAYS use ::numeric instead of ::int or ::integer to prevent errors with decimals).\n" +
      "3. Inserts the cleansed rows into 'cleansed_data' (dataset_id, data).\n\n" +
      "Important: Return ONLY valid JSON respecting the following schema. I will parse it programmatically. Do NOT include markdown code blocks.\n\n" +
      "Response Schema:\n" +
      "{\n" +
      "  \"anomalies\": [\"anomaly 1\", \"anomaly 2\"],\n" +
      "  \"sqlQuery\": \"INSERT INTO cleansed_data (dataset_id, data) SELECT dataset_id, jsonb_build_object('col1', (data->>'col1')::text, ...) FROM raw_data WHERE dataset_id = 'YOUR_DATASET_ID_HERE';\"\n" +
      "}";

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            anomalies: { type: Type.ARRAY, items: { type: Type.STRING } },
            sqlQuery: { type: Type.STRING }
          },
          required: ["anomalies", "sqlQuery"]
        }
      }
    });

    if (!response.text) {
      throw new Error("Empty response from AI");
    }

    const result = JSON.parse(response.text);

    // Replace literal 'YOUR_DATASET_ID_HERE' with actual if AI included it literally
    result.sqlQuery = result.sqlQuery.replace(/YOUR_DATASET_ID_HERE/g, datasetId);

    return NextResponse.json(result);

  } catch (error: any) {
    console.error('AI Cleanse Error:', error);
    const errorMessage = error?.status === 'UNAVAILABLE' || error?.message?.includes('503') || error?.message?.includes('high demand') 
      ? 'The AI model is currently experiencing high demand. Please try again in a few moments.' 
      : error.message || 'Failed to generate cleanse recommendation';
    return NextResponse.json({ error: errorMessage }, { status: error?.status === 'UNAVAILABLE' || error?.message?.includes('503') ? 503 : 500 });
  }
}
