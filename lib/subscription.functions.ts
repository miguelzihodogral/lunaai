import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';

export const mySubscription = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const [access, subscription, keys, payments] = await Promise.all([
    context.supabase.rpc('luai_access'),
    context.supabase.from('subscriptions').select('id,expires_at,lifetime,revoked_at,source,plans(name)').eq('user_id', context.userId).maybeSingle(),
    context.supabase.from('access_keys').select('id,code,key_type,redeemed_at,access_expires_at,revoked_at').eq('redeemed_by', context.userId).order('redeemed_at', { ascending: false }),
    context.supabase.from('payments').select('id,price_cents,status,fulfillment_status,created_at,plan_snapshot').eq('user_id', context.userId).order('created_at', { ascending: false }).limit(50),
  ]);
  if (access.error || subscription.error || keys.error || payments.error) throw new Error('Não foi possível consultar sua assinatura.');
  return { access: access.data, subscription: subscription.data, keys: keys.data ?? [], payments: payments.data ?? [], email: context.claims['email'] as string | undefined };
});
export const redeemMyKey = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => z.object({ code: z.string().trim().min(4).max(100) }).parse(raw))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { data: result, error } = await supabaseAdmin.rpc('redeem_access_key', { _code: data.code, _user_id: context.userId, _ip: null });
    if (error) throw new Error('Não foi possível resgatar a chave.');
    const parsed = z.object({ ok: z.boolean(), error: z.string().optional() }).parse(result);
    if (!parsed.ok) throw new Error(parsed.error ?? 'Chave inválida ou indisponível.');
    return { ok: true };
  });
