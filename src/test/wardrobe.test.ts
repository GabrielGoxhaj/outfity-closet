import {describe,it,expect} from 'vitest';
import {themeFor,itemSchema,outfitSchema,profileSchema,supportedShop} from '@/lib/wardrobe';
describe('Personal wardrobe rules',()=>{
 it('male profiles use pastel blue',()=>expect(themeFor('male')).toBe('blue'));
 it('female profiles use pastel pink',()=>expect(themeFor('female')).toBe('pink'));
 it('unspecified profiles use pastel green',()=>expect(themeFor('not specified')).toBe('green'));
 it('admins use pastel green regardless of gender',()=>expect(themeFor('female',true)).toBe('green'));
 it('first-login requires a username',()=>expect(profileSchema.safeParse({username:' ',gender:'male'}).success).toBe(false));
 it('first-login allows only the specified genders',()=>expect(profileSchema.safeParse({username:'Alex',gender:'other'}).success).toBe(false));
 const item={name:'Shirt',image_path:'owner/photo.jpg',description:'',price:null,size:'',bought_on:null,url:'',category:'Tops'};
 it('clothing requires a name',()=>expect(itemSchema.safeParse({...item,name:''}).success).toBe(false));
 it('clothing requires an image',()=>expect(itemSchema.safeParse({...item,image_path:''}).success).toBe(false));
 it('clothing optional details may be omitted by the form',()=>expect(itemSchema.safeParse(item).success).toBe(true));
 it('outfits require a name',()=>expect(outfitSchema.safeParse({name:'',image_path:'photo',item_ids:['00000000-0000-4000-8000-000000000001']}).success).toBe(false));
 it('outfits require an image',()=>expect(outfitSchema.safeParse({name:'Weekend',image_path:'',item_ids:['00000000-0000-4000-8000-000000000001']}).success).toBe(false));
 it('outfits select at least one locker item',()=>expect(outfitSchema.safeParse({name:'Weekend',image_path:'photo',item_ids:[]}).success).toBe(false));
 it('import accepts supported shops',()=>expect(supportedShop('https://www.zara.com/item')).toBe(true));
 it('import blocks local network and deceptive hosts',()=>{for(const u of ['https://127.0.0.1','https://zara.com.evil.com','http://zara.com','https://zara.com:8000','https://user@zara.com'])expect(supportedShop(u)).toBe(false);});
});
