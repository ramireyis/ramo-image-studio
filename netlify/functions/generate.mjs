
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
    return reply(503, { error: 'API ayarları eksik' });

  try {
    const { prompt } = JSON.parse(event.body || '{}');

    if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 3000)
      return reply(400, { error: '1–3000 karakter prompt yaz.' });

    const form = new FormData();

    form.append(
      'prompt',
      prompt + ' — photorealistic professional photography, natural textures, cinematic wide composition, no text, no watermark.'
    );

    form.append('width', '1024');
    form.append('height', '576');

    const r = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT_ID}/ai/run/@cf/black-forest-labs/flux-2-klein-4b`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${CF_API_TOKEN}`
        },
        body: form,
        signal: AbortSignal.timeout(25000)
      }
    );

    const raw = await r.text();
    let d;

    try {
      d = JSON.parse(raw);
    } catch {
      return reply(502, {
        error: `Cloudflare JSON yerine ${r.headers.get('content-type') || 'bilinmeyen tür'} döndürdü (HTTP ${r.status}).`
      });
    }

    if (!r.ok)
      return reply(502, {
        error: `Cloudflare HTTP ${r.status}: ${d.errors?.[0]?.message || 'Üretim hatası'}`
      });

    if (typeof d.result?.image !== 'string')
      return reply(502, {
        error: 'Model görsel döndürmedi'
      });

    return reply(200, {
      image: d.result.image
    });

  } catch (e) {
    return reply(502, {
      error: e.name === 'TimeoutError'
        ? 'Cloudflare 25 saniyede yanıt vermedi.'
        : 'Üretim bağlantısı başarısız: ' + e.name
    });
  }
};
