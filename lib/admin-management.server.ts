import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database, Json } from '@/integrations/supabase/types';
export async function assertAdmin(client:SupabaseClient<Database>,userId:string){const {data,error}=await client.from('user_roles').select('role').eq('user_id',userId).eq('role','admin').maybeSingle();if(error||!data)throw new Error('Ação restrita à administração.');}
export async function writeAudit(actor:string,target:string,action:string,result:string,details:Json={}){const {supabaseAdmin}=await import('@/integrations/supabase/client.server');const {error}=await supabaseAdmin.from('admin_audit_logs').insert({actor_id:actor,target_id:target,action,result,details});if(error)throw new Error('Não foi possível registrar a ação administrativa.');}
