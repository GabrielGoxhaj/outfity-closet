import { supportedShop } from './wardrobe';
const clean=(v:string)=>v.replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').replace(/&quot;/g,'"').slice(0,2000);
export async function extractProduct(url:string){
 const fallback={name:'',description:'',price:null as number|null,message:'This shop could not share product details. Please enter them manually.'};
 try{
  let response:Response|undefined;
  for(let i=0;i<4;i++) {if(!supportedShop(url))return fallback; response=await fetch(url,{redirect:'manual',signal:AbortSignal.timeout(8000),headers:{Accept:'text/html'}}); if(response.status>=300&&response.status<400){const next=response.headers.get('location');if(!next)return fallback;url=new URL(next,url).href;continue;}break;}
  if(!response?.ok || !response.body)return fallback;
  const reader=response.body.getReader(); let html='';let size=0;const decoder=new TextDecoder();
  while(true){const chunk=await reader.read();if(chunk.done)break;size+=chunk.value.length;if(size>1_000_000){await reader.cancel();break;}html+=decoder.decode(chunk.value,{stream:true});}
  const meta=(key:string)=>{for(const m of html.matchAll(/<meta\b[^>]*>/gi)){const tag=m[0];if(new RegExp(`(?:property|name)=["']${key}["']`,'i').test(tag))return clean(tag.match(/content=["']([^"']*)["']/i)?.[1]??'');}return '';};
  let name=meta('og:title')||clean(html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]??'');let description=meta('og:description')||meta('description');let price:number|null=null;
  for(const match of html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){try{const parsed=JSON.parse(match[1]??'');const list=Array.isArray(parsed)?parsed:[parsed,...(parsed['@graph']??[])];for(const p of list){if(p['@type']==='Product'){name=String(p['name']??name);description=String(p['description']??description);const offer=Array.isArray(p['offers'])?p['offers'][0]:p['offers'];const n=Number(offer?.['price']);if(Number.isFinite(n)&&n>=0)price=n;}}}catch{/* malformed shop markup */}}
  return {name:clean(name).slice(0,100),description:clean(description),price,message:name?'Details imported. Review them before saving.':fallback.message};
 }catch{return fallback;}
}
