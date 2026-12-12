import {getStore} from '@netlify/blobs';
export default async (request) => {
 const {id,prompt}=await request.json();
 if(!/^[a-f0-9-]{36}$/.test(id)||typeof prompt!=='string'||!prompt.trim()||prompt.length>3000)return new Response(null,{status:400});
 const store=getStore({name:'image-jobs',consistency:'strong'});
 try {
 const form=new FormData();
 form.append('prompt',prompt.trim()+'. Authentic documentary photography, natural light, realistic textures, true-to-life colors, no text, no watermark.');
 form.append('width','1024');form.append('height','576');
 let r=await fetch('https://api.cloudflare.com/client/v4/accounts/'+process.env.CF_ACCOUNT_ID+'/ai/run/@cf/black-forest-labs/flux-2-klein-4b',{method:'POST',headers:{Authorization:'Bearer '+process.env.CF_API_TOKEN},body:form,signal:AbortSignal.timeout(120000)});
 if(r.status===429 && process.env.CLOUDFLARE_BACKUP_ACCOUNT_ID && process.env.CLOUDFLARE_BACKUP_API_TOKEN){
 await r.body?.cancel();
 r=await fetch('https://api.cloudflare.com/client/v4/accounts/'+process.env.CLOUDFLARE_BACKUP_ACCOUNT_ID+'/ai/run/@cf/black-forest-labs/flux-2-klein-4b',{method:'POST',headers:{Authorization:'Bearer '+process.env.CLOUDFLARE_BACKUP_API_TOKEN},body:form,signal:AbortSignal.timeout(120000)});
 }
 const raw=await r.text();let d;try{d=JSON.parse(raw)}catch{throw Error('Cloudflare HTTP '+r.status+' JSON disi yanit');}
 if(!r.ok||!d.result?.image)throw Error('Cloudflare HTTP '+r.status+': '+(d.errors?.[0]?.message||'Gorsel yok'));
 await store.setJSON(id,{image:d.result.image});
 }catch(e){await store.setJSON(id,{error:e.message});}
 return new Response(null,{status:200});
};