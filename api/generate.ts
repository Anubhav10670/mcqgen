const MODEL = '@cf/ibm-granite/granite-4.0-h-micro';

const SYSTEM_PROMPT =
  'You are a strict JSON generator. Return ONLY a valid JSON array of question objects. Do not include markdown code fences, backticks, commentary, or any extra text.';

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: { message: 'Method not allowed' } });
  }

  const apiToken = process.env.CLOUDFLARE_API_TOKEN;
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;

  if (!apiToken || !accountId) {
    return res.status(500).json({
      error: {
        message: 'CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID must be configured on the server.',
      },
    });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const prompt = body?.prompt;
    if (!prompt || typeof prompt !== 'string') {
      return res.status(400).json({ error: { message: 'Missing or invalid prompt.' } });
    }

    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${MODEL}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiToken}`,
        },
        body: JSON.stringify({
          model: MODEL,
          max_tokens: 4096,
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: prompt },
          ],
        }),
      },
    );

    const textBody = await response.text();
    res.setHeader('Content-Type', 'application/json');
    return res.status(response.status).send(textBody);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    return res.status(500).json({ error: { message } });
  }
}
