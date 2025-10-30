import fetch from 'node-fetch';

const DEFAULT_GEMINI_API_KEY = 'YOUR_GEMINI_API_KEY_HERE'; // Replace with your actual Gemini API key

export interface CodeCompletionRequest {
  code: string;
  language: string;
  cursor: { line: number; column: number };
  apiKey?: string;
  provider?: string;
  model?: string;
}

export interface CodeCompletionResponse {
  suggestion: string;
  confidence: number;
}

export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

export interface CodeGenerationRequest {
  prompt: string;
  language: string;
  context?: string;
  apiKey?: string;
  provider?: string;
  model?: string;
}

export async function getCodeCompletion(request: CodeCompletionRequest): Promise<CodeCompletionResponse> {
  try {
    const prompt = `Complete the following ${request.language} code at line ${request.cursor.line}, column ${request.cursor.column}:
\n${request.code}\n\nProvide a concise code completion suggestion. Focus on the most likely next code snippet.`;

    // Only use Gemini REST API
    const geminiRes = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-goog-api-key': request.apiKey || DEFAULT_GEMINI_API_KEY,
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt }
            ]
          }
        ]
      }),
    });
    const geminiData = await geminiRes.json();
    const suggestion = geminiData.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return { suggestion, confidence: 0.8 };
  } catch (error) {
    console.error('Code completion error:', error);
    throw new Error('Failed to get code completion');
  }
}

export async function generateCode(request: CodeGenerationRequest): Promise<any> {
  try {
    if (!request.apiKey || request.apiKey.trim() === '') {
      throw new Error('Missing or invalid API key. Please set your Gemini API key in the settings.');
    }
    const systemPrompt = `You are an expert ${request.language} developer. When asked to generate or modify code, always return ONLY a JSON object with an 'actions' array. Each action should have: type ('create' or 'update'), file (file name with extension), and content (the full file content). Do NOT include any explanations, comments, or extra text. Do NOT use code blocks. Do NOT output anything except the JSON object. Example:
{
  "actions": [
    { "type": "create", "file": "utils.js", "content": "export function foo() {}" }, { "type": "update", "file": "App.tsx", "content": "..." }
  ]
}`;
    const userPrompt = `${request.prompt}${request.context ? `

Context:
${request.context}` : ''}

If you need to create or update files, return ONLY the JSON as described above. Do NOT include any explanations, comments, or code formatting. Do NOT use code blocks. Only output the JSON object.`;

    let aiResponse = '';
    // Only use Gemini REST API
    const geminiRes = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-goog-api-key': request.apiKey || DEFAULT_GEMINI_API_KEY,
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: userPrompt }
            ]
          }
        ]
      }),
    });
    const geminiData = await geminiRes.json();
    aiResponse = geminiData.candidates?.[0]?.content?.parts?.[0]?.text || '';

    // Try to extract JSON from the AI response
    let actions = [];
    let parseError = null;
    try {
      // Remove code block if present
      let jsonText = aiResponse.trim();
      if (jsonText.startsWith('```json')) {
        jsonText = jsonText.replace(/^```json/, '').replace(/```$/, '').trim();
      } else if (jsonText.startsWith('```')) {
        jsonText = jsonText.replace(/^``/, '').replace(/```$/, '').trim();
      }
      // Try to find the first {...} block
      const jsonMatch = jsonText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        actions = parsed.actions || [];
      } else {
        throw new Error('No JSON object found in AI response');
      }
    } catch (err) {
      parseError = err;
      console.error('Failed to parse AI file actions JSON:', err, aiResponse);
    }
    return { actions, raw: aiResponse, parseError };
  } catch (error: any) {
    console.error('Code generation error:', error);
    throw new Error(error.message || 'Failed to generate code');
  }
}

export async function chatWithAI(messages: ChatMessage[], apiKey?: string, provider?: string, model?: string): Promise<string> {
  try {
    // Only use Gemini REST API
    const prompt = messages.map(msg => `${msg.role}: ${msg.content}`).join('\n');
    const geminiRes = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-goog-api-key': apiKey || DEFAULT_GEMINI_API_KEY,
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt }
            ]
          }
        ]
      }),
    });
    const geminiData = await geminiRes.json();
    return geminiData.candidates?.[0]?.content?.parts?.[0]?.text || '';
  } catch (error) {
    console.error('AI chat error:', error);
    throw new Error('Failed to get AI response');
  }
}

export async function explainCode(code: string, language: string): Promise<string> {
  try {
    // Only use Gemini REST API
    const prompt = `Explain this ${language} code:\n\n${code}`;
    const geminiRes = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-goog-api-key': DEFAULT_GEMINI_API_KEY,
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt }
            ]
          }
        ]
      }),
    });
    const geminiData = await geminiRes.json();
    return geminiData.candidates?.[0]?.content?.parts?.[0]?.text || '';
  } catch (error) {
    console.error('Code explanation error:', error);
    throw new Error('Failed to explain code');
  }
}

export async function debugCode(code: string, language: string, error?: string): Promise<string> {
  try {
    // Only use Gemini REST API
    const prompt = `Debug this ${language} code${error ? ` that has the following error: ${error}` : ''}:

${code}

Provide debugging suggestions and potential fixes.`;
    const geminiRes = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-goog-api-key': DEFAULT_GEMINI_API_KEY,
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt }
            ]
          }
        ]
      }),
    });
    const geminiData = await geminiRes.json();
    return geminiData.candidates?.[0]?.content?.parts?.[0]?.text || '';
  } catch (error) {
    console.error('Code debug error:', error);
    throw new Error('Failed to debug code');
  }
}
