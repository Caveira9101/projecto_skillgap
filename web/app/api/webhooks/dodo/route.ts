import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type AccountType = 'candidate' | 'company';
type NormalizedOutcome = 'approved' | 'failed' | 'canceled_or_refunded' | 'ignored';

interface WebhookMetadata {
  userId?: string;
  accountType?: AccountType;
  invoiceNumber?: string;
  planId?: string;
  customerEmail?: string;
}

function getSupabaseAdmin(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !serviceKey) {
    throw new Error('Missing Supabase environment variables on server');
  }

  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
}

function verifyStandardWebhookSignature(
  rawBody: string,
  headers: Headers,
  secret: string
): boolean {
  const msgId = headers.get('webhook-id') || headers.get('svix-id');
  const timestamp = headers.get('webhook-timestamp') || headers.get('svix-timestamp');
  const signatureHeader = headers.get('webhook-signature') || headers.get('svix-signature');

  if (!msgId || !timestamp || !signatureHeader || !secret) {
    return false;
  }

  const tsSeconds = Number(timestamp);
  if (!Number.isFinite(tsSeconds)) {
    return false;
  }

  // Tolerância de 5 minutos para prevenir replay attacks
  const nowSeconds = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSeconds - tsSeconds) > 300) {
    return false;
  }

  const cleanSecret = secret.startsWith('whsec_') ? secret.slice('whsec_'.length) : secret;
  const keyBytes = Buffer.from(cleanSecret, 'base64');
  const signedPayload = `${msgId}.${timestamp}.${rawBody}`;
  const expectedSig = crypto
    .createHmac('sha256', keyBytes)
    .update(signedPayload)
    .digest('base64');

  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  const candidates = signatureHeader.split(/\s+/);

  for (const part of candidates) {
    const [version, sig] = part.split(',');
    if (version !== 'v1' || !sig) continue;

    const sigBuf = Buffer.from(sig, 'utf8');
    if (sigBuf.length === expectedBuf.length && crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return true;
    }
  }

  return false;
}

function classifyEvent(eventType: string): NormalizedOutcome {
  const normalized = String(eventType || '').toLowerCase().trim();

  if (
    normalized === 'payment.succeeded' ||
    normalized === 'invoice.paid' ||
    normalized === 'subscription.active' ||
    normalized === 'subscription.renewed' ||
    normalized === 'dunning.recovered'
  ) {
    return 'approved';
  }

  if (
    normalized === 'payment.failed' ||
    normalized === 'invoice.payment_failed' ||
    normalized === 'subscription.failed' ||
    normalized === 'subscription.on_hold' ||
    normalized === 'subscription.past_due'
  ) {
    return 'failed';
  }

  if (
    normalized === 'payment.cancelled' ||
    normalized === 'payment.canceled' ||
    normalized === 'subscription.cancelled' ||
    normalized === 'subscription.canceled' ||
    normalized === 'subscription.expired' ||
    normalized === 'refund.succeeded' ||
    normalized === 'refund.created' ||
    normalized === 'dispute.accepted' ||
    normalized === 'invoice.voided'
  ) {
    return 'canceled_or_refunded';
  }

  return 'ignored';
}

function extractMetadata(payload: Record<string, any>): WebhookMetadata {
  const data = payload?.data && typeof payload.data === 'object' ? payload.data : payload;
  const meta =
    (data?.metadata && typeof data.metadata === 'object' && data.metadata) ||
    (payload?.metadata && typeof payload.metadata === 'object' && payload.metadata) ||
    {};

  const rawAccountType = String(
    meta.account_type ||
      meta.accountType ||
      data.account_type ||
      meta.role ||
      ''
  )
    .toLowerCase()
    .trim();

  let accountType: AccountType | undefined;
  if (rawAccountType === 'company' || rawAccountType === 'business' || rawAccountType === 'b2b') {
    accountType = 'company';
  } else if (rawAccountType === 'candidate' || rawAccountType === 'personal' || rawAccountType === 'b2c') {
    accountType = 'candidate';
  }

  const userId =
    meta.user_id ||
    meta.userId ||
    data.user_id ||
    data.customer?.metadata?.user_id ||
    undefined;

  const invoiceNumber =
    meta.invoice_number ||
    meta.invoiceNumber ||
    data.invoice_number ||
    data.invoice_id ||
    undefined;

  const planId =
    meta.plan_id ||
    meta.planId ||
    meta.plan_code ||
    data.plan_id ||
    data.product_id ||
    undefined;

  const customerEmail =
    data.customer?.email ||
    meta.customer_email ||
    meta.email ||
    undefined;

  return {
    userId: userId ? String(userId) : undefined,
    accountType,
    invoiceNumber: invoiceNumber ? String(invoiceNumber) : undefined,
    planId: planId ? String(planId) : undefined,
    customerEmail: customerEmail ? String(customerEmail) : undefined
  };
}

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const webhookSecret = process.env.DODO_PAYMENTS_WEBHOOK_KEY;

    if (!webhookSecret) {
      return NextResponse.json(
        { error: 'Webhook secret not configured' },
        { status: 500 }
      );
    }

    const isValid = verifyStandardWebhookSignature(rawBody, request.headers, webhookSecret);
    if (!isValid) {
      return NextResponse.json(
        { error: 'Invalid webhook signature' },
        { status: 401 }
      );
    }

    const payload = JSON.parse(rawBody) as Record<string, any>;
    const eventType = String(payload?.type || payload?.event_type || '');
    const outcome = classifyEvent(eventType);

    if (outcome === 'ignored') {
      return NextResponse.json({ received: true, ignored: true, eventType });
    }

    const supabase = getSupabaseAdmin();
    const meta = extractMetadata(payload);
    const data = payload?.data && typeof payload.data === 'object' ? payload.data : payload;
    const gatewayRef = String(
      data?.payment_id || data?.subscription_id || data?.id || payload?.id || ''
    ).trim();

    let resolvedUserId = meta.userId;
    let resolvedAccountType = meta.accountType;
    let resolvedPlanId = meta.planId;
    let invoiceRecord: Record<string, any> | null = null;

    // 1. Localizar fatura correspondente em subscription_invoices
    if (meta.invoiceNumber) {
      const { data: invByNum } = await supabase
        .from('subscription_invoices')
        .select('*')
        .eq('invoice_number', meta.invoiceNumber)
        .maybeSingle();
      if (invByNum) {
        invoiceRecord = invByNum;
      }
    }

    if (!invoiceRecord && gatewayRef) {
      const { data: invByRef } = await supabase
        .from('subscription_invoices')
        .select('*')
        .eq('gateway_reference', gatewayRef)
        .maybeSingle();
      if (invByRef) {
        invoiceRecord = invByRef;
      }
    }

    if (!invoiceRecord && resolvedUserId) {
      let query = supabase
        .from('subscription_invoices')
        .select('*')
        .eq('user_id', resolvedUserId)
        .order('created_at', { ascending: false })
        .limit(1);

      if (resolvedAccountType) {
        query = query.eq('account_type', resolvedAccountType);
      }

      const { data: latestInvList } = await query;
      if (latestInvList && latestInvList.length > 0) {
        invoiceRecord = latestInvList[0];
      }
    }

    if (invoiceRecord) {
      resolvedUserId = resolvedUserId || String(invoiceRecord.user_id || '');
      if (!resolvedAccountType && (invoiceRecord.account_type === 'candidate' || invoiceRecord.account_type === 'company')) {
        resolvedAccountType = invoiceRecord.account_type;
      }
      resolvedPlanId = resolvedPlanId || String(invoiceRecord.plan_code || '');
    }

    // 2. Mapear estado da fatura e da subscrição conforme o evento
    const invoiceStatus =
      outcome === 'approved'
        ? 'paid'
        : outcome === 'failed'
        ? 'failed'
        : 'canceled';

    const subscriptionStatus =
      outcome === 'approved'
        ? 'active'
        : outcome === 'failed'
        ? 'pending'
        : 'canceled';

    const nowIso = new Date().toISOString();

    if (invoiceRecord?.id) {
      await supabase
        .from('subscription_invoices')
        .update({
          payment_status: invoiceStatus,
          gateway_reference: gatewayRef || invoiceRecord.gateway_reference || null
        })
        .eq('id', invoiceRecord.id);
    }

    // 3. Atualizar candidate_subscriptions ou company_subscriptions
    if (resolvedUserId) {
      if (!resolvedAccountType) {
        const { data: companySub } = await supabase
          .from('company_subscriptions')
          .select('user_id')
          .eq('user_id', resolvedUserId)
          .maybeSingle();

        resolvedAccountType = companySub ? 'company' : 'candidate';
      }

      const targetTable =
        resolvedAccountType === 'company' ? 'company_subscriptions' : 'candidate_subscriptions';

      const subscriptionUpdate: Record<string, any> = {
        status: subscriptionStatus,
        updated_at: nowIso
      };

      if (resolvedPlanId) {
        subscriptionUpdate.plan_id = resolvedPlanId;
      }

      const { data: updatedRows, error: updateError } = await supabase
        .from(targetTable)
        .update(subscriptionUpdate)
        .eq('user_id', resolvedUserId)
        .select();

      if (updateError) {
        throw updateError;
      }

      if (!updatedRows || updatedRows.length === 0) {
        await supabase.from(targetTable).upsert({
          user_id: resolvedUserId,
          plan_id: resolvedPlanId || (resolvedAccountType === 'company' ? 'starter' : 'free'),
          currency: 'EUR',
          status: subscriptionStatus,
          updated_at: nowIso
        });
      }
    }

    return NextResponse.json({
      received: true,
      eventType,
      outcome,
      userId: resolvedUserId || null,
      accountType: resolvedAccountType || null,
      invoiceNumber: invoiceRecord?.invoice_number || meta.invoiceNumber || null
    });
  } catch (err: any) {
    console.error('Dodo webhook error:', err);
    return NextResponse.json(
      { error: err?.message || 'Webhook processing failed' },
      { status: 500 }
    );
  }
}