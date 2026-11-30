'use client';

import React, { useEffect, useState } from 'react';
import {
  Check,
  Sparkles,
  CreditCard,
  Landmark,
  Smartphone,
  Wallet,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Infinity as InfinityIcon,
  Download,
  FileText,
  Clock,
  X
} from 'lucide-react';
import { useDashboardLang } from '../layout';
import { supabase } from '@/lib/supabase/client';
import {
  validatePaymentInputs,
  downloadInvoiceAsPdf,
  generateInvoiceNumber,
  type SubscriptionInvoiceRecord
} from '@/lib/business-supabase';

type BillingCurrency = 'EUR' | 'USD';
type PaymentMethod = 'card' | 'bank_transfer' | 'apple_pay' | 'google_pay';
type PlanTier = 'free' | 'normal' | 'advanced';

const PLAN_PRICES: Record<PlanTier, number> = {
  free: 0,
  normal: 19.99,
  advanced: 79.99
};

function formatAmount(amount: number, currency: BillingCurrency): string {
  const symbol = currency === 'EUR' ? '€' : '$';
  const formatted = Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
  return `${symbol}${formatted}`;
}

export default function CandidateSubscriptionsPage() {
  const { lang } = useDashboardLang();
  const isPt = lang === 'pt';

  const [userId, setUserId] = useState<string | null>(null);
  const [currentTier, setCurrentTier] = useState<PlanTier>('free');
  const [pendingTier, setPendingTier] = useState<PlanTier | null>(null);
  const [currency, setCurrency] = useState<BillingCurrency>('EUR');
  const [checkoutTier, setCheckoutTier] = useState<PlanTier | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');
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
        const uid = authData?.user?.id;
        if (!uid || !active) return;
        setUserId(uid);

        const { data } = await supabase
          .from('candidate_subscriptions')
          .select('*')
          .eq('user_id', uid)
          .maybeSingle();

        if (active && data) {
          if (data.status === 'active' && (data.plan_tier === 'normal' || data.plan_tier === 'advanced' || data.plan_tier === 'free')) {
            setCurrentTier(data.plan_tier);
          } else if (data.status === 'pending' && (data.plan_tier === 'normal' || data.plan_tier === 'advanced')) {
            setPendingTier(data.plan_tier);
          }
          if (data.currency === 'USD' || data.currency === 'EUR') {
            setCurrency(data.currency);
          }
          if (data.payment_method) {
            setPaymentMethod(data.payment_method);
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
  }, []);

  const resetFields = () => {
    setCardHolder('');
    setCardNumber('');
    setCardExpiry('');
    setCardCvv('');
    setTransferRef('');
    setProofFile(null);
    setWalletEmail('');
    setModalError(null);
  };

  const persistSubscription = async (tier: PlanTier, method: PaymentMethod) => {
    setModalError(null);
    const amount = PLAN_PRICES[tier];

    if (amount > 0) {
      const validationError = validatePaymentInputs({
        method,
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
    }

    setSaving(true);
    setFeedback(null);

    try {
      if (!userId) {
        throw new Error(isPt ? 'Sessão expirada. Inicie sessão novamente.' : 'Session expired. Please sign in again.');
      }

      if (amount === 0) {
        const { error } = await supabase
          .from('candidate_subscriptions')
          .upsert(
            {
              user_id: userId,
              plan_tier: 'free',
              currency,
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

      const cleanDigits = cardNumber.replace(/\D/g, '');
      const maskedDetail =
        method === 'card'
          ? `Card •••• ${cleanDigits.slice(-4)} (${cardExpiry.trim()})`
          : method === 'bank_transfer'
          ? `Bank Ref: ${transferRef.trim()}`
          : method === 'apple_pay'
          ? `Apple Pay (${walletEmail.trim()})`
          : `Google Pay (${walletEmail.trim()})`;

      const holderOrRef =
        method === 'card'
          ? cardHolder.trim()
          : method === 'bank_transfer'
          ? transferRef.trim()
          : walletEmail.trim();

      const invoiceNumber = generateInvoiceNumber('INV-CND');

      // Planos pagos ficam 'pending' até confirmação real do gateway ou banco
      const { error } = await supabase
        .from('candidate_subscriptions')
        .upsert(
          {
            user_id: userId,
            plan_tier: tier,
            currency,
            payment_method: method,
            status: 'pending',
            updated_at: new Date().toISOString()
          },
          { onConflict: 'user_id' }
        );
      if (error) throw error;

      const { data: inserted, error: invError } = await supabase
        .from('subscription_invoices')
        .insert({
          user_id: userId,
          account_type: 'candidate',
          invoice_number: invoiceNumber,
          plan_code: tier,
          plan_name: planNames[tier],
          amount,
          currency,
          payment_method: method,
          payment_status: 'pending_verification',
          holder_or_reference: holderOrRef,
          payment_detail_masked: maskedDetail,
          proof_file_name: method === 'bank_transfer' ? proofFile?.name || null : null,
          gateway_reference: null
        })
        .select()
        .single();

      if (invError) throw invError;

      const rec = inserted as SubscriptionInvoiceRecord;
      setLastInvoice(rec);
      setInvoices((prev) => [rec, ...prev]);
      setPendingTier(tier);
      setCheckoutTier(null);
      resetFields();

      setFeedback({
        type: 'success',
        text: isPt
          ? `Pedido ${invoiceNumber} registado. A assinatura permanece PENDENTE até confirmação real do pagamento. Fatura PDF disponível.`
          : `Order ${invoiceNumber} recorded. Subscription remains PENDING until real payment confirmation. PDF invoice available.`
      });
    } catch (err: any) {
      setModalError(
        err?.message || (isPt ? 'Não foi possível registar o pedido.' : 'Could not record subscription order.')
      );
    } finally {
      setSaving(false);
    }
  };

  const handlePlanAction = (tier: PlanTier) => {
    setFeedback(null);
    resetFields();
    if (tier === 'free') {
      persistSubscription('free', 'card');
      return;
    }
    setCheckoutTier(tier);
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
              ? 'Validação rigorosa dos dados, ativação apenas após confirmação real e fatura em PDF.'
              : 'Strict data validation, activation only after real confirmation, and PDF invoice.'}
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-[#0c0716] border border-purple-500/30 p-1">
          {(['EUR', 'USD'] as BillingCurrency[]).map((curr) => (
            <button
              key={curr}
              type="button"
              onClick={() => setCurrency(curr)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                currency === curr
                  ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              {curr === 'EUR' ? 'EUR (€)' : 'USD ($)'}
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
                    {formatAmount(PLAN_PRICES[tier], currency)}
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
                    <Check className="w-4 h-4 text-purple-400 shrink-0" />
                    <span>
                      {tier === 'advanced'
                        ? isPt
                          ? 'Acesso completo à IA e análise de Skill Gaps'
                          : 'Full AI access & Skill Gap analysis'
                        : isPt
                        ? 'Acesso às vagas e acompanhamento'
                        : 'Job access & application tracking'}
                    </span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                disabled={isCurrent || saving}
                onClick={() => handlePlanAction(tier)}
                className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
                  isCurrent
                    ? 'bg-emerald-950/40 border border-emerald-500/30 text-emerald-400 cursor-default'
                    : isPending
                    ? 'bg-amber-950/50 border border-amber-500/40 text-amber-300'
                    : 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white hover:opacity-95'
                }`}
              >
                {isAdvanced && !isCurrent && <Sparkles className="w-4 h-4" />}
                <span>
                  {isCurrent
                    ? isPt
                      ? 'Plano Atual'
                      : 'Current Plan'
                    : isPending
                    ? isPt
                      ? 'Pendente de Confirmação'
                      : 'Pending Confirmation'
                    : tier === 'free'
                    ? isPt
                      ? 'Ativar Plano Grátis'
                      : 'Activate Free Plan'
                    : isPt
                    ? 'Subscrever Agora'
                    : 'Subscribe Now'}
                </span>
              </button>
            </div>
          );
        })}
      </div>

      {checkoutTier && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            persistSubscription(checkoutTier, paymentMethod);
          }}
          className="p-6 rounded-2xl bg-[#0c0716] border border-purple-500/40 space-y-5"
        >
          <div className="flex items-center justify-between gap-4 border-b border-purple-900/30 pb-4">
            <div>
              <h2 className="text-lg font-bold text-white">
                {isPt ? 'Concluir Subscrição' : 'Complete Subscription'}
              </h2>
              <p className="text-xs text-gray-400 mt-0.5">
                {planNames[checkoutTier]} •{' '}
                <strong className="text-emerald-400">
                  {formatAmount(PLAN_PRICES[checkoutTier], currency)}
                </strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCheckoutTier(null)}
              className="p-2 rounded-xl bg-white/5 text-gray-400 hover:text-white cursor-pointer"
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

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { id: 'card', label: isPt ? 'Cartão Crédito/Débito' : 'Credit / Debit Card', icon: CreditCard },
              { id: 'bank_transfer', label: isPt ? 'Transferência Bancária' : 'Bank Transfer', icon: Landmark },
              { id: 'apple_pay', label: 'Apple Pay', icon: Smartphone },
              { id: 'google_pay', label: 'Google Pay', icon: Wallet }
            ].map((m) => {
              const IconComp = m.icon;
              const activeMethod = paymentMethod === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setPaymentMethod(m.id as PaymentMethod);
                    setModalError(null);
                  }}
                  className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2.5 transition cursor-pointer ${
                    activeMethod
                      ? 'bg-purple-600/25 border-purple-500 text-white'
                      : 'bg-white/5 border-purple-500/15 text-gray-300'
                  }`}
                >
                  <IconComp className="w-4 h-4 text-purple-400 shrink-0" />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>

          {paymentMethod === 'card' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <input
                type="text"
                required
                value={cardHolder}
                onChange={(e) => setCardHolder(e.target.value)}
                placeholder={isPt ? 'Nome completo do titular' : 'Full cardholder name'}
                className="bg-white/5 border border-purple-500/20 rounded-xl px-3.5 py-2.5 text-white"
              />
              <input
                type="text"
                required
                inputMode="numeric"
                maxLength={19}
                value={cardNumber}
                onChange={(e) => setCardNumber(e.target.value)}
                placeholder={isPt ? 'Número real do cartão (Luhn)' : 'Valid card number (Luhn)'}
                className="bg-white/5 border border-purple-500/20 rounded-xl px-3.5 py-2.5 text-white"
              />
              <input
                type="text"
                required
                maxLength={5}
                value={cardExpiry}
                onChange={(e) => setCardExpiry(e.target.value)}
                placeholder="MM/AA"
                className="bg-white/5 border border-purple-500/20 rounded-xl px-3.5 py-2.5 text-white"
              />
              <input
                type="password"
                required
                inputMode="numeric"
                maxLength={4}
                value={cardCvv}
                onChange={(e) => setCardCvv(e.target.value)}
                placeholder="CVV"
                className="bg-white/5 border border-purple-500/20 rounded-xl px-3.5 py-2.5 text-white"
              />
            </div>
          )}

          {paymentMethod === 'bank_transfer' && (
            <div className="space-y-3 text-xs text-gray-300 bg-white/5 p-4 rounded-xl border border-purple-500/20">
              <p>
                {isPt
                  ? 'IBAN/NIB: MZ59 0001 0000 1234 5678 9012 3 • Beneficiário: SkillGap Platform'
                  : 'IBAN/NIB: MZ59 0001 0000 1234 5678 9012 3 • Beneficiary: SkillGap Platform'}
              </p>
              <input
                type="text"
                required
                value={transferRef}
                onChange={(e) => setTransferRef(e.target.value)}
                placeholder={isPt ? 'Referência oficial da transferência (mín. 6 caracteres)' : 'Official transfer reference (min 6 chars)'}
                className="w-full bg-[#0c0716] border border-purple-500/20 rounded-xl px-3.5 py-2.5 text-white"
              />
              <div className="space-y-1">
                <label className="block text-[11px] text-gray-400">
                  {isPt ? 'Comprovativo obrigatório (PDF/PNG/JPG):' : 'Mandatory receipt (PDF/PNG/JPG):'}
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
            <div className="space-y-2 text-xs text-gray-300 bg-white/5 p-4 rounded-xl border border-purple-500/20">
              <p>
                {isPt
                  ? 'Introduza o e-mail real associado à carteira digital. A ativação ocorre apenas após confirmação real.'
                  : 'Enter the real email linked to your digital wallet. Activation occurs only after real confirmation.'}
              </p>
              <input
                type="email"
                required
                value={walletEmail}
                onChange={(e) => setWalletEmail(e.target.value)}
                placeholder="nome@dominio.com"
                className="w-full bg-[#0c0716] border border-purple-500/20 rounded-xl px-3.5 py-2.5 text-white"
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

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div className="flex items-center gap-2 text-[11px] text-gray-400">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>PDF Invoice</span>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setCheckoutTier(null)}
                className="px-4 py-2.5 rounded-xl bg-white/5 text-xs text-gray-300 cursor-pointer"
              >
                {isPt ? 'Cancelar' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-xs font-bold text-white cursor-pointer"
              >
                {saving
                  ? isPt
                    ? 'A registar...'
                    : 'Submitting...'
                  : isPt
                  ? 'Registar Pedido'
                  : 'Submit Order'}
              </button>
            </div>
          </div>
        </form>
      )}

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
                    {inv.invoice_number} • {inv.plan_name} ({formatAmount(Number(inv.amount), inv.currency)})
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