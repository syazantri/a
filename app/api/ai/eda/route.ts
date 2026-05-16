import { NextRequest, NextResponse } from 'next/server';
import { db, executeQuery, mockDb } from '@/db';
import { GoogleGenAI } from '@google/genai';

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
      // Fetch some cleansed data for EDA
      const result = await executeQuery("SELECT data FROM cleansed_data WHERE dataset_id = $1 LIMIT 50;", [datasetId]);
      sampleRows = result?.rows.map((r: any) => r.data) || [];
    } else {
      sampleRows = mockDb.rawData.filter(r => r.datasetId === datasetId).slice(0, 50).map(r => r.data);
    }

    if (sampleRows.length === 0) {
      return NextResponse.json({ error: 'No cleansed data found for this dataset. Please run the AI Cleansing step first.' }, { status: 404 });
    }

    // Truncate large strings to avoid context limits
    const safeSampleRows = sampleRows.map(row => {
      const safeRow: any = {};
      for (const key in row) {
        if (typeof row[key] === 'string' && row[key].length > 500) {
           safeRow[key] = row[key].substring(0, 500) + '...[TRUNCATED]';
        } else {
           safeRow[key] = row[key];
        }
      }
      return safeRow;
    });

    const sampleJson = JSON.stringify(safeSampleRows, null, 2);

    const prompt = "You are a Senior Analytics Engineer.\n" +
      "Perform Exploratory Data Analysis (EDA) on the following cleansed dataset sample (JSON format).\n" +
      "Focus on:\n" +
      "1. Overall summary & schema inference.\n" +
      "2. Descriptive statistics (min, max, averages, distributions) based on the sample.\n" +
      "3. Noteworthy patterns, outliers, or missing values.\n" +
      "4. Business value suggestions.\n\n" +
      "Sample Data (First 50 rows, long text truncated):\n" +
      sampleJson + "\n\n" +
      "Return a comprehensive and highly readable Markdown report. Use appropriate headers, bullet points, and tables if necessary. Do NOT wrap the entire response in a JSON object, just output the raw Markdown.";

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    if (!response.text) {
      throw new Error("Empty response from AI");
    }

    return NextResponse.json({ markdown: response.text });

  } catch (error: any) {
    console.error('AI EDA Error:', error);
    const errorMessage = error?.status === 'UNAVAILABLE' || error?.message?.includes('503') || error?.message?.includes('high demand') 
      ? 'The AI model is currently experiencing high demand. Please try again in a few moments.' 
      : error.message || 'Failed to generate EDA report';
    return NextResponse.json({ error: errorMessage }, { status: error?.status === 'UNAVAILABLE' || error?.message?.includes('503') ? 503 : 500 });
  }
}
