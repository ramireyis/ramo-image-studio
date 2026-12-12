export const handler = async (event) => {
  const reply = (statusCode, data) => ({statusCode, headers: {'Content-Type':'application/json','Cache-Control':'no-store'}, body: JSON.stringify(data)});
  if(event.httpMethod !== 'POST') return reply(405,{error:'POST gerekli.'});
  const {CF_ACCOUNT_ID,CF_API_TOKEN}=process.env;
  if(!CF_ACCOUNT_ID||!CF_API_TOKEN) return reply(503,{error:'API ayarlari eksik.'});
  try {
    const {prompt}=JSON.parse(event.body||'{}');
    if(typeof prompt!=='string'||!prompt.trim()||prompt.length>3000) return reply(400,{error:'1–3000 karakter prompt yaz.'});
    const form=new FormData();
    form.append('prompt',prompt.trim()+'. Authentic documentary photograph, natural light, true-to-life colors, realistic skin and material textures, subtle imperfections, wide horizontal composition.');
    form.append('width','1024');
    form.append('height','576');
    let r=await fetch(`https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT_ID}/ai/run/@cf/black-forest-labs/flux-2-klein-9b`,{method:'POST',headers:{Authorization:`Bearer ${CF_API_TOKEN}`},body:form,signal:AbortSignal.timeout(25000)});
    if(r.status===429 && process.env.CLOUDFLARE_BACKUP_ACCOUNT_ID && process.env.CLOUDFLARE_BACKUP_API_TOKEN) {
      await r.body?.cancel();
      r=await fetch(`https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_BACKUP_ACCOUNT_ID}/ai/run/@cf/black-forest-labs/flux-2-klein-9b`,{method:'POST',headers:{Authorization:`Bearer ${process.env.CLOUDFLARE_BACKUP_API_TOKEN}`},body:form,signal:AbortSignal.timeout(25000)});
    }
    const raw=await r.text();
    let data;
    try {data=JSON.parse(raw)} catch {return reply(502,{error:'Cloudflare JSON disi yanit: HTTP '+r.status});}
    if(!r.ok) return reply(r.status===429?429:502,{error:'Cloudflare '+r.status+': '+(data.errors?.[0]?.message||'Uretim hatasi')});
    if(typeof data.result?.image!=='string') return reply(502,{error:'Model gorsel dondurmedi.'});
    return reply(200,{image:data.result.image});
  } catch(e) {return reply(502,{error:e.name==='TimeoutError'?'Cloudflare 25 saniyede yanit vermedi.':e.message});}
};
