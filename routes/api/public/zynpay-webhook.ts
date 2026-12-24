import {createFileRoute} from '@tanstack/react-router';
import {z} from 'zod';
import {verifyZynpaySignature} from '@/lib/zynpay-protocol';
const eventSchema=z.object({id:z.string().min(1).max(255),type:z.string(),createdAt:z.string(),data:z.object({chargeId:z.string().min(1).max(255)}).passthrough()});
export const Route=createFileRoute('/api/public/zynpay-webhook')({server:{handlers:{
 POST:async({request})=>{
  const secret=process.env['ZYNPAY_WEBHOOK_SECRET'];if(!secret)return new Response('Serviço não configurado',{status:503});
  const raw=await request.text();if(raw.length>100_000)return new Response('Requisição inválida',{status:413});
  if(!await verifyZynpaySignature(raw,request.headers.get('x-zinpay-signature')??'',secret))return new Response('Não autorizado',{status:401});
  let parsed;try{parsed=eventSchema.safeParse(JSON.parse(raw));}catch{return new Response('Requisição inválida',{status:400});}
  if(!parsed.success||request.headers.get('x-zinpay-event-id')!==parsed.data.id)return new Response('Requisição inválida',{status:400});
  if(parsed.data.type!=='pix.charge.paid')return new Response('ok');
  const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
  const {data:purchase,error}=await supabaseAdmin.from('payments').select('id').eq('provider_id',parsed.data.data.chargeId).maybeSingle();if(error)return new Response('Tente novamente',{status:503});if(!purchase)return new Response('Tente novamente',{status:503});
  try{const {reconcilePurchase}=await import('@/lib/zynpay.server');const result=await reconcilePurchase(purchase.id,parsed.data.id);if(!result.delivered_at)return new Response('Aguardando confirmação',{status:503});return new Response('ok');}catch{return new Response('Tente novamente',{status:503});}
 }
}}});
