import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { paymentAvailability } from '@/lib/payments.functions';
import { publishedPlans } from '@/lib/plans.functions';
import { Button } from '@/components/ui/button';
import { ArrowUpRight, Check, LockKeyhole } from 'lucide-react';
import { Reveal } from '@/components/Reveal';

export function PlansSection() {
  const availabilityFn=useServerFn(paymentAvailability);
  const availability=useQuery({queryKey:["payment-availability"],queryFn:()=>availabilityFn()});
  const getPlans = useServerFn(publishedPlans);
  const { data, error, isPending } = useQuery({ queryKey: ['published-plans'], queryFn: () => getPlans(), staleTime: 30_000 });
  return <section aria-labelledby="planos-title" className="mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-20">
    <Reveal><div className="max-w-2xl mb-8"><p className="text-primary text-sm font-medium mb-3">SEU PRÓXIMO PASSO</p>
      <h2 id="planos-title" className="text-3xl sm:text-4xl font-bold tracking-tight">Escolha seu tempo de criação.</h2>
      <p className="text-muted-foreground mt-4">Uma conta, sua marca e acesso à LuAI. A geração exige uma assinatura ativa.</p></div></Reveal>
    {isPending && <p role="status">Carregando planos…</p>}
    {error && <p role="alert">Não foi possível carregar os planos. Atualize a página.</p>}
    <div className="grid gap-4 md:grid-cols-3">{data?.map(plan => <Reveal key={plan.id}>
      <article className={`h-full rounded-3xl border p-6 sm:p-8 flex flex-col bg-card/70 ${plan.featured ? 'border-primary shadow-glow' : 'border-border'}`}>
        {plan.featured && <p className="text-primary text-xs mb-3">Em destaque</p>}
        <h3 className="text-lg font-semibold">{plan.name}</h3>
        <p className="text-4xl font-bold mt-6">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: plan.currency, maximumFractionDigits: 0 }).format(plan.price_cents / 100)}</p>
        <p className="text-muted-foreground text-sm mt-2">por {plan.period_count > 1 ? `${plan.period_count} ` : ''}{{week: 'semana', month: 'mês', year: 'ano'}[plan.period_unit]}</p>
        {plan.benefits.length > 0 && <ul className="space-y-3 mt-6">{plan.benefits.map(benefit => <li key={benefit} className="text-sm flex gap-2"><Check className="size-4 text-primary shrink-0" />{benefit}</li>)}</ul>}
        {plan.generation_limit !== null && <p className="text-sm mt-4">Limite cadastrado: {plan.generation_limit} gerações por período.</p>}
        <Button asChild className="mt-8 h-12 w-full gap-2"><Link to="/minha-assinatura" search={{ plano: plan.slug }}>Comprar {plan.name}<ArrowUpRight className="size-4" /></Link></Button>
      </article></Reveal>)}</div>
    <p className="mt-5 text-xs text-muted-foreground flex gap-2"><LockKeyhole className="size-4 shrink-0" />Conecte sua conta antes de comprar. {availability.data?.available ? "Pagamento via Pix avulso, sem renovação automática. O acesso é liberado somente após confirmação do pagamento." : "O Pix ainda não está disponível; nenhuma cobrança será gerada."}</p>
  </section>;
}
