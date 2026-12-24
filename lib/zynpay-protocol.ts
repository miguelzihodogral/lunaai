import { z } from 'zod';
export const chargeSchema=z.object({charge:z.object({id:z.string().min(1),status:z.string(),amountCents:z.number().int(),externalReference:z.string().optional(),customer:z.object({externalId:z.string().optional()}).optional(),pixBrCode:z.string().optional(),pixQrCodeImage:z.string().optional(),expiresAt:z.string().nullable().optional(),paidAt:z.string().nullable().optional()})});
export function paidChargeMatches(charge:z.infer<typeof chargeSchema>['charge'],purchase:{id:string;user_id:string;provider_id:string|null;price_cents:number;currency:string}) {
 return charge.status==='paid' && charge.id===purchase.provider_id && charge.amountCents===purchase.price_cents && purchase.currency==='BRL' && charge.externalReference===purchase.id && charge.customer?.externalId===purchase.user_id;
}
export async function verifyZynpaySignature(raw:string,signature:string,secret:string){
 if(!/^[a-f0-9]{64}$/i.test(signature))return false;
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['verify']);
 const bytes=Uint8Array.from(signature.match(/.{2}/g)??[],v=>parseInt(v,16));
 return crypto.subtle.verify('HMAC',key,bytes,new TextEncoder().encode(raw));
}
