'use client';

import React, { useEffect, useState } from 'react';
import {
  Check,
  Sparkles,
  CreditCard,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Infinity as InfinityIcon,
  Download,
  FileText,
  Clock,
  ExternalLink
} from 'lucide-react';
import { useDashboardLang } from '../layout';
import { supabase } from '@/lib/supabase/client';
import {
  downloadInvoiceAsPdf,
  generateInvoiceNumber,
  type SubscriptionInvoiceRecord
} from '@/lib/business-supabase';

type BillingCurrency = 'EUR';
type PlanTier = 'free' | 'normal' | 'advanced';

const CURRENCY: BillingCurrency = 'EUR';

const PLAN_PRICES: Record<PlanTier, number> = {
  free: 0,
  normal: 7.99,
  advanced: 29.99
};

const DODO_B2C_PRODUCT_IDS: Partial<Record<PlanTier, string>> = {
  normal: 'pdt_0NtYdlVrwGlqevr8dxBcT',
  advanced: 'pdt_0NtYe7s6o8KXJfaNyHrxi'
};

function formatAmount(amount: number): string {
  const formatted = Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
  return `€${formatted}`;
}

export default function CandidateSubscriptionsPage() {
  const { lang } = useDashboardLang();
  const isPt = lang === 'pt';

  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string>('');
  const [currentTier, setCurrentTier] = useState<PlanTier>('free');
  const [pendingTier, setPendingTier] = useState<PlanTier | null>(null);
  const [processingTier, setProcessingTier] = useState<PlanTier | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [invoices, setInvoices] = useState<SubscriptionInvoiceRecord[]>([]);
  const [lastInvoice, setLastInvoice] = useState<SubscriptionInvoiceRecord | null>(null);

  const planNames: Record<PlanTier, string> = {
    free: isPt ? 'Grátis' : 'Free',
    normal: 'Normal',
    advanced: isPt ? 'Avançado' : 'Advanced'
  };

  useEffect(() => {
    let active = true;
    async function loadSub() {
      try {
        const { data: authData } = await supabase.auth.getUser();
        const user = authData?.user;
        const uid = user?.id;
        if (!uid || !active) return;
        setUserId(uid);
        setUserEmail(user?.email || '');

        if (typeof window !== 'undefined') {
          const params = new URLSearchParams(window.location.search);
          if (params.get('payment') === 'returned') {
            const inv = params.get('invoice');
            setFeedback({
              type: 'success',
              text: isPt
                ? `Regresso do checkout Dodo Payments${inv ? ` (${inv})` : ''}. A subscrição fica ativa automaticamente assim que o webhook confirmar o pagamento.`
                : `Returned from Dodo Payments checkout${inv ? ` (${inv})` : ''}. Your subscription activates automatically once the webhook confirms payment.`
            });
          }
        }

        const { data } = await supabase
          .from('candidate_subscriptions')
          .select('*')
          .eq('user_id', uid)
          .maybeSingle();

        if (active && data) {
          const resolvedTier = (data.plan_tier || data.plan_id) as PlanTier;
          if (data.status === 'active' && (resolvedTier === 'normal' || resolvedTier === 'advanced' || resolvedTier === 'free')) {
            setCurrentTier(resolvedTier);
          } else if (data.status === 'pending' && (resolvedTier === 'normal' || resolvedTier === 'advanced')) {
            setPendingTier(resolvedTier);
          }
        }

        const { data: invData } = await supabase
          .from('subscription_invoices')
          .select('*')
          .eq('user_id', uid)
          .eq('account_type', 'candidate')
          .order('created_at', { ascending: false })
          .limit(10);

        if (active && invData) {
          setInvoices(invData as SubscriptionInvoiceRecord[]);
        }
      } catch {
        // Mantém estado inicial
      }
    }
    loadSub();
    return () => {
      active = false;
    };
  }, [isPt]);

  const handlePlanAction = async (tier: PlanTier) => {
    setFeedback(null);
    setProcessingTier(tier);

    try {
      if (!userId) {
        throw new Error(isPt ? 'Sessão expirada. Inicie sessão novamente.' : 'Session expired. Please sign in again.');
      }

      const amount = PLAN_PRICES[tier];

      if (amount === 0) {
        const { error } = await supabase
          .from('candidate_subscriptions')
          .upsert(
            {
              user_id: userId,
              plan_tier: 'free',
              currency: CURRENCY,
              payment_method: null,
              status: 'active',
              updated_at: new Date().toISOString()
            },
            { onConflict: 'user_id' }
          );
        if (error) throw error;

        setCurrentTier('free');
        setPendingTier(null);
        setFeedback({
          type: 'success',
          text: isPt ? 'Plano Grátis ativado.' : 'Free plan activated.'
        });
        return;
      }

      const productId = DODO_B2C_PRODUCT_IDS[tier];
      if (!productId) {
        throw new Error('Product ID not configured for this plan.');
      }

      const invoiceNumber = generateInvoiceNumber('INV-CND');

      const { error: subError } = await supabase
        .from('candidate_subscriptions')
        .upsert(
          {
            user_id: userId,
            plan_tier: tier,
            currency: CURRENCY,
            payment_method: 'dodo_payments',
            status: 'pending',
            updated_at: new Date().toISOString()
          },
          { onConflict: 'user_id' }
        );
      if (subError) throw subError;

      const { data: inserted, error: invError } = await supabase
        .from('subscription_invoices')
        .insert({
          user_id: userId,
          account_type: 'candidate',
          invoice_number: invoiceNumber,
          plan_code: tier,
          plan_name: planNames[tier],
          amount,
          currency: CURRENCY,
          payment_method: 'dodo_payments',
          payment_status: 'pending_verification',
          holder_or_reference: userEmail || userId,
          payment_detail_masked: `Dodo Checkout (${productId})`,
          proof_file_name: null,
          gateway_reference: null
        })
        .select()
        .single();

      if (invError) throw invError;

      const rec = inserted as SubscriptionInvoiceRecord;
      setLastInvoice(rec);
      setInvoices((prev) => [rec, ...prev]);
      setPendingTier(tier);

      const checkoutRes = await fetch('/api/checkout/dodo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accountType: 'candidate',
          planId: tier,
          userId,
          invoiceNumber,
          customerEmail: userEmail
        })
      });

      const checkoutData = await checkoutRes.json();
      if (!checkoutRes.ok || !checkoutData?.checkoutUrl) {
        throw new Error(
          checkoutData?.error ||
            (isPt ? 'Não foi possível iniciar o checkout no Dodo Payments.' : 'Could not start Dodo Payments checkout.')
        );
      }

      window.location.href = checkoutData.checkoutUrl;
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err?.message || (isPt ? 'Não foi possível iniciar o pagamento.' : 'Could not start payment.')
      });
    } finally {
      setProcessingTier(null);
    }
  };

  return (
    <div dir={lang === 'ar' ? 'rtl' : 'ltr'} className="space-y-8 animate-fadeIn">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-purple-950/40 via-indigo-950/20 to-transparent p-6 rounded-2xl border border-purple-500/20">
        <div>
          <div className="flex flex-wrap items-center gap-2.5 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-purple-950/80 border border-purple-500/30 text-purple-300 text-[10px] font-bold tracking-wider">
              {isPt ? 'PLANO ATIVO' : 'ACTIVE PLAN'}: {planNames[currentTier]}
            </span>
            {pendingTier && (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-950/80 border border-amber-500/40 text-amber-300 text-[10px] font-bold">
                {isPt ? 'AGUARDA PAGAMENTO' : 'PENDING PAYMENT'}: {planNames[pendingTier]}
              </span>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            {isPt ? 'Planos de Subscrição & Pagamentos' : 'Subscription Plans & Billing'}
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            {isPt
              ? 'Pagamentos seguros via Dodo Payments em EUR (€). Ativação automática após confirmação do pagamento.'
              : 'Secure payments via Dodo Payments in EUR (€). Automatic activation after payment confirmation.'}
          </p>
        </div>

        <div className="inline-flex items-center rounded-xl bg-[#0c0716] border border-purple-500/30 px-3.5 py-2 text-xs font-bold text-purple-200">
          EUR (€)
        </div>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 text-xs font-medium ${
            feedback.type === 'success'
              ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-300'
              : 'bg-red-950/40 border-red-500/30 text-red-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          {lastInvoice && (
            <button
              type="button"
              onClick={() => downloadInvoiceAsPdf(lastInvoice)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isPt ? 'Baixar Fatura PDF' : 'Download PDF Invoice'}</span>
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {(['free', 'normal', 'advanced'] as PlanTier[]).map((tier) => {
          const isCurrent = currentTier === tier;
          const isPending = pendingTier === tier;
          const isAdvanced = tier === 'advanced';
          const isBusy = processingTier === tier;
          const hasAiIncluded = tier === 'normal' || tier === 'advanced';
          const isUnlimited = tier === 'normal' || tier === 'advanced';

          return (
            <div
              key={tier}
              className={`p-6 rounded-2xl bg-[#0c0716] border transition flex flex-col justify-between ${
                isAdvanced
                  ? 'border-purple-500/50'
                  : isCurrent
                  ? 'border-emerald-500/40'
                  : 'border-purple-900/40'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <h2 className="text-xl font-bold text-white">{planNames[tier]}</h2>
                  {isUnlimited ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-purple-950/80 border border-purple-500/30 text-purple-300 text-[10px] font-bold">
                      <InfinityIcon className="w-3 h-3" />
                      <span>{isPt ? 'Entrevistas ilimitadas' : 'Unlimited interviews'}</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-950/70 border border-blue-500/30 text-blue-300 text-[10px] font-bold">
                      <span>{isPt ? '3 entrevistas incluídas' : '3 interviews included'}</span>
                    </span>
                  )}
                </div>

                <div className="mt-5 mb-6 flex items-baseline gap-1.5">
                  <span className="text-3xl font-extrabold text-white">
                    {formatAmount(PLAN_PRICES[tier])}
                  </span>
                  <span className="text-xs text-gray-400">{isPt ? '/ mês' : '/ month'}</span>
                </div>

                <ul className="space-y-2.5 mb-6 text-xs text-gray-300">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>
                      {isUnlimited
                        ? isPt
                          ? 'Entrevistas ilimitadas'
                          : 'Unlimited interviews'
                        : isPt
                        ? '3 entrevistas incluídas'
                        : '3 interviews included'}
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{isPt ? 'Perfil profissional e CV' : 'Professional profile & CV'}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{isPt ? 'Acesso às vagas e acompanhamento' : 'Job access & application tracking'}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Sparkles className={`w-4 h-4 shrink-0 ${hasAiIncluded ? 'text-purple-400' : 'text-gray-500'}`} />
                    <span>
                      {hasAiIncluded
                        ? tier === 'advanced'
                          ? isPt
                            ? 'Acesso completo à IA e análise avançada de Skill Gaps'
                            : 'Full AI access & advanced Skill Gap analysis'
                          : isPt
                          ? 'Inteligência Artificial disponível (Assistente IA & Skill Gap)'
                          : 'AI available (AI Assistant & Skill Gap)'
                        : isPt
                        ? 'IA bloqueada no plano Grátis (disponível a partir do Normal)'
                        : 'AI locked on Free plan (available from Normal)'}
                    </span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                disabled={isCurrent || processingTier !== null}
                onClick={() => handlePlanAction(tier)}
                className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 ${
                  isCurrent
                    ? 'bg-emerald-950/40 border border-emerald-500/30 text-emerald-400 cursor-default'
                    : isPending
                    ? 'bg-amber-950/50 border border-amber-500/40 text-amber-300'
                    : 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white hover:opacity-95'
                }`}
              >
                {isAdvanced && !isCurrent && <Sparkles className="w-4 h-4" />}
                <span>
                  {isBusy
                    ? isPt
                      ? 'A abrir checkout...'
                      : 'Opening checkout...'
                    : isCurrent
                    ? isPt
                      ? 'Plano Atual'
                      : 'Current Plan'
                    : isPending
                    ? isPt
                      ? 'Continuar Pagamento'
                      : 'Continue Payment'
                    : tier === 'free'
                    ? isPt
                      ? 'Ativar Plano Grátis'
                      : 'Activate Free Plan'
                    : isPt
                    ? 'Subscrever Agora'
                    : 'Subscribe Now'}
                </span>
                {tier !== 'free' && !isCurrent && !isBusy && <ExternalLink className="w-3.5 h-3.5" />}
              </button>
            </div>
          );
        })}
      </div>

      <div className="rounded-xl bg-amber-950/30 border border-amber-500/30 p-3.5 text-xs text-amber-200 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 shrink-0 text-amber-400" />
          <span>
            {isPt
              ? 'O acesso Premium é ativado automaticamente assim que o Dodo Payments confirmar o pagamento.'
              : 'Premium access is activated automatically as soon as Dodo Payments confirms your payment.'}
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-emerald-300">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <CreditCard className="w-4 h-4 text-purple-300" />
          <span>Dodo Payments Checkout</span>
        </div>
      </div>

      {/* Histórico de Faturas PDF */}
      <div className="p-6 rounded-2xl bg-[#0c0716] border border-purple-900/40 space-y-3">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-purple-400" />
          <h2 className="text-base font-bold text-white">
            {isPt ? 'Faturas e Comprovativos (PDF)' : 'Invoices & Receipts (PDF)'}
          </h2>
        </div>
        {invoices.length === 0 ? (
          <p className="text-xs text-gray-400">
            {isPt ? 'Sem faturas registadas ainda.' : 'No invoices recorded yet.'}
          </p>
        ) : (
          <div className="space-y-2">
            {invoices.map((inv) => (
              <div
                key={inv.id}
                className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-white/5 border border-purple-500/15 text-xs"
              >
                <div>
                  <p className="font-bold text-white">
                    {inv.invoice_number} • {inv.plan_name} ({formatAmount(Number(inv.amount))})
                  </p>
                  <p className="text-[11px] text-gray-400">
                    {inv.payment_method} • {inv.payment_status} • {inv.payment_detail_masked || '-'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => downloadInvoiceAsPdf(inv)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600/25 border border-purple-500/40 text-purple-200 font-semibold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isPt ? 'Baixar PDF' : 'Download PDF'}</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}