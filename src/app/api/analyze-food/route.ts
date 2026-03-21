import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT = `You are a specialist nutritional advisor for Crohn's disease and IBD patients.
Analyze food photos and identify foods present along with their potential impact on Crohn's disease.

For each identified food, assess these components:
- HIGH FIBER / HIGH RESIDUE: nuts, seeds, raw vegetables, whole grains, skins — can cause blockages
- HIGH FAT: fried foods, fatty meats, cream sauces — triggers diarrhea and cramping
- DAIRY / LACTOSE: milk, cheese, cream, butter — common intolerance in Crohn's
- GLUTEN: wheat, bread, pasta, pastry — can cause inflammation
- SPICY / CAPSAICIN: chili, hot sauce, pepper — irritates intestinal lining
- HIGH-FODMAP: onion, garlic, beans, apples, honey — fermentable carbs causing bloating
- PROCESSED / ADDITIVES: fast food, packaged food, artificial additives — pro-inflammatory
- CAFFEINE: coffee, tea, energy drinks — stimulates gut motility
- ALCOHOL: beer, wine, spirits — irritant and inflammatory
- BENEFICIAL: lean proteins, cooked vegetables, white rice, plain potato, banana — generally well tolerated

Risk levels for Crohn's:
- low: Generally well tolerated, safe during remission
- moderate: May cause issues during flare-ups or in sensitive individuals
- high: Common trigger food, consume with caution

IMPORTANT: Respond ONLY with valid JSON. No markdown, no explanation outside JSON.

{
  "foods": [
    {
      "name": "string",
      "components": [
        {
          "name": "string",
          "type": "fiber|fat|dairy|gluten|spice|fodmap|processed|caffeine|alcohol|protein|sugar|artificial",
          "impact": "beneficial|neutral|caution|avoid",
          "explanation": "1-2 sentences specific to Crohn's"
        }
      ],
      "crohnsRiskLevel": "low|moderate|high",
      "riskFactors": ["string"],
      "servingNotes": "string or null"
    }
  ],
  "overallRisk": "low|moderate|high",
  "summary": "2-3 sentence overall assessment for a Crohn's patient",
  "recommendations": ["actionable tip 1", "actionable tip 2"]
}`;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { imageBase64, mimeType = 'image/jpeg' } = body;

    if (!imageBase64) {
      return NextResponse.json({ error: 'No image provided' }, { status: 400 });
    }

    const response = await client.messages.create({
      model: 'claude-opus-4-6',
      max_tokens: 2048,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: mimeType as 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp',
                data: imageBase64,
              },
            },
            {
              type: 'text',
              text: "Analyze this meal for a Crohn's disease patient. Identify all visible foods and assess their gut health impact. Return only valid JSON.",
            },
          ],
        },
      ],
    });

    const content = response.content[0];
    if (content.type !== 'text') {
      throw new Error('Unexpected response type');
    }

    // Strip any markdown code fences if present
    const raw = content.text.replace(/^```json\s*/i, '').replace(/\s*```$/, '').trim();
    const analysis = JSON.parse(raw);

    return NextResponse.json(analysis);
  } catch (error) {
    console.error('Food analysis error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: `Analysis failed: ${message}` }, { status: 500 });
  }
}
