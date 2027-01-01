import { z } from 'zod';
export const profileSchema = z.object({ username: z.string().trim().min(1).max(40), gender: z.enum(['male','female','not specified']) });
export const itemSchema = z.object({name:z.string().trim().min(1).max(100),description:z.string().max(2000),price:z.number().nonnegative().nullable(),size:z.string().max(40),bought_on:z.string().nullable(),url:z.string().max(2048).refine(v=>!v || /^https?:\/\//i.test(v),'Use an http or https link'),category:z.string().max(40),image_path:z.string().min(1)});
export const outfitSchema = z.object({name:z.string().trim().min(1).max(100),image_path:z.string().min(1),item_ids:z.array(z.string().uuid()).min(1)});
export function themeFor(gender:string, admin=false){return admin?'green':gender==='male'?'blue':gender==='female'?'pink':'green';}
export function supportedShop(value:string){try{const u=new URL(value);return u.protocol==='https:' && !u.port && !u.username && !u.password && ['zara.com','hm.com','uniqlo.com','mango.com','nike.com','adidas.com','arket.com','cos.com','asos.com','massimodutti.com'].some(d=>u.hostname===d||u.hostname.endsWith('.'+d));}catch{return false;}}
