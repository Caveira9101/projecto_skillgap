'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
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
  Clock,
  MessageSquare,
  X
} from 'lucide-react';
import {
  B2B_PLANS as BASE_B2B_PLANS,
  supabase,
  fetchActiveCompanySubscription,
  generateInvoiceNumber,
  validatePaymentInputs,
  downloadInvoiceAsPdf,
  type B2BPlanConfig,
  type LangCode,
  type PaymentMethodId,
  type SubscriptionInvoiceRecord
} from '@/lib/business-supabase';
import { useBusinessDashboardLang } from '../layout';

type DisplayPlan = Omit<B2BPlanConfig, 'id' | 'price'> & {
  id: string;
  price: number;
  eurPrice: number | 'custom';
  hideEmployees?: boolean;
};

const EUR_PRICES_BY_PLAN_ID: Record<string, number | 'custom'> = {
  starter: 129.99,
  growth: 349.99,
  volume: 899.99,
  enterprise: 'custom'
};

const EXCLUDED_PLAN_IDS = new Set(['business', 'enterprise-plus', 'enterprise_plus']);

const SOLO_B2B_PLAN: DisplayPlan = {
  ...(BASE_B2B_PLANS[0] || ({} as B2BPlanConfig)),
  id: 'solo_b2b',
  name: 'Solo',
  price: 59.99,
  eurPrice: 59.99,
  companySize: '',
  recruitersLimit: 1,
  candidatesPerJob: 3,
  hideEmployees: true
};

const PLAN_NAME_TRANSLATIONS: Record<string, Record<LangCode, string>> = {
  solo_b2b: {
    en: 'Solo',
    pt: 'Solo',
    es: 'Solo',
    fr: 'Solo',
    de: 'Solo',
    ar: 'سولو'
  },
  starter: {
    en: 'Starter',
    pt: 'Starter',
    es: 'Starter',
    fr: 'Starter',
    de: 'Starter',
    ar: 'ستارتر'
  },
  growth: {
    en: 'Growth',
    pt: 'Growth',
    es: 'Growth',
    fr: 'Growth',
    de: 'Growth',
    ar: 'نمو'
  },
  volume: {
    en: 'Volume',
    pt: 'Volume',
    es: 'Volume',
    fr: 'Volume',
    de: 'Volume',
    ar: 'فوليوم'
  },
  enterprise: {
    en: 'Enterprise',
    pt: 'Enterprise',
    es: 'Enterprise',
    fr: 'Enterprise',
    de: 'Enterprise',
    ar: 'مؤسسي'
  }
};

const CONTACT_SUPPORT_LABELS: Record<LangCode, string> = {
  en: 'Contact Support',
  pt: 'Contactar Suporte',
  es: 'Contactar Soporte',
  fr: 'Contacter le Support',
  de: 'Support kontaktieren',
  ar: 'التواصل مع الدعم'
};

const SUBSCRIBE_PLAN_LABELS: Record<LangCode, string> = {
  en: 'Subscribe Plan',
  pt: 'Subscrever Plano',
  es: 'Suscribir Plan',
  fr: 'Souscrire au Plan',
  de: 'Plan abonnieren',
  ar: 'الاشتراك في الباقة'
};

const CURRENT_PLAN_LABELS: Record<LangCode, string> = {
  en: 'Current Plan',
  pt: 'Plano Atual',
  es: 'Plan Actual',
  fr: 'Offre Actuelle',
  de: 'Aktueller Tarif',
  ar: 'الباقة الحالية'
};

const CUSTOM_PRICE_LABELS: Record<LangCode, string> = {
  en: 'Custom',
  pt: 'Sob consulta',
  es: 'Personalizado',
  fr: 'Sur mesure',
  de: 'Individuell',
  ar: 'مخصص'
};

function getPlanTitle(plan: DisplayPlan, lang: LangCode): string {
  const mapped = PLAN_NAME_TRANSLATIONS[plan.id]?.[lang];
  return mapped || plan.name;
}

function formatEurPrice(price: number | 'custom', lang: LangCode): string {
  if (price === 'custom') {
    return CUSTOM_PRICE_LABELS[lang] || 'Custom';
  }
  const formatted = price.toFixed(2).replace('.', ',');
  return `€${formatted}`;
}

const LEVEL_TRANSLATIONS: Record<string, Record<LangCode, string>> = {
  '—': { en: '—', pt: '—', es: '—', fr: '—', de: '—', ar: '—' },
  '-': { en: '-', pt: '-', es: '-', fr: '-', de: '-', ar: '-' },
  Unlimited: { en: 'Unlimited', pt: 'Ilimitado', es: 'Ilimitado', fr: 'Illimité', de: 'Unbegrenzt', ar: 'غير محدود' },
  Ilimitado: { en: 'Unlimited', pt: 'Ilimitado', es: 'Ilimitado', fr: 'Illimité', de: 'Unbegrenzt', ar: 'غير محدود' },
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
  'Global avançado': { en: 'Advanced Global', pt: 'Global avançado', es: 'Global avanzado', fr: 'Global avancé', de: 'Erweitert Global', ar: 'عالمي متقدم' },
  API: { en: 'API', pt: 'API', es: 'API', fr: 'API', de: 'API', ar: 'API' },
  'API personalizada': { en: 'Custom API', pt: 'API personalizada', es: 'API personalizada', fr: 'API personnalisée', de: 'Individuelle API', ar: 'واجهة API مخصصة' },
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

export default function BusinessSubscriptionPage() {
  const { lang, refreshSubscription } = useBusinessDashboardLang();
  const isPt = lang === 'pt';

  const plans = useMemo<DisplayPlan[]>(() => {
    const mappedBase: DisplayPlan[] = BASE_B2B_PLANS.filter(
      (plan) => !EXCLUDED_PLAN_IDS.has(String(plan.id).toLowerCase())
    ).map((plan) => {
      const mappedPrice = EUR_PRICES_BY_PLAN_ID[plan.id];
      const numericPrice = typeof mappedPrice === 'number' ? mappedPrice : plan.price;
      return {
        ...plan,
        price: numericPrice,
        eurPrice: mappedPrice !== undefined ? mappedPrice : plan.price,
        hideEmployees: false
      };
    });

    const hasSolo = mappedBase.some((p) => p.id === 'solo_b2b' || p.id === 'individual_b2b');
    if (hasSolo) {
      return mappedBase.map((p) =>
        p.id === 'solo_b2b' || p.id === 'individual_b2b'
          ? { ...p, id: 'solo_b2b', name: 'Solo', price: 59.99, eurPrice: 59.99, hideEmployees: true }
          : p
      );
    }

    return [SOLO_B2B_PLAN, ...mappedBase];
  }, []);

  const [activePlanId, setActivePlanId] = useState<string>('starter');
  const [pendingPlan, setPendingPlan] = useState<DisplayPlan | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>('card');
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [invoices, setInvoices] = useState<SubscriptionInvoiceRecord[]>([]);
  const [lastInvoice, setLastInvoice] = useState<SubscriptionInvoiceRecord | null>(null);

  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [transferRef, setTransferRef] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [walletEmail, setWalletEmail] = useState('');

  useEffect(() => {
    let active = true;
    async function loadData() {
      const sub = await fetchActiveCompanySubscription();
      if (!active) return;
      setActivePlanId(sub.plan.id);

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
    setProofFile(null);
    setWalletEmail('');
    setModalError(null);
  };

  const handleConfirmSubscription = async () => {
    if (!pendingPlan) return;
    setModalError(null);

    const validationError = validatePaymentInputs({
      method: paymentMethod,
      cardHolder,
      cardNumber,
      cardExpiry,
      cardCvv,
      transferRef,
      proofFile,
      walletEmail,
      isPt
    });

    if (validationError) {
      setModalError(validationError);
      return;
    }

    setSaving(true);
    setFeedback(null);

    try {
      const cleanCardDigits = cardNumber.replace(/\D/g, '');
      const maskedDetail =
        paymentMethod === 'card'
          ? `Card •••• ${cleanCardDigits.slice(-4)} (${cardExpiry.trim()})`
          : paymentMethod === 'bank_transfer'
          ? `Bank Ref: ${transferRef.trim()}`
          : paymentMethod === 'apple_pay'
          ? `Apple Pay (${walletEmail.trim()})`
          : `Google Pay (${walletEmail.trim()})`;

      const holderOrRef =
        paymentMethod === 'card'
          ? cardHolder.trim()
          : paymentMethod === 'bank_transfer'
          ? transferRef.trim()
          : walletEmail.trim();

      const invoiceNumber = generateInvoiceNumber('INV-B2B');

      if (!supabase) {
        throw new Error('Supabase client unavailable');
      }

      const { data: authData } = await supabase.auth.getUser();
      const userId = authData?.user?.id;
      if (!userId) {
        throw new Error(isPt ? 'Sessão expirada. Inicie sessão novamente.' : 'Session expired. Please sign in again.');
      }

      const amountValue = typeof pendingPlan.eurPrice === 'number' ? pendingPlan.eurPrice : 0;
      const resolvedPlanName = getPlanTitle(pendingPlan, lang);

      const { error: subError } = await supabase.from('company_subscriptions').upsert({
        user_id: userId,
        plan_id: pendingPlan.id,
        currency: 'EUR',
        payment_method: paymentMethod,
        status: 'pending',
        updated_at: new Date().toISOString()
      });
      if (subError) throw subError;

      const { data: insertedInvoice, error: invError } = await supabase
        .from('subscription_invoices')
        .insert({
          user_id: userId,
          account_type: 'company',
          invoice_number: invoiceNumber,
          plan_code: pendingPlan.id,
          plan_name: resolvedPlanName,
          amount: amountValue,
          currency: 'EUR',
          payment_method: paymentMethod,
          payment_status: 'pending_verification',
          holder_or_reference: holderOrRef,
          payment_detail_masked: maskedDetail,
          proof_file_name: paymentMethod === 'bank_transfer' ? proofFile?.name || null : null,
          gateway_reference: null
        })
        .select()
        .single();

      if (invError) throw invError;

      const rec = insertedInvoice as SubscriptionInvoiceRecord;
      setLastInvoice(rec);
      setInvoices((prev) => [rec, ...prev]);
      await refreshSubscription();
      setPendingPlan(null);
      resetMethodFields();

      setFeedback({
        type: 'success',
        text: isPt
          ? `Pedido ${rec.invoice_number} registado. A assinatura permanece PENDENTE até confirmação real do pagamento. Já pode baixar a fatura em PDF.`
          : `Order ${rec.invoice_number} recorded. Subscription remains PENDING until real payment confirmation. PDF invoice is ready.`
      });
    } catch (err: any) {
      setModalError(
        err?.message || (isPt ? 'Erro ao registar pedido de pagamento.' : 'Failed to record payment order.')
      );
    } finally {
      setSaving(false);
    }
  };

  const comparisonRows = useMemo(
    () => [
      { label: isPt ? 'Recrutadores' : 'Recruiters', values: plans.map((p) => `${p.recruitersLimit}`) },
      { label: isPt ? 'Vagas ativas' : 'Active Jobs', values: plans.map(() => (isPt ? 'Ilimitado' : 'Unlimited')) },
      {
        label: isPt ? 'Candidatos por vaga' : 'Candidates per Job',
        values: plans.map((p) => `${p.candidatesPerJob}`)
      },
      { label: 'AI Matching', values: plans.map((p) => translateLevel(p.aiMatching, lang)) },
      { label: 'AI Ranking', values: plans.map((p) => translateLevel(p.aiRanking, lang)) },
      { label: 'Skills Assessment', values: plans.map((p) => translateLevel(p.skillsAssessment, lang)) },
      { label: 'SkillGap Analysis', values: plans.map((p) => translateLevel(p.skillGapAnalysis, lang)) },
      { label: 'Candidate Evaluation', values: plans.map((p) => translateLevel(p.candidateEvaluation, lang)) },
      { label: 'Analytics & Reporting', values: plans.map((p) => translateLevel(p.analyticsReporting, lang)) },
      { label: 'SSO & Permissions', values: plans.map((p) => (p.ssoPermissions ? '✓' : '—')) },
      { label: 'SLA', values: plans.map((p) => translateLevel(p.sla, lang)) }
    ],
    [plans, isPt, lang]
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
              ? 'Valores em EUR (€), validação rigorosa dos dados de pagamento, ativação apenas após confirmação real e fatura em PDF.'
              : 'EUR (€) pricing, strict payment data validation, activation only after real confirmation, and downloadable PDF invoice.'}
          </p>
        </div>

        <div className="inline-flex items-center rounded-xl bg-[#0c0618] border border-purple-500/30 px-3.5 py-2 text-xs font-semibold text-purple-200 shrink-0">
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

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {plans.map((plan) => {
          const isCurrent = activePlanId === plan.id;
          const isCustomPlan = plan.eurPrice === 'custom';
          const displayPlanName = getPlanTitle(plan, lang);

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
                    {displayPlanName}
                  </span>
                  {isCurrent && (
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-500/35 text-[10px] font-semibold text-emerald-300">
                      {isPt ? 'Plano Ativo' : 'Active Plan'}
                    </span>
                  )}
                </div>

                <div className="flex items-baseline gap-1.5 mb-5">
                  <span className="text-3xl font-extrabold text-white">
                    {formatEurPrice(plan.eurPrice, lang)}
                  </span>
                  {!isCustomPlan && (
                    <span className="text-xs text-gray-400">{isPt ? '/mês' : '/month'}</span>
                  )}
                </div>

                <div className="space-y-2.5 text-xs text-gray-300 border-t border-white/[0.06] pt-4">
                  {!plan.hideEmployees && plan.companySize && (
                    <div className="flex items-center gap-2.5">
                      <Users className="w-4 h-4 text-purple-400 shrink-0" />
                      <span>
                        <strong className="text-white">{plan.companySize}</strong>{' '}
                        {isPt ? 'funcionários' : 'employees'}
                      </span>
                    </div>
                  )}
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

              <div className="mt-6 space-y-2.5">
                <button
                  type="button"
                  disabled={isCurrent}
                  onClick={() => {
                    resetMethodFields();
                    setPendingPlan(plan);
                  }}
                  className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold transition ${
                    isCurrent
                      ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 cursor-default'
                      : 'bg-[#6d28d9] hover:bg-[#7c3aed] text-white cursor-pointer'
                  }`}
                >
                  {isCurrent
                    ? CURRENT_PLAN_LABELS[lang] || 'Current Plan'
                    : SUBSCRIBE_PLAN_LABELS[lang] || 'Subscribe Plan'}
                </button>

                {isCustomPlan && (
                  <Link
                    href="/dashboard/business/messages"
                    className="w-full py-2.5 px-4 rounded-xl text-xs font-bold transition bg-white/5 hover:bg-white/10 border border-purple-500/35 text-purple-200 flex items-center justify-center gap-2"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                    <span>{CONTACT_SUPPORT_LABELS[lang] || 'Contact Support'}</span>
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Histórico de Faturas PDF */}
      <div className="rounded-2xl bg-[#080410] border border-white/[0.08] p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-purple-400" />
            <h2 className="text-base font-bold text-white">
              {isPt ? 'Faturas e Comprovativos (PDF)' : 'Invoices & Payment Receipts (PDF)'}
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
                    {inv.invoice_number} • {inv.plan_name} ({formatEurPrice(Number(inv.amount), lang)})
                  </p>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    {inv.payment_method} • {inv.payment_status} • {inv.payment_detail_masked || '-'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => downloadInvoiceAsPdf(inv)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600/25 border border-purple-500/40 text-purple-200 font-semibold hover:bg-purple-600/35 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isPt ? 'Baixar PDF' : 'Download PDF'}</span>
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
                {plans.map((plan) => (
                  <th key={plan.id} className="py-3.5 px-4 font-bold text-white">
                    {getPlanTitle(plan, lang)} ({formatEurPrice(plan.eurPrice, lang)})
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {comparisonRows.map((row) => (
                <tr key={row.label}>
                  <td className="py-3 px-4 font-medium text-gray-200">{row.label}</td>
                  {row.values.map((val, idx) => (
                    <td key={`${row.label}-${plans[idx].id}`} className="py-3 px-4 text-gray-300">
                      {val}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal de Pagamento */}
      {pendingPlan && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xl rounded-2xl bg-[#0c0716] border border-purple-500/35 p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-white">
                  {isPt ? 'Finalizar Subscrição' : 'Complete Subscription'}
                </h3>
                <p className="text-xs text-gray-400 mt-1">
                  <strong className="text-purple-300">{getPlanTitle(pendingPlan, lang)}</strong> —{' '}
                  <strong className="text-white">{formatEurPrice(pendingPlan.eurPrice, lang)}</strong>
                  {pendingPlan.eurPrice !== 'custom' && (isPt ? '/mês' : '/month')}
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

            {modalError && (
              <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                <span>{modalError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {methodOptions.map((m) => {
                const Icon = m.icon;
                const selected = paymentMethod === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setPaymentMethod(m.id);
                      setModalError(null);
                    }}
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
                  {isPt ? 'Dados Obrigatórios do Cartão' : 'Required Card Details'}
                </p>
                <input
                  type="text"
                  required
                  value={cardHolder}
                  onChange={(e) => setCardHolder(e.target.value)}
                  placeholder={isPt ? 'Nome completo do titular (ex.: Xavier Danilo)' : 'Full cardholder name'}
                  className="w-full bg-white/5 border border-purple-500/20 rounded-xl px-3.5 py-2.5 text-white"
                />
                <input
                  type="text"
                  required
                  inputMode="numeric"
                  maxLength={19}
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  placeholder={isPt ? 'Número real do cartão (validação Luhn)' : 'Valid card number (Luhn checked)'}
                  className="w-full bg-white/5 border border-purple-500/20 rounded-xl px-3.5 py-2.5 text-white"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    maxLength={5}
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    placeholder="MM/AA"
                    className="w-full bg-white/5 border border-purple-500/20 rounded-xl px-3.5 py-2.5 text-white"
                  />
                  <input
                    type="password"
                    required
                    inputMode="numeric"
                    maxLength={4}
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
                  <strong className="text-white">{formatEurPrice(pendingPlan.eurPrice, lang)}</strong>
                </p>
                <input
                  type="text"
                  required
                  value={transferRef}
                  onChange={(e) => setTransferRef(e.target.value)}
                  placeholder={isPt ? 'Referência oficial da transferência (mín. 6 caracteres)' : 'Official transfer reference (min 6 chars)'}
                  className="w-full bg-white/5 border border-purple-500/20 rounded-xl px-3.5 py-2.5 text-white"
                />
                <div className="space-y-1">
                  <label className="block text-[11px] text-gray-400">
                    {isPt ? 'Comprovativo bancário obrigatório (PDF/PNG/JPG):' : 'Mandatory bank receipt (PDF/PNG/JPG):'}
                  </label>
                  <input
                    type="file"
                    required
                    accept=".pdf,.png,.jpg,.jpeg"
                    onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                    className="w-full text-[11px] text-gray-300"
                  />
                </div>
              </div>
            )}

            {(paymentMethod === 'apple_pay' || paymentMethod === 'google_pay') && (
              <div className="rounded-xl bg-[#080410] border border-purple-500/25 p-4 space-y-3 text-xs text-gray-200">
                <p className="font-bold text-purple-300">
                  {paymentMethod === 'apple_pay' ? 'Apple Pay' : 'Google Pay'}
                </p>
                <p className="text-[11px] text-gray-300 leading-relaxed">
                  {isPt
                    ? 'Introduza o e-mail real associado à carteira digital. A ativação ocorre apenas após confirmação do gateway.'
                    : 'Enter the real email linked to your digital wallet. Activation occurs only after gateway confirmation.'}
                </p>
                <input
                  type="email"
                  required
                  value={walletEmail}
                  onChange={(e) => setWalletEmail(e.target.value)}
                  placeholder="nome@dominio.com"
                  className="w-full bg-white/5 border border-purple-500/20 rounded-xl px-3.5 py-2.5 text-white"
                />
              </div>
            )}

            <div className="rounded-xl bg-amber-950/30 border border-amber-500/30 p-3 text-[11px] text-amber-200 flex items-center gap-2">
              <Clock className="w-4 h-4 shrink-0 text-amber-400" />
              <span>
                {isPt
                  ? 'A subscrição fica PENDENTE até confirmação real do pagamento. Fatura disponível em PDF.'
                  : 'Subscription stays PENDING until real payment confirmation. Invoice downloadable in PDF.'}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2">
              <div className="flex items-center gap-1.5 text-[11px] text-gray-400">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>PDF Invoice</span>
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
                  <span>{isPt ? 'Registar Pedido' : 'Submit Order'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}