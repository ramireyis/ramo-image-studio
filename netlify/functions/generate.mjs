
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
    return reply(503, { error: 'Netlify ortam değişkenleri eksik.' });

  try {
    const { prompt, ratio } = JSON.parse(event.body || '{}');

    if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 3000)
      return reply(400, { error: 'Geçerli bir prompt yaz.' });

    const sizes = {
      '16:9': [1024, 576],
      '1:1': [1024, 1024],
      '9:16': [576, 1024]
    };

    const [width, height] = sizes[ratio] || sizes['16:9'];

    const r = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT_ID}/ai/run/@cf/black-forest-labs/flux-1-schnell`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${CF_API_TOKEN}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          prompt: `Photorealistic professional photography, natural lighting, realistic textures. ${prompt}`,
          width,
          height,
          steps: 4
        })
      }
    );

    if (!r.ok)
      return reply(r.status === 429 ? 429 : 502, {
        error: `Cloudflare üretim hatası (${r.status}).`
      });

    const data = await r.json();

    if (!data.result?.image)
      return reply(502, { error: 'Model görsel döndürmedi.' });

    return reply(200, { image: data.result.image });

  } catch {
    return reply(500, { error: 'Üretim tamamlanamadı.' });
  }
};
