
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
    return reply(405, { error: 'POST gerekli' });

  const { CF_ACCOUNT_ID, CF_API_TOKEN } = process.env;

  if (!CF_ACCOUNT_ID || !CF_API_TOKEN)
    return reply(503, { error: 'API ayarlari eksik' });

  try {
    const { prompt } = JSON.parse(event.body || '{}');

    if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 3000)
      return reply(400, { error: 'Gecerli prompt yaz.' });

    const r = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT_ID}/ai/run/@cf/bytedance/stable-diffusion-xl-lightning`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${CF_API_TOKEN}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          prompt: prompt + ', ultra photorealistic, professional photography, realistic skin texture, cinematic lighting, natural colors, sharp details',
          negative_prompt: 'cartoon, anime, illustration, blurry, low quality, distorted face, bad anatomy, text, watermark',
          width: 1024,
          height: 576,
          num_steps: 4,
          guidance: 1
        }),
        signal: AbortSignal.timeout(25000)
      }
    );

    if (!r.ok) {
      const error = await r.text();
      return reply(502, {
        error: `Cloudflare ${r.status}: ${error.slice(0, 400)}`
      });
    }

    const type = r.headers.get('content-type') || '';

    if (!type.startsWith('image/'))
      return reply(502, {
        error: 'Cloudflare gorsel dondurmedi.'
      });

    const buffer = Buffer.from(await r.arrayBuffer());

    return reply(200, {
      image: buffer.toString('base64')
    });

  } catch (e) {
    return reply(502, {
      error: e.name === 'TimeoutError'
        ? 'Uretim zaman asimina ugradi.'
        : 'Baglanti hatasi: ' + e.message
    });
  }
};
