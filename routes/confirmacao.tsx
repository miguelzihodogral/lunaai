import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useAuthUser } from '@/hooks/use-auth-user';
import { getMyPurchase } from '@/lib/payments.functions';
import { Button } from '@/components/ui/button';
import { pageMeta } from '@/lib/page-meta';
import { formatBrasiliaPrecise } from '@/lib/brasilia';
import { toast } from 'sonner';
import { z } from 'zod';

export const Route=createFileRoute('/confirmacao')({validateSearch:(s:Record<string,unknown>):{compra?:string}=>typeof s['compra']==='string'?{compra:s['compra']}:{},head:()=>pageMeta('Confirmação do plano','Consulte uma compra validada da sua conta LuAI.'),component:ConfirmationPage});
function ConfirmationPage(){
 const {compra}=Route.useSearch();const user=useAuthUser();const get=useServerFn(getMyPurchase);const valid=z.string().uuid().safeParse(compra).success;
 const query=useQuery({queryKey:['purchase',user?.id,compra],queryFn:()=>get({data:{id:compra!}}),enabled:!!user&&valid,retry:false,refetchInterval:q=>q.state.data?.delivered_at?false:10_000});
 const purchase=query.data;const ready=purchase?.status==='confirmed'&&purchase.fulfillment_status==='delivered'&&!!purchase.delivered_at;
 const planName=purchase?z.object({name:z.string()}).safeParse(purchase.plan_snapshot):null;
 return <main className="min-h-dvh grid place-items-center p-4"><section className="max-w-xl w-full rounded-3xl border bg-card p-6 sm:p-10 space-y-5"><Link to="/" className="font-bold text-primary">LuAI</Link>
 {user===undefined?<p role="status">Conferindo sua conta…</p>:!user?<><h1 className="text-2xl font-bold">Entre para consultar sua compra</h1><Button asChild><Link to="/auth" search={{next:`/confirmacao${compra?`?compra=${encodeURIComponent(compra)}`:''}`}}>Entrar</Link></Button></>:!valid?<><h1 className="text-2xl font-bold">Nenhuma compra válida informada</h1><Button asChild><Link to="/minha-assinatura">Minha assinatura</Link></Button></>:query.error?<><h1 className="text-2xl font-bold">Compra indisponível</h1><p>Não foi possível encontrar uma compra da sua conta com essa identificação.</p><Button asChild><Link to="/minha-assinatura">Minha assinatura</Link></Button></>:!purchase?<p role="status">Consultando sua compra…</p>:<>
 <h1 className="text-2xl font-bold">{ready?'Seu plano está confirmado':purchase.status==='confirmed'?'Pagamento confirmado; acesso em processamento':purchase.status==='expired'?'Pix vencido':purchase.status==='failed'?'O pagamento não foi concluído':'Aguardando confirmação'}</h1>
 {planName?.success&&<p className="text-lg font-semibold">Plano {planName.data.name}</p>}
 {ready?<>{purchase.subscription?.expires_at&&<p>Validade: {formatBrasiliaPrecise(purchase.subscription.expires_at)} (Brasília)</p>}<p>A chave já foi vinculada à sua conta. Você não precisa digitá-la.</p><Button asChild><Link to="/">Usar a LuAI</Link></Button></>:<><p>O acesso só é liberado após confirmação da Zynpay e entrega pelo servidor. Você pode fechar o site e consultar depois em Minha assinatura.</p>{purchase.status==='pending'&&purchase.pix_code&&<><LabelCode code={purchase.pix_code} />{purchase.qr_image&&/^data:image\/(png|jpeg|webp);base64,/.test(purchase.qr_image)&&<img src={purchase.qr_image} alt="QR code Pix da sua compra" width={256} height={256} className="bg-white rounded-xl mx-auto" />}</>}{purchase.reconciliationError&&<p role="status" className="text-sm text-muted-foreground">A consulta ao provedor não foi concluída; vamos tentar novamente.</p>}</>}
 <Button asChild variant="outline"><Link to="/minha-assinatura">Minha assinatura</Link></Button>
 </>}
 </section></main>;
}
function LabelCode({code}:{code:string}){return <div className="space-y-2"><p className="text-sm font-medium">Pix copia e cola</p><code className="block text-xs break-all rounded-xl bg-muted p-3">{code}</code><Button onClick={()=>{void navigator.clipboard.writeText(code).then(()=>toast.success('Código Pix copiado.')).catch(()=>toast.error('Não foi possível copiar.'));}}>Copiar código Pix</Button></div>;}
