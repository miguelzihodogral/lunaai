import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';

/** Caller must already have a verified session; the database clock is authoritative. */
export async function assertGenerationAccess(client: SupabaseClient<Database>) {
  const { data, error } = await client.rpc('luai_can_generate');
  if (error || data !== true) throw new Error('É necessário ter uma assinatura ativa para gerar logotipos.');
}
