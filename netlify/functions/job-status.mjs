import {getStore} from '@netlify/blobs';
export default async (request)=>{
 const id=new URL(request.url).searchParams.get('id')||'';
 if(!/^[a-f0-9-]{36}$/.test(id))return Response.json({error:'Gecersiz is'},{status:400});
 const store=getStore({name:'image-jobs',consistency:'strong'});
 const result=await store.get(id,{type:'json'});
 return Response.json(result||{pending:true},{headers:{'Cache-Control':'no-store'}});
};