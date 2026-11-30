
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

    const fullPrompt = (
      'Ultra realistic professional photography, cinematic lighting, realistic textures, sharp details, ' + prompt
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
          steps: 8
        })
      }
    );

    const data = await r.json();

    if (!r.ok)
      return reply(502, {
        error: `Cloudflare (${r.status}): ${
          data.errors?.[0]?.message || 'Üretim hatası'
        }`
      });

    if (!data.result?.image)
      return reply(502, { error: 'Görsel oluşturulamadı.' });

    return reply(200, { image: data.result.image });

  } catch {
    return reply(500, { error: 'Bağlantı veya üretim hatası.' });
  }
};
