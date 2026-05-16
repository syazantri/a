import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'GEMINI_API_KEY environment variable is missing.' }, { status: 500 });
    }
    const ai = new GoogleGenAI({ apiKey });

    const { userGoal, edaReport, chartsSummary, aggregateData } = await req.json();

    const prompt = `You are a Senior Analytics Engineer and Product Manager.
Synthesize the following data session into a final executive summary and actionable recommendations.
Adopt a highly professional, definitive tone suitable for a C-suite audience. 
Do NOT include any meta-language (e.g., do not say "Here is the report" or "Based on the data").

Context Provided:
1. User Goal: ${userGoal || 'Analyze the dataset to find actionable insights.'}
2. EDA Report:
${edaReport || '(No EDA report provided)'}
3. Charts Created:
${chartsSummary || '(No charts created)'}
4. Top-Level Data Points:
${aggregateData || '(No aggregate data provided)'}

Format the output entirely in Markdown and MUST include these EXACT sections:
# Executive Summary
# Key Findings
# Strategic Recommendations (Must include exactly 3 actionable business steps)
`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    if (!response.text) {
      throw new Error("Empty response from AI");
    }

    return NextResponse.json({ markdown: response.text });

  } catch (error: any) {
    console.error('Storytelling Error:', error);
    const errorMessage = error?.status === 'UNAVAILABLE' || error?.message?.includes('503') || error?.message?.includes('high demand') 
      ? 'The AI model is currently experiencing high demand. Please try again in a few moments.' 
      : error.message || 'Failed to generate story';
    return NextResponse.json({ error: errorMessage }, { status: error?.status === 'UNAVAILABLE' || error?.message?.includes('503') ? 503 : 500 });
  }
}
