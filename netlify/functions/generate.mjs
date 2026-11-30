
export const handler = async (event) => {
  const reply = (statusCode, data) => ({
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store'
    },
    body: JSON.stringify(data)
  });

  if (event.httpMethod !== 'POST')
    return reply(405, { error: 'POST gerekli.' });

  const { CF_ACCOUNT_ID, CF_API_TOKEN } = process.env;

  if (!CF_ACCOUNT_ID || !CF_API_TOKEN)
    return reply(503, { error: 'API ayarlari eksik.' });

  try {
    const { prompt } = JSON.parse(event.body || '{}');

    if (typeof prompt !== 'string' || !prompt.trim())
      return reply(400, { error: 'Prompt yazmalisin.' });

    const fullPrompt = (
      prompt + ', photorealistic professional photography, cinematic wide landscape composition, realistic textures, natural lighting, no text, no watermark'
    ).slice(0, 2048);

    const r = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT_ID}/ai/run/@cf/black-forest-labs/flux-1-schnell`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${CF_API_TOKEN}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          prompt: fullPrompt,
          steps: 4
        }),
        signal: AbortSignal.timeout(25000)
      }
    );

    const raw = await r.text();

    if (!r.ok)
      return reply(502, {
        error: `Cloudflare ${r.status}: ${raw.slice(0, 500)}`
      });

    const data = JSON.parse(raw);

    if (!data.result?.image)
      return reply(502, {
        error: 'Model gorsel dondurmedi.'
      });

    return reply(200, {
      image: data.result.image
    });

  } catch (e) {
    return reply(502, {
      error: e.message
    });
  }
};
