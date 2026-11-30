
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
    return reply(405, { error: 'Yalnızca POST.' });

  const { CF_ACCOUNT_ID, CF_API_TOKEN } = process.env;

  if (!CF_ACCOUNT_ID || !CF_API_TOKEN)
    return reply(503, { error: 'API ayarları eksik.' });

  try {
    const { prompt } = JSON.parse(event.body || '{}');

    if (typeof prompt !== 'string' || !prompt.trim())
      return reply(400, { error: 'Prompt yazmalısın.' });

    const form = new FormData();

    form.append('prompt',
      `${prompt}. Ultra photorealistic professional photograph, cinematic composition, natural lighting, realistic textures, lifelike details, sharp focus, wide landscape composition, no text, no watermark.`
    );

    form.append('width', '1920');
    form.append('height', '1080');

    const r = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT_ID}/ai/run/@cf/black-forest-labs/flux-2-klein-4b`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${CF_API_TOKEN}`
        },
        body: form
      }
    );

    const data = await r.json();

    if (!r.ok)
      return reply(r.status, {
        error: `Cloudflare (${r.status}): ${
          data.errors?.[0]?.message || 'Üretim hatası'
        }`
      });

    if (!data.result?.image)
      return reply(502, {
        error: 'Görsel oluşturulamadı.'
      });

    return reply(200, {
      image: data.result.image
    });

  } catch (error) {
    return reply(500, {
      error: error.message
    });
  }
};
