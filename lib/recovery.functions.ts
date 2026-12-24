import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

export const requestKeyRecovery = createServerFn({ method: 'POST' })
  .inputValidator((raw: unknown) => z.object({ email: z.string().email().max(200), code: z.string().trim().min(4).max(100) }).parse(raw))
  .handler(async ({ data }) => {
    const response = { message: 'Se os dados corresponderem a uma conta, você receberá um link de uso único no e-mail cadastrado. Se não chegar, procure o suporte.' };
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data.email.toLowerCase()))),b=>b.toString(16).padStart(2,'0')).join('');
    const { data: allowed, error: limitError } = await supabaseAdmin.rpc('luai_recovery_allowed',{_hash:hash});
    if(limitError || !allowed) return response;
    const { data: key } = await supabaseAdmin.from('access_keys').select('redeemed_by').eq('code', data.code).not('redeemed_by', 'is', null).maybeSingle();
    if (!key?.redeemed_by) return response;
    const { data: owner } = await supabaseAdmin.auth.admin.getUserById(key.redeemed_by);
    if (owner.user?.email?.toLowerCase() !== data.email.toLowerCase()) return response;
    const site = process.env['SITE_URL'];
    if (!site || !site.startsWith('https://')) return response;
    await supabaseAdmin.auth.resetPasswordForEmail(data.email, { redirectTo: `${site}/recuperar-senha` });
    return response;
  });
