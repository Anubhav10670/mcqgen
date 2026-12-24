const MODELS = [
  'openrouter/free',
  'google/gemma-3-27b-it:free',
  'meta-llama/llama-3.3-70b-instruct:free',
];

const SYSTEM_PROMPT =
  'You are a strict JSON generator. Return ONLY a valid JSON array of question objects. Do not include markdown code fences, backticks, commentary, or any extra text.';

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: { message: 'Method not allowed' } });
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: { message: 'OPENROUTER_API_KEY is not configured on the server.' } });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const prompt = body?.prompt;
    if (!prompt || typeof prompt !== 'string') {
      return res.status(400).json({ error: { message: 'Missing or invalid prompt.' } });
    }

    let lastStatus = 500;
    let lastBody = JSON.stringify({ error: { message: 'No models available.' } });

    for (const model of MODELS) {
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: prompt },
          ],
          temperature: 0.4,
        }),
      });

      const textBody = await response.text();
      if (response.ok) {
        res.setHeader('Content-Type', 'application/json');
        return res.status(response.status).send(textBody);
      }

      lastStatus = response.status;
      lastBody = textBody;

      if (![404, 429, 502, 503].includes(response.status)) {
        break;
      }
    }

    res.setHeader('Content-Type', 'application/json');
    return res.status(lastStatus).send(lastBody);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    return res.status(500).json({ error: { message } });
  }
}
