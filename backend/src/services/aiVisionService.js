/**
 * AI Vision Service
 * Wraps Google Gemini Vision for complaint image classification.
 * Falls back to a deterministic mock analyzer when GEMINI_API_KEY is not set,
 * so the app is fully demoable without a live key.
 */
const fetch = require('node-fetch');

const CATEGORIES = ['garbage', 'plastic_waste', 'smoke', 'broken_road', 'waterlogging', 'illegal_dumping'];

const GEMINI_ENDPOINT = (model, key) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;

const VISION_PROMPT = `You are a civic-issue image classifier for a city government app.
Look at the image and respond ONLY with strict JSON, no markdown, no commentary, in this exact shape:
{
  "category": "garbage" | "plastic_waste" | "smoke" | "broken_road" | "waterlogging" | "illegal_dumping" | "none",
  "confidence": number (0-100),
  "severity": "low" | "medium" | "high" | "critical",
  "description": string (one short sentence),
  "looksFake": boolean (true if the image looks like a stock photo, screenshot, or heavily edited image rather than a real on-site photo)
}`;

async function analyzeImage(imageBuffer, mimeType) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return mockAnalyze(imageBuffer);
  }

  const model = process.env.GEMINI_MODEL || 'gemini-1.5-flash';
  const base64 = imageBuffer.toString('base64');

  const body = {
    contents: [{
      parts: [
        { text: VISION_PROMPT },
        { inline_data: { mime_type: mimeType, data: base64 } }
      ]
    }],
    generationConfig: { temperature: 0.2, responseMimeType: 'application/json' }
  };

  const resp = await fetch(GEMINI_ENDPOINT(model, apiKey), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

  if (!resp.ok) {
    console.error('Gemini API error, falling back to mock analyzer:', await resp.text());
    return mockAnalyze(imageBuffer);
  }

  const data = await resp.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  try {
    return JSON.parse(text);
  } catch (e) {
    console.error('Failed to parse Gemini response, falling back to mock:', text);
    return mockAnalyze(imageBuffer);
  }
}

// Deterministic mock so demos work without an API key.
// Uses buffer byte-sum to vary output believably across different images.
function mockAnalyze(imageBuffer) {
  const sum = imageBuffer.slice(0, 2048).reduce((a, b) => a + b, 0);
  const category = CATEGORIES[sum % CATEGORIES.length];
  const confidence = 78 + (sum % 21); // 78-98
  const severityPool = ['low', 'medium', 'high', 'critical'];
  const severity = severityPool[Math.floor(confidence / 25) % 4];
  return {
    category,
    confidence,
    severity,
    description: `Detected ${category.replace('_', ' ')} in the uploaded image.`,
    looksFake: false,
    _mock: true
  };
}

module.exports = { analyzeImage, CATEGORIES };
