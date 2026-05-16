import { NextRequest, NextResponse } from 'next/server';
import { db, executeQuery, mockDb } from '@/db';
import { GoogleGenAI, Type } from '@google/genai';

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'GEMINI_API_KEY environment variable is missing.' }, { status: 500 });
    }
    const ai = new GoogleGenAI({ apiKey });

    const { datasetId, prompt: userPrompt } = await req.json();

    if (!datasetId || !userPrompt) {
      return NextResponse.json({ error: 'datasetId and prompt are required' }, { status: 400 });
    }

    let sampleRows: any[] = [];
    if (db) {
      const result = await executeQuery("SELECT data FROM cleansed_data WHERE dataset_id = $1 LIMIT 5;", [datasetId]);
      sampleRows = result?.rows.map((r: any) => r.data) || [];
    } else {
      sampleRows = mockDb.rawData.filter(r => r.datasetId === datasetId).slice(0, 5).map(r => r.data);
    }

    if (sampleRows.length === 0) {
      return NextResponse.json({ error: 'No cleansed data found. Run Phase 2 first.' }, { status: 404 });
    }

    const sampleJson = JSON.stringify(sampleRows, null, 2);

    const aiPrompt = `You are a Senior Analytics Engineer and Data Visualization Specialist.
I have a PostgreSQL table 'cleansed_data' with columns:
- id: uuid
- dataset_id: uuid
- data: jsonb (contains the actual data)

Sample records from 'data' column for this dataset:
${sampleJson}

User Request: "${userPrompt}"

Based on the user request and sample data schema, generate:
1. 'sql_query': A safe, read-only PostgreSQL SELECT query that aggregates/transforms this data. 
   - YOU MUST ONLY USE 'SELECT'. NO INSERTS, DELETES, UPDATES, or alters.
   - Use the jsonb column 'data' for extraction. ALWAYS cast numbers to \`::numeric\` instead of \`::int\` or \`::integer\` to avoid syntax errors with decimals (e.g., (data->>'colName')::numeric).
   - Example: SELECT data->>'region' AS region, SUM((data->>'sales')::numeric) AS total_sales FROM cleansed_data WHERE dataset_id = 'YOUR_DATASET_ID_HERE' GROUP BY data->>'region'
   - MUST include the exact string 'YOUR_DATASET_ID_HERE' which I will replace dynamically. (WHERE dataset_id = 'YOUR_DATASET_ID_HERE')
2. 'plotly_config': A JSON object defining 'data' (array of traces) and 'layout' for react-plotly.js.
   - For chart type, colors, etc., match this design system: Background #FFFBF1, Surface #FFF2D0, Primary/Bars/Lines #E36A6A, Text #1A1A1A.
   - IMPORTANT: For the axis data in the trace (e.g. x, y, labels, values), use exact string placeholders matching the SELECT query's ALIASES wrapped in 'COL_aliasName'. E.g. if the SQL is 'SELECT data->>'region' AS region', then in plotly config use "x": "COL_region". My backend will replace these placeholders with the actual arrays of data fetched from the DB.

Return ONLY JSON matching this schema. NO markdown block.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: aiPrompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            sql_query: { type: Type.STRING },
            plotly_config: { 
                type: Type.OBJECT,
                properties: {
                    data: { type: Type.ARRAY, items: { type: Type.OBJECT } },
                    layout: { type: Type.OBJECT }
                }
            }
          },
          required: ["sql_query", "plotly_config"]
        }
      }
    });

    if (!response.text) {
      throw new Error("Empty response from AI");
    }

    const result = JSON.parse(response.text);

    const sqlQuery = result.sql_query.replace(/YOUR_DATASET_ID_HERE/g, datasetId);
    
    // Defensively limit the query to prevent massive JSON payloads that exceed memory/network limits
    const safeQuery = `SELECT * FROM (${sqlQuery}) AS sub_query LIMIT 2000`;

    let queryResults: any[] = [];
    if (db) {
         const execRes = await executeQuery(safeQuery);
         queryResults = execRes.rows;
    } else {
         queryResults = [{ dummyX: 'A', dummyY: 10 }]; 
    }
    
    const columns = Object.keys(queryResults[0] || {});
    const columnData = columns.reduce((acc: any, col) => {
        acc[col] = queryResults.map(r => r[col]);
        return acc;
    }, {});

    const replacePlaceholders = (obj: any): any => {
        if (Array.isArray(obj)) {
            return obj.map(replacePlaceholders);
        } else if (obj !== null && typeof obj === 'object') {
            const newObj: any = {};
            for (const key in obj) {
                const val = obj[key];
                if (typeof val === 'string' && val.startsWith('COL_')) {
                    const colName = val.substring(4);
                    if (columnData[colName]) {
                         newObj[key] = columnData[colName];
                    } else {
                         newObj[key] = val; 
                    }
                } else {
                    newObj[key] = replacePlaceholders(val);
                }
            }
            return newObj;
        }
        return obj;
    };

    const finalPlotlyData = replacePlaceholders(result.plotly_config.data);
    const finalPlotlyLayout = result.plotly_config.layout || {};
    
    finalPlotlyLayout.paper_bgcolor = 'transparent';
    finalPlotlyLayout.plot_bgcolor = 'transparent';
    finalPlotlyLayout.font = { family: 'inherit', color: '#1A1A1A' };

    return NextResponse.json({
       sql_query: safeQuery,
       data: finalPlotlyData,
       layout: finalPlotlyLayout
    });

  } catch (error: any) {
    console.error('Text-to-Chart Error:', error);
    const errorMessage = error?.status === 'UNAVAILABLE' || error?.message?.includes('503') || error?.message?.includes('high demand') 
      ? 'The AI model is currently experiencing high demand. Please try again in a few moments.' 
      : error.message || 'Failed to generate visualization';
    return NextResponse.json({ error: errorMessage }, { status: error?.status === 'UNAVAILABLE' || error?.message?.includes('503') ? 503 : 500 });
  }
}
