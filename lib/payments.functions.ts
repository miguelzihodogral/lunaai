import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';

export const paymentAvailability=createServerFn({method:'GET'}).handler(async()=>({available:!!process.env['ZYNPAY_API_KEY']&&!!process.env['ZYNPAY_WEBHOOK_SECRET']}));
export const createPix=createServerFn({method:'POST'}).middleware([requireSupabaseAuth])
.inputValidator((raw:unknown)=>z.object({plan_id:z.string().uuid()}).strict().parse(raw))
.handler(async({data,context})=>{
 const {zynpayReady,zynpayRequest}=await import('./zynpay.server');if(!zynpayReady())throw new Error('Pix aguardando configuração. Nenhuma cobrança foi criada.');
 const {data:user,error:authError}=await context.supabase.auth.getUser();if(authError||!user.user)throw new Error('Entre novamente para comprar.');
 const {data:plan,error:planError}=await context.supabase.from('plans').select('*').eq('id',data.plan_id).eq('published',true).single();if(planError||!plan)throw new Error('Plano indisponível.');
 const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
 let {data:purchase,error:existingError}=await supabaseAdmin.from('payments').select('*').eq('user_id',context.userId).eq('plan_id',plan.id).eq('status','pending').order('created_at',{ascending:false}).limit(1).maybeSingle();if(existingError)throw new Error('Não foi possível consultar sua compra.');
 if(!purchase){const {data:created,error}=await supabaseAdmin.from('payments').insert({user_id:context.userId,plan_id:plan.id,price_cents:plan.price_cents,currency:plan.currency,plan_snapshot:{name:plan.name,price_cents:plan.price_cents,currency:plan.currency,period_unit:plan.period_unit,period_count:plan.period_count,benefits:plan.benefits,customer_name:user.user.user_metadata['full_name']??'',customer_email:user.user.email??''}}).select('*').single();if(error){const {data:concurrent}=await supabaseAdmin.from('payments').select('*').eq('user_id',context.userId).eq('plan_id',plan.id).eq('status','pending').single();purchase=concurrent;}else purchase=created;}
 if(!purchase)throw new Error('Não foi possível iniciar a compra.');
 if(purchase.provider_id)return {id:purchase.id};
 const snapshot=z.object({name:z.string(),customer_name:z.string(),customer_email:z.string()}).parse(purchase.plan_snapshot);
 const charge=await zynpayRequest('/v1/public/pix/charges',{method:'POST',headers:{'Idempotency-Key':purchase.id},body:JSON.stringify({amountCents:purchase.price_cents,description:`LuAI · ${snapshot.name}`,externalReference:purchase.id,customer:{name:snapshot.customer_name,email:snapshot.customer_email,externalId:context.userId}})});
 if(charge.amountCents!==purchase.price_cents||charge.externalReference!==purchase.id||charge.customer?.externalId!==context.userId)throw new Error('A cobrança retornada não corresponde à compra.');
 const {error:updateError}=await supabaseAdmin.from('payments').update({provider_id:charge.id,pix_code:charge.pixBrCode??null,qr_image:charge.pixQrCodeImage??null,expires_at:charge.expiresAt??null}).eq('id',purchase.id).eq('user_id',context.userId);if(updateError)throw new Error('Não foi possível registrar a cobrança.');
 return {id:purchase.id};
});
export const getMyPurchase=createServerFn({method:'GET'}).middleware([requireSupabaseAuth])
.inputValidator((raw:unknown)=>z.object({id:z.string().uuid()}).parse(raw))
.handler(async({data,context})=>{
 const {data:owned,error}=await context.supabase.from('payments').select('*').eq('id',data.id).eq('user_id',context.userId).maybeSingle();if(error||!owned)throw new Error('Compra indisponível.');
 let purchase=owned;let reconciliationError=false;
 if(!purchase.delivered_at&&purchase.provider_id){try{const {reconcilePurchase}=await import('./zynpay.server');purchase=await reconcilePurchase(purchase.id);}catch{reconciliationError=true;}}
 const {data:subscription}=await context.supabase.from('subscriptions').select('expires_at,lifetime').eq('user_id',context.userId).maybeSingle();
 return {id:purchase.id,status:purchase.status,fulfillment_status:purchase.fulfillment_status,delivered_at:purchase.delivered_at,price_cents:purchase.price_cents,plan_snapshot:purchase.plan_snapshot,pix_code:purchase.pix_code,qr_image:purchase.qr_image,expires_at:purchase.expires_at,subscription,reconciliationError};
});
export const recheckAdminPurchase=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator((raw:unknown)=>z.object({id:z.string().uuid()}).parse(raw)).handler(async({data,context})=>{const {assertAdmin,writeAudit}=await import('./admin-management.server');await assertAdmin(context.supabase,context.userId);const {reconcilePurchase}=await import('./zynpay.server');await reconcilePurchase(data.id);await writeAudit(context.userId,data.id,'payment.reconcile','success');return {ok:true};});
