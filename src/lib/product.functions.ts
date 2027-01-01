import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { supportedShop } from './wardrobe';
export const retrieveProduct = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({url:z.string().url().max(2048)})).handler(async({data})=>{
 if(!supportedShop(data.url)) return {name:'',description:'',price:null as number|null,status:'unsupported' as const};
 const {extractProduct}=await import('./product.server'); return extractProduct(data.url);
});
