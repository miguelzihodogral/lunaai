import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';

export const publishedPlans = createServerFn({ method: 'GET' }).handler(async () => {
  const client = createClient<Database>(process.env['SUPABASE_URL']!, process.env['SUPABASE_PUBLISHABLE_KEY']!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client.from('plans')
    .select('id,slug,name,price_cents,currency,period_unit,period_count,benefits,generation_limit,featured')
    .eq('published', true).order('price_cents').order('id');
  if (error) throw new Error('Não foi possível carregar os planos.');
  return data ?? [];
});
