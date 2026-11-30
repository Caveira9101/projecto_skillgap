'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Sparkles,
  Users,
  Briefcase,
  UserCheck,
  ShieldCheck,
  Layers,
  CreditCard,
  Landmark,
  Smartphone,
  Wallet,
  FileText,
  Download,
  CheckCircle2,
  AlertCircle,
  X
} from 'lucide-react';
import {
  B2B_PLANS,
  supabase,
  fetchActiveCompanySubscription,
  formatPlanPrice,
  generateInvoiceNumber,
  type B2BPlanConfig,
  type CurrencyCode,
  type LangCode,
  type PaymentMethodId,
  type SubscriptionInvoiceRecord
} from '@/lib/business-supabase';
import { useBusinessDashboardLang } from '../layout';

const LEVEL_TRANSLATIONS: Record<string, Record<LangCode, string>> = {
  '—': { en: '—', pt: '—', es: '—', fr: '—', de: '—', ar: '—' },
  '-': { en: '-', pt: '-', es: '-', fr: '-', de: '-', ar: '-' },
  Unlimited: {
    en: 'Unlimited',
    pt: 'Ilimitado',
    es: 'Ilimitado',
    fr: 'Illimité',
    de: 'Unbegrenzt',
    ar: 'غير محدود'
  },
  Ilimitado: {
    en: 'Unlimited',
    pt: 'Ilimitado',
    es: 'Ilimitado',
    fr: 'Illimité',
    de: 'Unbegrenzt',
    ar: 'غير محدود'
  },
  Básico: { en: 'Basic', pt: 'Básico', es: 'Básico', fr: 'Basique', de: 'Basis', ar: 'أساسي' },
  Básica: { en: 'Basic', pt: 'Básica', es: 'Básica', fr: 'Basique', de: 'Basis', ar: 'أساسي' },
  Básicas: { en: 'Basic', pt: 'Básicas', es: 'Básicas', fr: 'Basiques', de: 'Basis', ar: 'أساسية' },
  Avançado: { en: 'Advanced', pt: 'Avançado', es: 'Avanzado', fr: 'Avancé', de: 'Erweitert', ar: 'متقدم' },
  Avançada: { en: 'Advanced', pt: 'Avançada', es: 'Avanzada', fr: 'Avancée', de: 'Erweitert', ar: 'متقدمة' },
  Avançadas: { en: 'Advanced', pt: 'Avançadas', es: 'Avanzadas', fr: 'Avancées', de: 'Erweitert', ar: 'متقدمة' },
  Aprofundado: { en: 'In-depth', pt: 'Aprofundado', es: 'Profundo', fr: 'Approfondi', de: 'Vertieft', ar: 'معمق' },
  Aprofundada: { en: 'In-depth', pt: 'Aprofundada', es: 'Profundizada', fr: 'Approfondie', de: 'Vertieft', ar: 'معمقة' },
  Personalizado: { en: 'Custom', pt: 'Personalizado', es: 'Personalizado', fr: 'Personnalisé', de: 'Individuell', ar: 'مخصص' },
  Personalizada: { en: 'Custom', pt: 'Personalizada', es: 'Personalizada', fr: 'Personnalisée', de: 'Individuell', ar: 'مخصصة' },
  Enterprise: { en: 'Enterprise', pt: 'Enterprise', es: 'Enterprise', fr: 'Enterprise', de: 'Enterprise', ar: 'مؤسسي' },
  Preditivo: { en: 'Predictive', pt: 'Preditivo', es: 'Predictivo', fr: 'Prédictif', de: 'Prädiktiv', ar: 'تنبؤي' },
  Estratégico: { en: 'Strategic', pt: 'Estratégico', es: 'Estratégico', fr: 'Stratégique', de: 'Strategisch', ar: 'استراتيجي' },
  Strategic: { en: 'Strategic', pt: 'Estratégico', es: 'Estratégico', fr: 'Stratégique', de: 'Strategisch', ar: 'استراتيجي' },
  Executivo: { en: 'Executive', pt: 'Executivo', es: 'Ejecutivo', fr: 'Exécutif', de: 'Executive', ar: 'تنفيذي' },
  Múltiplos: { en: 'Multiple', pt: 'Múltiplos', es: 'Múltiples', fr: 'Multiples', de: 'Mehrere', ar: 'متعددة' },
  Multinacional: { en: 'Multinational', pt: 'Multinacional', es: 'Multinacional', fr: 'Multinationale', de: 'Multinational', ar: 'متعدد الجنسيات' },
  Incluído: { en: 'Included', pt: 'Incluído', es: 'Incluido', fr: 'Inclus', de: 'Enthalten', ar: 'مشمول' },
  Global: { en: 'Global', pt: 'Global', es: 'Global', fr: 'Global', de: 'Global', ar: 'عالمي' },
  'Global avançado': {
    en: 'Advanced Global',
    pt: 'Global avançado',
    es: 'Global avanzado',
    fr: 'Global avancé',
    de: 'Erweitert Global',
    ar: 'عالمي متقدم'
  },
  API: { en: 'API', pt: 'API', es: 'API', fr: 'API', de: 'API', ar: 'API' },
  'API personalizada': {
    en: 'Custom API',
    pt: 'API personalizada',
    es: 'API personalizada',
    fr: 'API personnalisée',
    de: 'Individuelle API',
    ar: 'واجهة API مخصصة'
  },
  Email: { en: 'Email', pt: 'Email', es: 'Email', fr: 'Email', de: 'E-Mail', ar: 'البريد الإلكتروني' },
  Prioritário: { en: 'Priority', pt: 'Prioritário', es: 'Prioritario', fr: 'Prioritaire', de: 'Priorisiert', ar: 'أولوية' },
  Dedicado: { en: 'Dedicated', pt: 'Dedicado', es: 'Dedicado', fr: 'Dédié', de: 'Dediziert', ar: 'مخصص' },
  '24/7': { en: '24/7', pt: '24/7', es: '24/7', fr: '24/7', de: '24/7', ar: '24/7' },
  '99,9%': { en: '99.9%', pt: '99,9%', es: '99,9%', fr: '99,9%', de: '99,9%', ar: '99.9%' }
};

function translateLevel(value: string, lang: LangCode): string {
  const map = LEVEL_TRANSLATIONS[value];
  return map ? map[lang] || value : value;
}

function downloadInvoiceReceipt(invoice: SubscriptionInvoiceRecord) {
  const statusLabel = invoice.payment_status === 'paid' ? 'PAID / CONFIRMED' : 'PENDING BANK VERIFICATION';
  const symbol = invoice.currency === 'USD' ? '$' : '€';
  const content = [
    '====================================================',
    'SKILLGAP - PAYMENT RECEIPT & SUBSCRIPTION INVOICE',
    '====================================================',
    `Invoice Number : ${invoice.invoice_number}`,
    `Issue Date     : ${new Date(invoice.created_at).toLocaleString()}`,
    `Account Type   : Company (B2B)`,
    `Plan           : ${invoice.plan_name} (${invoice.plan_code})`,
    `Amount         : ${symbol}${Number(invoice.amount).toLocaleString('en-US')} ${invoice.currency}`,
    `Payment Method : ${invoice.payment_method}`,
    `Status         : ${statusLabel}`,
    `Holder/Ref     : ${invoice.holder_or_reference || '-'}`,
    `Payment Detail : ${invoice.payment_detail_masked || '-'}`,
    `Proof File     : ${invoice.proof_file_name || '-'}`,
    `Gateway Ref    : ${invoice.gateway_reference || 'PENDING_GATEWAY_INTEGRATION'}`,
    '====================================================',
    'Thank you for subscribing to SkillGap.'
  ].join('\n');

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${invoice.invoice_number}.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function BusinessSubscriptionPage() {
  const { lang, refreshSubscription } = useBusinessDashboardLang();
  const [currency, setCurrency] = useState<CurrencyCode>('EUR');
  const [activePlanId, setActivePlanId] = useState<string>('starter');
  const [pendingPlan, setPendingPlan] = useState<B2BPlanConfig | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>('card');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [invoices, setInvoices] = useState<SubscriptionInvoiceRecord[]>([]);
  const [lastInvoice, setLastInvoice] = useState<SubscriptionInvoiceRecord | null>(null);

  // Campos específicos por método
  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [transferRef, setTransferRef] = useState('');
  const [proofFileName, setProofFileName] = useState('');
  const [walletEmailOrDevice, setWalletEmailOrDevice] = useState('');

  const isPt = lang === 'pt';

  useEffect(() => {
    let active = true;
    async function loadData() {
      const sub = await fetchActiveCompanySubscription();
      if (!active) return;
      setActivePlanId(sub.plan.id);
      setCurrency(sub.currency);

      if (supabase) {
        const { data: authData } = await supabase.auth.getUser();
        const uid = authData?.user?.id;
        if (!uid) return;

        const { data: invRows } = await supabase
          .from('subscription_invoices')
          .select('*')
          .eq('user_id', uid)
          .eq('account_type', 'company')
          .order('created_at', { ascending: false })
          .limit(10);

        if (active && invRows) {
          setInvoices(invRows as SubscriptionInvoiceRecord[]);
        }
      }
    }
    loadData();
    return () => {
      active = false;
    };
  }, []);

  const resetMethodFields = () => {
    setCardHolder('');
    setCardNumber('');
    setCardExpiry('');
    setCardCvv('');
    setTransferRef('');
    setProofFileName('');
    setWalletEmailOrDevice('');
  };

  // Ponto isolado preparado para ligar o gateway de pagamento no final do dia
  const executeGatewayOrRecordPayment = async (plan: B2BPlanConfig, method: PaymentMethodId) => {
    const cleanCardDigits = cardNumber.replace(/\D/g, '');
    const maskedDetail =
      method === 'card'
        ? `Card •••• ${cleanCardDigits.slice(-4) || '0000'} (${cardExpiry || 'MM/YY'})`
        : method === 'bank_transfer'
        ? `Bank Ref: ${transferRef || 'Pending Ref'}`
        : method === 'apple_pay'
        ? `Apple Pay (${walletEmailOrDevice || 'Apple Wallet'})`
        : `Google Pay (${walletEmailOrDevice || 'Google Wallet'})`;

    const holderOrRef =
      method === 'card'
        ? cardHolder.trim() || 'Company Cardholder'
        : method === 'bank_transfer'
        ? transferRef.trim() || 'Bank Transfer Order'
        : walletEmailOrDevice.trim() || 'Wallet Confirmed';

    const paymentStatus: 'paid' | 'pending_verification' =
      method === 'bank_transfer' ? 'pending_verification' : 'paid';

    const subscriptionStatus = method === 'bank_transfer' ? 'pending' : 'active';
    const invoiceNumber = generateInvoiceNumber('INV-B2B');

    let userId: string | null = null;
    if (supabase) {
      const { data: authData } = await supabase.auth.getUser();
      userId = authData?.user?.id || null;

      await supabase.from('company_subscriptions').upsert({
        ...(userId ? { user_id: userId } : {}),
        plan_id: plan.id,
        currency,
        payment_method: method,
        status: subscriptionStatus,
        updated_at: new Date().toISOString()
      });

      if (userId) {
        const { data: insertedInvoice } = await supabase
          .from('subscription_invoices')
          .insert({
            user_id: userId,
            account_type: 'company',
            invoice_number: invoiceNumber,
            plan_code: plan.id,
            plan_name: plan.name,
            amount: plan.price,
            currency,
            payment_method: method,
            payment_status: paymentStatus,
            holder_or_reference: holderOrRef,
            payment_detail_masked: maskedDetail,
            proof_file_name: method === 'bank_transfer' ? proofFileName || null : null,
            gateway_reference: null
          })
          .select()
          .single();

        if (insertedInvoice) {
          const rec = insertedInvoice as SubscriptionInvoiceRecord;
          setLastInvoice(rec);
          setInvoices((prev) => [rec, ...prev]);
          return rec;
        }
      }
    }

    const fallbackInvoice: SubscriptionInvoiceRecord = {
      id: String(Date.now()),
      user_id: userId || 'local-user',
      account_type: 'company',
      invoice_number: invoiceNumber,
      plan_code: plan.id,
      plan_name: plan.name,
      amount: plan.price,
      currency,
      payment_method: method,
      payment_status: paymentStatus,
      holder_or_reference: holderOrRef,
      payment_detail_masked: maskedDetail,
      proof_file_name: method === 'bank_transfer' ? proofFileName || null : null,
      gateway_reference: null,
      created_at: new Date().toISOString()
    };

    setLastInvoice(fallbackInvoice);
    setInvoices((prev) => [fallbackInvoice, ...prev]);
    return fallbackInvoice;
  };

  const handleConfirmSubscription = async () => {
    if (!pendingPlan) return;
    setSaving(true);
    setFeedback(null);
    try {
      const createdInvoice = await executeGatewayOrRecordPayment(pendingPlan, paymentMethod);
      if (paymentMethod !== 'bank_transfer') {
        setActivePlanId(pendingPlan.id);
      }
      await refreshSubscription();
      setPendingPlan(null);
      resetMethodFields();

      setFeedback({
        type: 'success',
        text:
          paymentMethod === 'bank_transfer'
            ? isPt
              ? `Pedido registado com fatura/comprovativo ${createdInvoice.invoice_number} (aguarda validação bancária).`
              : `Order recorded with invoice/receipt ${createdInvoice.invoice_number} (pending bank verification).`
            : isPt
            ? `Subscrição ${pendingPlan.name} confirmada. Fatura ${createdInvoice.invoice_number} pronta para download.`
            : `${pendingPlan.name} subscription confirmed. Invoice ${createdInvoice.invoice_number} ready for download.`
      });
    } catch {
      setFeedback({
        type: 'error',
        text: isPt ? 'Não foi possível concluir o registo.' : 'Could not complete the subscription record.'
      });
    } finally {
      setSaving(false);
    }
  };

  const comparisonRows = useMemo(
    () => [
      { label: isPt ? 'Recrutadores' : 'Recruiters', values: B2B_PLANS.map((p) => `${p.recruitersLimit}`) },
      { label: isPt ? 'Vagas ativas' : 'Active Jobs', values: B2B_PLANS.map(() => (isPt ? 'Ilimitado' : 'Unlimited')) },
      {
        label: isPt ? 'Candidatos por vaga' : 'Candidates per Job',
        values: B2B_PLANS.map((p) => `${p.candidatesPerJob}`)
      },
      { label: 'AI Matching', values: B2B_PLANS.map((p) => translateLevel(p.aiMatching, lang)) },
      { label: 'AI Ranking', values: B2B_PLANS.map((p) => translateLevel(p.aiRanking, lang)) },
      { label: 'Skills Assessment', values: B2B_PLANS.map((p) => translateLevel(p.skillsAssessment, lang)) },
      { label: 'SkillGap Analysis', values: B2B_PLANS.map((p) => translateLevel(p.skillGapAnalysis, lang)) },
      { label: 'Candidate Evaluation', values: B2B_PLANS.map((p) => translateLevel(p.candidateEvaluation, lang)) },
      { label: 'Analytics & Reporting', values: B2B_PLANS.map((p) => translateLevel(p.analyticsReporting, lang)) },
      { label: 'SSO & Permissions', values: B2B_PLANS.map((p) => (p.ssoPermissions ? '✓' : '—')) },
      { label: 'SLA', values: B2B_PLANS.map((p) => translateLevel(p.sla, lang)) }
    ],
    [isPt, lang]
  );

  const methodOptions: { id: PaymentMethodId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'card', label: isPt ? 'Cartão de Crédito / Débito' : 'Credit / Debit Card', icon: CreditCard },
    { id: 'bank_transfer', label: isPt ? 'Transferência Bancária' : 'Bank Transfer', icon: Landmark },
    { id: 'apple_pay', label: 'Apple Pay', icon: Smartphone },
    { id: 'google_pay', label: 'Google Pay', icon: Wallet }
  ];

  return (
    <div dir={lang === 'ar' ? 'rtl' : 'ltr'} className="w-full max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1a0d33] border border-purple-500/35 text-[10px] font-semibold tracking-widest text-purple-300 uppercase mb-3">
            <Sparkles className="w-3 h-3 text-purple-400" />
            <span>SKILLGAP B2B</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
            {isPt ? 'Subscrições para Empresas' : 'Company Subscription Plans'}
          </h1>
          <p className="text-xs sm:text-sm text-gray-400 max-w-2xl mt-2 leading-relaxed">
            {isPt
              ? 'Cartão de Crédito/Débito, Transferência Bancária, Apple Pay e Google Pay com registo no Supabase e fatura para download.'
              : 'Credit/Debit Card, Bank Transfer, Apple Pay, and Google Pay with Supabase tracking and downloadable invoice.'}
          </p>
        </div>

        <div className="inline-flex items-center rounded-xl bg-[#0c0618] border border-purple-500/30 p-1 shrink-0">
          {(['EUR', 'USD'] as CurrencyCode[]).map((curr) => (
            <button
              key={curr}
              type="button"
              onClick={() => setCurrency(curr)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                currency === curr ? 'bg-[#6d28d9] text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              {curr}
            </button>
          ))}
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
              onClick={() => downloadInvoiceReceipt(lastInvoice)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isPt ? 'Baixar Fatura' : 'Download Invoice'}</span>
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {B2B_PLANS.map((plan) => {
          const isCurrent = activePlanId === plan.id;
          return (
            <div
              key={plan.id}
              className={`rounded-2xl p-6 flex flex-col justify-between transition border ${
                isCurrent
                  ? 'bg-[#120924] border-purple-400'
                  : 'bg-[#0a0514] border-white/[0.08] hover:border-purple-500/35'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-extrabold tracking-widest text-purple-300 uppercase">
                    {plan.name}
                  </span>
                  {isCurrent && (
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-500/35 text-[10px] font-semibold text-emerald-300">
                      {isPt ? 'Plano Ativo' : 'Active Plan'}
                    </span>
                  )}
                </div>

                <div className="flex items-baseline gap-1.5 mb-5">
                  <span className="text-3xl font-extrabold text-white">
                    {formatPlanPrice(plan.price, currency)}
                  </span>
                  <span className="text-xs text-gray-400">{isPt ? '/mês' : '/month'}</span>
                </div>

                <div className="space-y-2.5 text-xs text-gray-300 border-t border-white/[0.06] pt-4">
                  <div className="flex items-center gap-2.5">
                    <Users className="w-4 h-4 text-purple-400 shrink-0" />
                    <span>
                      <strong className="text-white">{plan.companySize}</strong>{' '}
                      {isPt ? 'funcionários' : 'employees'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <UserCheck className="w-4 h-4 text-purple-400 shrink-0" />
                    <span>
                      <strong className="text-white">{plan.recruitersLimit}</strong>{' '}
                      {isPt ? 'recrutadores' : 'recruiters'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Briefcase className="w-4 h-4 text-purple-400 shrink-0" />
                    <span>
                      <strong className="text-white">{plan.candidatesPerJob}</strong>{' '}
                      {isPt ? 'candidatos por vaga' : 'candidates per job'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Layers className="w-4 h-4 text-purple-400 shrink-0" />
                    <span>
                      <strong className="text-white">{isPt ? 'Ilimitado' : 'Unlimited'}</strong>{' '}
                      {isPt ? 'vagas ativas' : 'active jobs'}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={isCurrent}
                onClick={() => {
                  resetMethodFields();
                  setPendingPlan(plan);
                }}
                className={`mt-6 w-full py-2.5 rounded-xl text-xs font-bold transition ${
                  isCurrent
                    ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 cursor-default'
                    : 'bg-[#6d28d9] hover:bg-[#7c3aed] text-white cursor-pointer'
                }`}
              >
                {isCurrent
                  ? isPt
                    ? 'Plano Atual'
                    : 'Current Plan'
                  : isPt
                  ? 'Subscrever Plano'
                  : 'Subscribe Plan'}
              </button>
            </div>
          );
        })}
      </div>

      {/* Histórico de Faturas / Comprovativos */}
      <div className="rounded-2xl bg-[#080410] border border-white/[0.08] p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-purple-400" />
            <h2 className="text-base font-bold text-white">
              {isPt ? 'Faturas e Comprovativos de Pagamento' : 'Invoices & Payment Receipts'}
            </h2>
          </div>
          <span className="text-[11px] text-gray-400">{invoices.length}</span>
        </div>

        {invoices.length === 0 ? (
          <p className="text-xs text-gray-400">
            {isPt
              ? 'Ainda não existem faturas registadas nesta conta.'
              : 'No payment invoices recorded for this account yet.'}
          </p>
        ) : (
          <div className="space-y-2.5">
            {invoices.map((inv) => (
              <div
                key={inv.id}
                className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-[#0c0618] border border-white/[0.06] text-xs"
              >
                <div>
                  <p className="font-bold text-white">
                    {inv.invoice_number} • {inv.plan_name} ({formatPlanPrice(Number(inv.amount), inv.currency)})
                  </p>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    {inv.payment_method} • {inv.payment_status} • {inv.payment_detail_masked || '-'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => downloadInvoiceReceipt(inv)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600/25 border border-purple-500/40 text-purple-200 font-semibold hover:bg-purple-600/35 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isPt ? 'Baixar Fatura' : 'Download'}</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Tabela Comparativa */}
      <div className="rounded-2xl bg-[#080410] border border-white/[0.08] overflow-hidden">
        <div className="p-6 border-b border-white/[0.06]">
          <h2 className="text-lg font-bold text-white">
            {isPt ? 'Comparação dos Planos' : 'Plan Comparison'}
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#0d0718] border-b border-white/[0.06] text-gray-300">
                <th className="py-3.5 px-4 font-semibold">{isPt ? 'Funcionalidade' : 'Feature'}</th>
                {B2B_PLANS.map((plan) => (
                  <th key={plan.id} className="py-3.5 px-4 font-bold text-white">
                    {plan.name} ({formatPlanPrice(plan.price, currency)})
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {comparisonRows.map((row) => (
                <tr key={row.label}>
                  <td className="py-3 px-4 font-medium text-gray-200">{row.label}</td>
                  {row.values.map((val, idx) => (
                    <td key={`${row.label}-${B2B_PLANS[idx].id}`} className="py-3 px-4 text-gray-300">
                      {val}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal de Pagamento com Fluxo Próprio por Método */}
      {pendingPlan && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xl rounded-2xl bg-[#0c0716] border border-purple-500/35 p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-white">
                  {isPt ? 'Finalizar Subscrição' : 'Complete Subscription'}
                </h3>
                <p className="text-xs text-gray-400 mt-1">
                  <strong className="text-purple-300">{pendingPlan.name}</strong> —{' '}
                  <strong className="text-white">{formatPlanPrice(pendingPlan.price, currency)}</strong>
                  {isPt ? '/mês' : '/month'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPendingPlan(null)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {methodOptions.map((m) => {
                const Icon = m.icon;
                const selected = paymentMethod === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id)}
                    className={`flex items-center gap-2.5 p-3 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                      selected
                        ? 'bg-[#1a0d33] border-purple-400 text-white'
                        : 'bg-[#080410] border-white/[0.08] text-gray-300 hover:border-purple-500/40'
                    }`}
                  >
                    <Icon className="w-4 h-4 text-purple-400 shrink-0" />
                    <span className="truncate">{m.label}</span>
                  </button>
                );
              })}
            </div>

            {paymentMethod === 'card' && (
              <div className="rounded-xl bg-[#080410] border border-purple-500/25 p-4 space-y-3 text-xs">
                <p className="font-bold text-purple-300">
                  {isPt ? 'Dados do Cartão de Crédito / Débito' : 'Credit / Debit Card Details'}
                </p>
                <input
                  type="text"
                  value={cardHolder}
                  onChange={(e) => setCardHolder(e.target.value)}
                  placeholder={isPt ? 'Nome do proprietário do cartão' : 'Cardholder name'}
                  className="w-full bg-white/5 border border-purple-500/20 rounded-xl px-3.5 py-2.5 text-white"
                />
                <input
                  type="text"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  placeholder={isPt ? 'Número do cartão (16 dígitos)' : 'Card number (16 digits)'}
                  className="w-full bg-white/5 border border-purple-500/20 rounded-xl px-3.5 py-2.5 text-white"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    placeholder="MM/AA"
                    className="w-full bg-white/5 border border-purple-500/20 rounded-xl px-3.5 py-2.5 text-white"
                  />
                  <input
                    type="password"
                    value={cardCvv}
                    onChange={(e) => setCardCvv(e.target.value)}
                    placeholder="CVV"
                    className="w-full bg-white/5 border border-purple-500/20 rounded-xl px-3.5 py-2.5 text-white"
                  />
                </div>
              </div>
            )}

            {paymentMethod === 'bank_transfer' && (
              <div className="rounded-xl bg-[#080410] border border-purple-500/25 p-4 space-y-3 text-xs text-gray-200">
                <p className="font-bold text-purple-300">
                  {isPt ? 'Dados para Transferência Bancária' : 'Bank Transfer Details'}
                </p>
                <p className="text-[11px] text-gray-300 leading-relaxed">
                  {isPt
                    ? 'Beneficiário: SkillGap Platform • IBAN/NIB: MZ59 0001 0000 1234 5678 9012 3 • Valor: '
                    : 'Beneficiary: SkillGap Platform • IBAN/NIB: MZ59 0001 0000 1234 5678 9012 3 • Amount: '}
                  <strong className="text-white">{formatPlanPrice(pendingPlan.price, currency)}</strong>
                </p>
                <input
                  type="text"
                  value={transferRef}
                  onChange={(e) => setTransferRef(e.target.value)}
                  placeholder={isPt ? 'Referência / comprovativo da transferência' : 'Transfer reference / receipt code'}
                  className="w-full bg-white/5 border border-purple-500/20 rounded-xl px-3.5 py-2.5 text-white"
                />
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={(e) => setProofFileName(e.target.files?.[0]?.name || '')}
                  className="w-full text-[11px] text-gray-300"
                />
              </div>
            )}

            {(paymentMethod === 'apple_pay' || paymentMethod === 'google_pay') && (
              <div className="rounded-xl bg-[#080410] border border-purple-500/25 p-4 space-y-3 text-xs text-gray-200">
                <p className="font-bold text-purple-300">
                  {paymentMethod === 'apple_pay' ? 'Apple Pay' : 'Google Pay'}
                </p>
                <p className="text-[11px] text-gray-300 leading-relaxed">
                  {paymentMethod === 'apple_pay'
                    ? isPt
                      ? 'Confirmação rápida via Apple Wallet (Face ID / Touch ID / código do dispositivo).'
                      : 'Fast confirmation via Apple Wallet (Face ID / Touch ID / device passcode).'
                    : isPt
                    ? 'Confirmação rápida via Google Wallet e conta Google associada.'
                    : 'Fast confirmation via Google Wallet and linked Google account.'}
                </p>
                <input
                  type="text"
                  value={walletEmailOrDevice}
                  onChange={(e) => setWalletEmailOrDevice(e.target.value)}
                  placeholder={
                    isPt ? 'E-mail ou identificador da carteira' : 'Wallet email or device label'
                  }
                  className="w-full bg-white/5 border border-purple-500/20 rounded-xl px-3.5 py-2.5 text-white"
                />
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-2">
              <div className="flex items-center gap-1.5 text-[11px] text-gray-400">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{isPt ? 'Inclui fatura para download' : 'Includes downloadable invoice'}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setPendingPlan(null)}
                  className="px-4 py-2 rounded-xl bg-white/5 text-xs font-semibold text-gray-300 cursor-pointer"
                >
                  {isPt ? 'Cancelar' : 'Cancel'}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleConfirmSubscription}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#6d28d9] hover:bg-[#7c3aed] disabled:opacity-50 text-xs font-bold text-white cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{isPt ? 'Confirmar Subscrição' : 'Confirm Subscription'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}