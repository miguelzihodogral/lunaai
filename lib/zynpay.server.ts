import { chargeSchema, paidChargeMatches } from './zynpay-protocol';
import { supabaseAdmin } from '@/integrations/supabase/client.server';

export function zynpayReady(){return !!process.env['ZYNPAY_API_KEY']&&!!process.env['ZYNPAY_WEBHOOK_SECRET'];}
export async function zynpayRequest(path:string,init:RequestInit={}) {
 const key=process.env['ZYNPAY_API_KEY'];if(!key)throw new Error('O Pix ainda não está configurado.');
 const response=await fetch(`https://api.zynpay.com.br${path}`,{...init,headers:{...init.headers,Authorization:`Bearer ${key}`,'Content-Type':'application/json'}});
 if(!response.ok)throw new Error('Não foi possível consultar a Zynpay. Tente novamente mais tarde.');
 return chargeSchema.parse(await response.json()).charge;
}
export async function reconcilePurchase(id:string,eventId?:string){
 const {data:purchase,error}=await supabaseAdmin.from('payments').select('*').eq('id',id).single();
 if(error||!purchase)throw new Error('Compra indisponível.');
 if(purchase.delivered_at)return purchase;
 if(!purchase.provider_id)throw new Error('A cobrança ainda não foi criada.');
 const charge=await zynpayRequest(`/v1/public/pix/charges/${encodeURIComponent(purchase.provider_id)}`);
 if(charge.status==='paid'){
  if(!paidChargeMatches(charge,purchase))throw new Error('Confirmação de pagamento incompatível.');
  const {error:deliveryError}=await supabaseAdmin.rpc('luai_fulfill_payment',{_payment_id:purchase.id,_provider_id:charge.id,_amount:charge.amountCents,_reference:charge.externalReference!,_customer_id:charge.customer!.externalId!,...(eventId?{_event_id:eventId}:{})});
  if(deliveryError){await supabaseAdmin.from('payments').update({status:'confirmed',fulfillment_status:'failed',failure_reason:'Falha na entrega; reconciliação necessária.'}).eq('id',id).is('delivered_at',null);throw new Error('Pagamento confirmado, entrega ainda em processamento.');}
 } else if(['expired','cancelled','failed','refunded'].includes(charge.status)){
  const {error:updateError}=await supabaseAdmin.from('payments').update({status:charge.status==='expired'?'expired':'failed'}).eq('id',id).is('delivered_at',null);if(updateError)throw new Error('Não foi possível atualizar a cobrança.');
 }
 const {data:updated,error:readError}=await supabaseAdmin.from('payments').select('*').eq('id',id).single();if(readError)throw new Error('Não foi possível consultar a compra.');return updated;
}
