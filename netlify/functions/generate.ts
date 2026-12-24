const MODELS = [
  'openrouter/free',
  'google/gemma-3-27b-it:free',
  'meta-llama/llama-3.3-70b-instruct:free',
];

const SYSTEM_PROMPT =
  'You are a strict JSON generator. Return ONLY a valid JSON array of question objects. Do not include markdown code fences, backticks, commentary, or any extra text.';

export default async (req: Request) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: { message: 'Method not allowed' } }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return new Response(
      JSON.stringify({ error: { message: 'OPENROUTER_API_KEY is not configured on the server.' } }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      },
    );
  }

  try {
    const { prompt } = (await req.json()) as { prompt?: string };
    if (!prompt || typeof prompt !== 'string') {
      return new Response(
        JSON.stringify({ error: { message: 'Missing or invalid prompt.' } }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        },
      );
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
        return new Response(textBody, {
          status: response.status,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      lastStatus = response.status;
      lastBody = textBody;

      if (![404, 429, 502, 503].includes(response.status)) {
        break;
      }
    }

    return new Response(lastBody, {
      status: lastStatus,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    return new Response(JSON.stringify({ error: { message } }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
