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
  X
} from 'lucide-react';
import { useDashboardLang } from '../layout';
import { supabase } from '@/lib/supabase/client';

type BillingCurrency = 'EUR' | 'USD';
type PaymentMethod = 'card' | 'bank_transfer' | 'apple_pay' | 'google_pay';
type PlanTier = 'free' | 'normal' | 'advanced';

interface CandidateInvoiceRecord {
  id: string;
  user_id: string;
  account_type: 'candidate' | 'company';
  invoice_number: string;
  plan_code: string;
  plan_name: string;
  amount: number;
  currency: BillingCurrency;
  payment_method: PaymentMethod;
  payment_status: 'paid' | 'pending_verification';
  holder_or_reference?: string | null;
  payment_detail_masked?: string | null;
  proof_file_name?: string | null;
  gateway_reference?: string | null;
  created_at: string;
}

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

function buildInvoiceNumber(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `INV-CND-${y}${m}${d}-${rand}`;
}

function downloadCandidateInvoice(inv: CandidateInvoiceRecord) {
  const symbol = inv.currency === 'EUR' ? '€' : '$';
  const lines = [
    '====================================================',
    'SKILLGAP - CANDIDATE PAYMENT RECEIPT & INVOICE',
    '====================================================',
    `Invoice Number : ${inv.invoice_number}`,
    `Issue Date     : ${new Date(inv.created_at).toLocaleString()}`,
    `Account Type   : Candidate`,
    `Plan           : ${inv.plan_name} (${inv.plan_code})`,
    `Amount         : ${symbol}${Number(inv.amount).toFixed(2)} ${inv.currency}`,
    `Payment Method : ${inv.payment_method}`,
    `Status         : ${inv.payment_status}`,
    `Holder/Ref     : ${inv.holder_or_reference || '-'}`,
    `Payment Detail : ${inv.payment_detail_masked || '-'}`,
    `Proof File     : ${inv.proof_file_name || '-'}`,
    `Gateway Ref    : ${inv.gateway_reference || 'PENDING_GATEWAY_INTEGRATION'}`,
    '===================================================='
  ].join('\n');

  const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${inv.invoice_number}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function CandidateSubscriptionsPage() {
  const { lang } = useDashboardLang();
  const isPt = lang === 'pt';

  const [userId, setUserId] = useState<string | null>(null);
  const [currentTier, setCurrentTier] = useState<PlanTier>('free');
  const [currency, setCurrency] = useState<BillingCurrency>('EUR');
  const [checkoutTier, setCheckoutTier] = useState<PlanTier | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [invoices, setInvoices] = useState<CandidateInvoiceRecord[]>([]);
  const [lastInvoice, setLastInvoice] = useState<CandidateInvoiceRecord | null>(null);

  // Campos por método
  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [transferRef, setTransferRef] = useState('');
  const [proofFileName, setProofFileName] = useState('');
  const [walletLabel, setWalletLabel] = useState('');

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
          if (data.plan_tier === 'normal' || data.plan_tier === 'advanced' || data.plan_tier === 'free') {
            setCurrentTier(data.plan_tier);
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
          setInvoices(invData as CandidateInvoiceRecord[]);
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
    setProofFileName('');
    setWalletLabel('');
  };

  const persistSubscription = async (tier: PlanTier, method: PaymentMethod) => {
    setSaving(true);
    setFeedback(null);
    try {
      const amount = PLAN_PRICES[tier];
      const cleanDigits = cardNumber.replace(/\D/g, '');
      const maskedDetail =
        method === 'card'
          ? `Card •••• ${cleanDigits.slice(-4) || '0000'} (${cardExpiry || 'MM/YY'})`
          : method === 'bank_transfer'
          ? `Bank Ref: ${transferRef || 'Pending Ref'}`
          : method === 'apple_pay'
          ? `Apple Pay (${walletLabel || 'Apple Wallet'})`
          : `Google Pay (${walletLabel || 'Google Wallet'})`;

      const holderOrRef =
        method === 'card'
          ? cardHolder.trim() || 'Cardholder'
          : method === 'bank_transfer'
          ? transferRef.trim() || 'Bank Transfer'
          : walletLabel.trim() || 'Wallet Confirmed';

      const paymentStatus: 'paid' | 'pending_verification' =
        amount === 0 || method !== 'bank_transfer' ? 'paid' : 'pending_verification';
      const subStatus = method === 'bank_transfer' && amount > 0 ? 'pending' : 'active';
      const invoiceNumber = buildInvoiceNumber();

      if (userId) {
        const { error } = await supabase
          .from('candidate_subscriptions')
          .upsert(
            {
              user_id: userId,
              plan_tier: tier,
              currency,
              payment_method: method,
              status: subStatus,
              updated_at: new Date().toISOString()
            },
            { onConflict: 'user_id' }
          );
        if (error) throw error;

        if (amount > 0) {
          const { data: inserted } = await supabase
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
              payment_status: paymentStatus,
              holder_or_reference: holderOrRef,
              payment_detail_masked: maskedDetail,
              proof_file_name: method === 'bank_transfer' ? proofFileName || null : null,
              gateway_reference: null
            })
            .select()
            .single();

          if (inserted) {
            const rec = inserted as CandidateInvoiceRecord;
            setLastInvoice(rec);
            setInvoices((prev) => [rec, ...prev]);
          }
        }
      }

      if (subStatus === 'active') {
        setCurrentTier(tier);
      }
      setCheckoutTier(null);
      resetFields();
      setFeedback({
        type: 'success',
        text: isPt
          ? `Subscrição atualizada. Fatura ${invoiceNumber} gerada.`
          : `Subscription updated. Invoice ${invoiceNumber} generated.`
      });
    } catch {
      setFeedback({
        type: 'error',
        text: isPt ? 'Não foi possível atualizar a subscrição.' : 'Could not update subscription.'
      });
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
          <div className="flex items-center gap-2.5 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-purple-950/80 border border-purple-500/30 text-purple-300 text-[10px] font-bold tracking-wider">
              {isPt ? 'PLANO ATUAL' : 'CURRENT PLAN'}: {planNames[currentTier]}
            </span>
            <span className="text-xs text-emerald-400 font-semibold">
              {isPt ? 'Ativo' : 'Active'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            {isPt ? 'Planos de Subscrição & Pagamentos' : 'Subscription Plans & Billing'}
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            {isPt
              ? 'Mesmo valor em EUR ou USD, com registo no Supabase e fatura para download.'
              : 'Same price in EUR or USD, with Supabase tracking and downloadable invoice.'}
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
              onClick={() => downloadCandidateInvoice(lastInvoice)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isPt ? 'Baixar Fatura' : 'Download Invoice'}</span>
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {(['free', 'normal', 'advanced'] as PlanTier[]).map((tier) => {
          const isCurrent = currentTier === tier;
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
                    : 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white hover:opacity-95'
                }`}
              >
                {isAdvanced && !isCurrent && <Sparkles className="w-4 h-4" />}
                <span>
                  {isCurrent
                    ? isPt
                      ? 'Plano Atual'
                      : 'Current Plan'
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
                  onClick={() => setPaymentMethod(m.id as PaymentMethod)}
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
                value={cardHolder}
                onChange={(e) => setCardHolder(e.target.value)}
                placeholder={isPt ? 'Nome do titular do cartão' : 'Cardholder name'}
                className="bg-white/5 border border-purple-500/20 rounded-xl px-3.5 py-2.5 text-white"
              />
              <input
                type="text"
                value={cardNumber}
                onChange={(e) => setCardNumber(e.target.value)}
                placeholder={isPt ? 'Número do cartão (16 dígitos)' : 'Card number'}
                className="bg-white/5 border border-purple-500/20 rounded-xl px-3.5 py-2.5 text-white"
              />
              <input
                type="text"
                value={cardExpiry}
                onChange={(e) => setCardExpiry(e.target.value)}
                placeholder="MM/AA"
                className="bg-white/5 border border-purple-500/20 rounded-xl px-3.5 py-2.5 text-white"
              />
              <input
                type="password"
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
                value={transferRef}
                onChange={(e) => setTransferRef(e.target.value)}
                placeholder={isPt ? 'Referência da transferência' : 'Transfer reference'}
                className="w-full bg-[#0c0716] border border-purple-500/20 rounded-xl px-3.5 py-2.5 text-white"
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
            <div className="space-y-2 text-xs text-gray-300 bg-white/5 p-4 rounded-xl border border-purple-500/20">
              <p>
                {paymentMethod === 'apple_pay'
                  ? isPt
                    ? 'Confirmação via Apple Pay (Face ID / Touch ID / código).'
                    : 'Confirmation via Apple Pay (Face ID / Touch ID / passcode).'
                  : isPt
                  ? 'Confirmação via Google Pay e carteira Google.'
                  : 'Confirmation via Google Pay and Google Wallet.'}
              </p>
              <input
                type="text"
                value={walletLabel}
                onChange={(e) => setWalletLabel(e.target.value)}
                placeholder={isPt ? 'Conta ou dispositivo da carteira' : 'Wallet account or device'}
                className="w-full bg-[#0c0716] border border-purple-500/20 rounded-xl px-3.5 py-2.5 text-white"
              />
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div className="flex items-center gap-2 text-[11px] text-gray-400">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{isPt ? 'Fatura disponível após confirmação' : 'Invoice available after confirmation'}</span>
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
                    ? 'A processar...'
                    : 'Processing...'
                  : isPt
                  ? 'Confirmar Subscrição'
                  : 'Confirm Subscription'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Histórico de Faturas */}
      <div className="p-6 rounded-2xl bg-[#0c0716] border border-purple-900/40 space-y-3">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-purple-400" />
          <h2 className="text-base font-bold text-white">
            {isPt ? 'Faturas e Comprovativos' : 'Invoices & Receipts'}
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
                  onClick={() => downloadCandidateInvoice(inv)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600/25 border border-purple-500/40 text-purple-200 font-semibold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isPt ? 'Baixar Fatura' : 'Download'}</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}