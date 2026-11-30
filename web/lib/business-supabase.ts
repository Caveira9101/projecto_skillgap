'use client';

import { createClient } from '@supabase/supabase-js';
import { jsPDF } from 'jspdf';

export type LangCode = 'en' | 'pt' | 'es' | 'fr' | 'de' | 'ar';
export type CurrencyCode = 'EUR' | 'USD';
export type ActiveJobsLimit = number | 'unlimited';
export type PaymentMethodId = 'card' | 'bank_transfer' | 'apple_pay' | 'google_pay';

export interface B2BPlanConfig {
  id: 'starter' | 'growth' | 'volume' | 'business' | 'enterprise' | 'enterprise-plus';
  name: string;
  price: number;
  companySize: string;
  recruitersLimit: number;
  activeJobsLimit: ActiveJobsLimit;
  candidatesPerJob: number;
  aiMatching: string;
  aiRanking: string;
  skillsAssessment: string;
  skillGapAnalysis: string;
  candidateEvaluation: string;
  analyticsReporting: string;
  recruitmentAutomation: string;
  departmentManagement: string;
  talentPoolManagement: string;
  integrations: string;
  ssoPermissions: boolean;
  dedicatedAccountManager: string;
  support: string;
  sla: string;
  recommended?: boolean;
}

export interface SubscriptionInvoiceRecord {
  id: string;
  user_id: string;
  account_type: 'candidate' | 'company';
  invoice_number: string;
  plan_code: string;
  plan_name: string;
  amount: number;
  currency: CurrencyCode;
  payment_method: PaymentMethodId;
  payment_status: 'paid' | 'pending_verification';
  holder_or_reference?: string | null;
  payment_detail_masked?: string | null;
  proof_file_name?: string | null;
  gateway_reference?: string | null;
  created_at: string;
}

export const B2B_PLANS: B2BPlanConfig[] = [
  {
    id: 'starter',
    name: 'STARTER',
    price: 299,
    companySize: '1-10',
    recruitersLimit: 2,
    activeJobsLimit: 'unlimited',
    candidatesPerJob: 5,
    aiMatching: 'Básico',
    aiRanking: 'Básico',
    skillsAssessment: 'Básico',
    skillGapAnalysis: 'Básico',
    candidateEvaluation: 'Básica',
    analyticsReporting: 'Básico',
    recruitmentAutomation: 'Básica',
    departmentManagement: '—',
    talentPoolManagement: '—',
    integrations: '-',
    ssoPermissions: false,
    dedicatedAccountManager: '—',
    support: 'Email',
    sla: '—'
  },
  {
    id: 'growth',
    name: 'GROWTH',
    price: 799,
    companySize: '11-50',
    recruitersLimit: 5,
    activeJobsLimit: 'unlimited',
    candidatesPerJob: 10,
    aiMatching: 'Avançado',
    aiRanking: 'Avançado',
    skillsAssessment: 'Avançado',
    skillGapAnalysis: 'Avançado',
    candidateEvaluation: 'Avançada',
    analyticsReporting: 'Avançado',
    recruitmentAutomation: 'Básica',
    departmentManagement: '—',
    talentPoolManagement: '—',
    integrations: '—',
    ssoPermissions: false,
    dedicatedAccountManager: '—',
    support: 'Prioritário',
    sla: '—'
  },
  {
    id: 'volume',
    name: 'VOLUME',
    price: 1999,
    companySize: '51-200',
    recruitersLimit: 15,
    activeJobsLimit: 'unlimited',
    candidatesPerJob: 15,
    aiMatching: 'Avançado',
    aiRanking: 'Avançado',
    skillsAssessment: 'Aprofundado',
    skillGapAnalysis: 'Avançado',
    candidateEvaluation: 'Aprofundada',
    analyticsReporting: 'Avançado',
    recruitmentAutomation: 'Avançada',
    departmentManagement: 'Múltiplos',
    talentPoolManagement: 'Incluído',
    integrations: 'Básicas',
    ssoPermissions: false,
    dedicatedAccountManager: '—',
    support: 'Prioritário',
    sla: '—'
  },
  {
    id: 'business',
    name: 'BUSINESS',
    price: 3999,
    recommended: true,
    companySize: '201-500',
    recruitersLimit: 30,
    activeJobsLimit: 'unlimited',
    candidatesPerJob: 20,
    aiMatching: 'Avançado',
    aiRanking: 'Avançado',
    skillsAssessment: 'Aprofundado',
    skillGapAnalysis: 'Avançado',
    candidateEvaluation: 'Aprofundada',
    analyticsReporting: 'Avançado',
    recruitmentAutomation: 'Avançada',
    departmentManagement: 'Avançada',
    talentPoolManagement: 'Avançado',
    integrations: 'Avançadas',
    ssoPermissions: false,
    dedicatedAccountManager: 'Incluído',
    support: 'Dedicado',
    sla: '—'
  },
  {
    id: 'enterprise',
    name: 'ENTERPRISE',
    price: 6999,
    companySize: '501-1.000',
    recruitersLimit: 60,
    activeJobsLimit: 'unlimited',
    candidatesPerJob: 25,
    aiMatching: 'Personalizado',
    aiRanking: 'Enterprise',
    skillsAssessment: 'Avançado',
    skillGapAnalysis: 'Preditivo',
    candidateEvaluation: 'Enterprise',
    analyticsReporting: 'Executivo',
    recruitmentAutomation: 'Avançada',
    departmentManagement: 'Avançada',
    talentPoolManagement: 'Global',
    integrations: 'API',
    ssoPermissions: true,
    dedicatedAccountManager: 'Dedicado',
    support: 'Enterprise',
    sla: '99,9%'
  },
  {
    id: 'enterprise-plus',
    name: 'ENTERPRISE PLUS',
    price: 9999,
    companySize: '1.001-5.000',
    recruitersLimit: 100,
    activeJobsLimit: 'unlimited',
    candidatesPerJob: 30,
    aiMatching: 'Personalizado',
    aiRanking: 'Strategic',
    skillsAssessment: 'Personalizado',
    skillGapAnalysis: 'Estratégico',
    candidateEvaluation: 'Personalizada',
    analyticsReporting: 'Personalizado',
    recruitmentAutomation: 'Personalizada',
    departmentManagement: 'Multinacional',
    talentPoolManagement: 'Global avançado',
    integrations: 'API personalizada',
    ssoPermissions: true,
    dedicatedAccountManager: 'Estratégico',
    support: '24/7',
    sla: 'Personalizado'
  }
];

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const supabase =
  supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : null;

export function getPlanById(planId?: string | null): B2BPlanConfig {
  return B2B_PLANS.find((p) => p.id === planId) || B2B_PLANS[0];
}

export function formatPlanPrice(price: number, currency: CurrencyCode): string {
  const symbol = currency === 'USD' ? '$' : '€';
  return `${symbol}${price.toLocaleString('en-US')}`;
}

export function generateInvoiceNumber(prefix: 'INV-B2B' | 'INV-CND'): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${y}${m}${d}-${rand}`;
}

// Algoritmo de Luhn para impedir números de cartão fictícios
export function isValidLuhnCardNumber(raw: string): boolean {
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  if (/^(\d)\1+$/.test(digits)) return false;

  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = parseInt(digits.charAt(i), 10);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

export function isValidCardExpiry(expiry: string): boolean {
  const match = expiry.trim().match(/^(0[1-9]|1[0-2])\/(\d{2})$/);
  if (!match) return false;
  const month = parseInt(match[1], 10);
  const year = 2000 + parseInt(match[2], 10);
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  return year > currentYear || (year === currentYear && month >= currentMonth);
}

export interface PaymentValidationInput {
  method: PaymentMethodId;
  cardHolder?: string;
  cardNumber?: string;
  cardExpiry?: string;
  cardCvv?: string;
  transferRef?: string;
  proofFile?: File | null;
  walletEmail?: string;
  isPt?: boolean;
}

export function validatePaymentInputs(input: PaymentValidationInput): string | null {
  const pt = Boolean(input.isPt);

  if (input.method === 'card') {
    const holder = (input.cardHolder || '').trim();
    if (holder.length < 4 || !holder.includes(' ') || /\d/.test(holder)) {
      return pt
        ? 'Introduza o nome completo real do titular do cartão (nome e apelido, sem números).'
        : 'Enter the real full name of the cardholder (first and last name, no digits).';
    }
    if (!isValidLuhnCardNumber(input.cardNumber || '')) {
      return pt
        ? 'Número de cartão inválido (reprovado na validação bancária Luhn).'
        : 'Invalid card number (failed Luhn check).';
    }
    if (!isValidCardExpiry(input.cardExpiry || '')) {
      return pt
        ? 'Data de validade inválida ou cartão expirado (use MM/AA).'
        : 'Invalid or expired card date (use MM/YY).';
    }
    if (!/^\d{3,4}$/.test((input.cardCvv || '').trim())) {
      return pt ? 'O código CVV deve ter 3 ou 4 dígitos.' : 'CVV must be 3 or 4 digits.';
    }
    return null;
  }

  if (input.method === 'bank_transfer') {
    const ref = (input.transferRef || '').trim();
    if (ref.length < 6 || /^(\w)\1+$/.test(ref)) {
      return pt
        ? 'Introduza uma referência bancária real válida (mínimo 6 caracteres).'
        : 'Enter a valid bank transfer reference (at least 6 characters).';
    }
    if (!input.proofFile) {
      return pt
        ? 'Anexe obrigatoriamente o comprovativo oficial da transferência (PDF, PNG ou JPG).'
        : 'Please attach the official bank transfer receipt (PDF, PNG, or JPG).';
    }
    return null;
  }

  const email = (input.walletEmail || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return pt
      ? 'Introduza o endereço de e-mail real associado à sua carteira Apple Pay / Google Pay.'
      : 'Enter the real email address linked to your Apple Pay / Google Pay wallet.';
  }
  return null;
}

async function loadImageAsDataUrl(
  src: string
): Promise<{ dataUrl: string; format: 'PNG' | 'JPEG' } | null> {
  try {
    const response = await fetch(src, { cache: 'no-store' });
    if (!response.ok) return null;

    const blob = await response.blob();
    const format: 'PNG' | 'JPEG' =
      blob.type.includes('jpeg') || blob.type.includes('jpg') ? 'JPEG' : 'PNG';

    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          resolve({ dataUrl: reader.result, format });
        } else {
          resolve(null);
        }
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export async function downloadInvoiceAsPdf(invoice: SubscriptionInvoiceRecord) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const symbol = invoice.currency === 'USD' ? '$' : '€';
  const isPaid = invoice.payment_status === 'paid';
  const cleanPaymentDetail = (invoice.payment_detail_masked || '-').replace(
    /\$\(([^)]+)\)/g,
    '($1)'
  );

  // Cabeçalho
  doc.setFillColor(26, 13, 51);
  doc.rect(0, 0, 595, 95, 'F');

  // Logotipo original da SkillGap (web/public/images/logo-icon.png)
  const logoAsset = await loadImageAsDataUrl('/images/logo-icon.png');
  let textStartX = 44;

  if (logoAsset) {
    doc.addImage(logoAsset.dataUrl, logoAsset.format, 44, 29, 38, 38);
    textStartX = 94;
  }

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('SKILLGAP', textStartX, 44);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('OFFICIAL SUBSCRIPTION INVOICE & PAYMENT RECEIPT', textStartX, 64);

  // Badge de Estado
  doc.setFillColor(isPaid ? 16 : 180, isPaid ? 185 : 83, isPaid ? 129 : 9);
  doc.roundedRect(390, 32, 160, 26, 6, 6, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(isPaid ? 'PAID / CONFIRMED' : 'PENDING VERIFICATION', 470, 48, { align: 'center' });

  // Metadados da fatura
  doc.setTextColor(30, 30, 40);
  let y = 135;
  const rows: [string, string][] = [
    ['Invoice Number', invoice.invoice_number],
    ['Issue Date', new Date(invoice.created_at).toLocaleString()],
    ['Account Type', invoice.account_type === 'company' ? 'Company (B2B)' : 'Candidate'],
    ['Subscription Plan', `${invoice.plan_name} (${invoice.plan_code})`],
    [
      'Amount',
      `${symbol}${Number(invoice.amount).toLocaleString('en-US', {
        minimumFractionDigits: 2
      })} ${invoice.currency}`
    ],
    ['Payment Method', invoice.payment_method.toUpperCase()],
    [
      'Payment Status',
      isPaid ? 'Confirmed' : 'Pending Payment Verification (Inactive until confirmed)'
    ],
    ['Holder / Reference', invoice.holder_or_reference || '-'],
    ['Payment Detail', cleanPaymentDetail],
    ['Proof Attachment', invoice.proof_file_name || '-'],
    ['Gateway Transaction ID', invoice.gateway_reference || 'AWAITING_GATEWAY_CONFIRMATION']
  ];

  rows.forEach(([label, val]) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(90, 90, 110);
    doc.text(label, 44, y);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(20, 20, 30);
    doc.text(String(val), 220, y);

    doc.setDrawColor(235, 235, 242);
    doc.line(44, y + 8, 551, y + 8);
    y += 28;
  });

  // Nota de segurança e autenticidade
  y += 14;
  doc.setFillColor(245, 243, 255);
  doc.roundedRect(44, y, 507, 64, 6, 6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(91, 33, 182);
  doc.text('SUBSCRIPTION ACTIVATION & VERIFICATION POLICY', 58, y + 20);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(60, 60, 75);
  doc.text(
    'Paid plans remain in PENDING state until real payment confirmation is received from the bank or payment gateway.',
    58,
    y + 38,
    { maxWidth: 480 }
  );

  doc.save(`${invoice.invoice_number}.pdf`);
}

export async function fetchActiveCompanySubscription(companyId?: string): Promise<{
  plan: B2BPlanConfig;
  currency: CurrencyCode;
  status: string;
}> {
  if (!supabase) {
    return { plan: B2B_PLANS[0], currency: 'EUR', status: 'active' };
  }

  const query = supabase
    .from('company_subscriptions')
    .select('plan_id, currency, status')
    .eq('status', 'active')
    .order('updated_at', { ascending: false })
    .limit(1);

  const { data } = companyId ? await query.eq('company_id', companyId) : await query;
  const row = data?.[0];

  return {
    plan: getPlanById(row?.plan_id),
    currency: row?.currency === 'USD' ? 'USD' : 'EUR',
    status: row?.status || 'active'
  };
}