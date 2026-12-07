import { NextRequest, NextResponse } from 'next/server';

type AccountType = 'candidate' | 'company';

const DODO_PRODUCT_MAP: Record<AccountType, Record<string, string>> = {
  candidate: {
    normal: 'pdt_0NtYdlVrwGlqevr8dxBcT',
    advanced: 'pdt_0NtYe7s6o8KXJfaNyHrxi'
  },
  company: {
    solo_b2b: 'pdt_0NtW00Kf8ulAFuP6tgAB5',
    starter: 'pdt_0NtVvmCNSfYWdS6aO7xhP',
    growth: 'pdt_0NtVwA95J4JBZit9S5sFY',
    volume: 'pdt_0NtVwXIpgGnuROaZp3jlZ'
  }
};

function resolveDodoBaseUrl(apiKey: string): string {
  const explicitEnv = String(process.env.DODO_PAYMENTS_ENVIRONMENT || '').toLowerCase().trim();
  if (explicitEnv === 'live' || explicitEnv === 'live_mode' || explicitEnv === 'production') {
    return 'https://live.dodopayments.com';
  }
  if (explicitEnv === 'test' || explicitEnv === 'test_mode') {
    return 'https://test.dodopayments.com';
  }
  if (apiKey.startsWith('test_') || apiKey.includes('_test_')) {
    return 'https://test.dodopayments.com';
  }
  return 'https://live.dodopayments.com';
}

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.DODO_PAYMENTS_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'DODO_PAYMENTS_API_KEY is not configured on the server' },
        { status: 500 }
      );
    }

    const body = await request.json();
    const accountType = String(body?.accountType || '').toLowerCase().trim() as AccountType;
    const planId = String(body?.planId || '').toLowerCase().trim();
    const userId = String(body?.userId || '').trim();
    const invoiceNumber = String(body?.invoiceNumber || '').trim();
    const customerEmail = String(body?.customerEmail || '').trim();
    const customerName = String(body?.customerName || '').trim();

    if (accountType !== 'candidate' && accountType !== 'company') {
      return NextResponse.json({ error: 'Invalid accountType' }, { status: 400 });
    }

    const productId = DODO_PRODUCT_MAP[accountType]?.[planId];
    if (!productId) {
      return NextResponse.json(
        { error: `No Dodo Product ID configured for ${accountType}:${planId}` },
        { status: 400 }
      );
    }

    if (!userId) {
      return NextResponse.json({ error: 'Missing userId' }, { status: 400 });
    }

    const origin =
      request.headers.get('origin') ||
      process.env.NEXT_PUBLIC_SITE_URL ||
      'https://www.skillgap.ink';

    const returnPath =
      accountType === 'company' ? '/dashboard/business/subscription' : '/dashboard/subscription';
    const returnUrl = `${origin}${returnPath}?payment=returned&invoice=${encodeURIComponent(invoiceNumber)}`;

    const baseUrl = resolveDodoBaseUrl(apiKey);

    const checkoutPayload: Record<string, any> = {
      product_cart: [
        {
          product_id: productId,
          quantity: 1
        }
      ],
      return_url: returnUrl,
      metadata: {
        user_id: userId,
        account_type: accountType,
        plan_id: planId,
        invoice_number: invoiceNumber,
        product_id: productId
      }
    };

    if (customerEmail) {
      checkoutPayload.customer = {
        email: customerEmail,
        ...(customerName ? { name: customerName } : {})
      };
    }

    const dodoResponse = await fetch(`${baseUrl}/checkouts`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(checkoutPayload)
    });

    const dodoData = await dodoResponse.json().catch(() => ({}));

    if (!dodoResponse.ok) {
      return NextResponse.json(
        {
          error:
            dodoData?.message ||
            dodoData?.error ||
            `Dodo Payments checkout error (${dodoResponse.status})`
        },
        { status: dodoResponse.status }
      );
    }

    const checkoutUrl = dodoData?.checkout_url || dodoData?.url || dodoData?.payment_link;
    const sessionId = dodoData?.session_id || dodoData?.id || dodoData?.payment_id || null;

    if (!checkoutUrl) {
      return NextResponse.json(
        { error: 'Dodo Payments did not return a checkout_url' },
        { status: 502 }
      );
    }

    return NextResponse.json({
      checkoutUrl,
      sessionId,
      productId
    });
  } catch (err: any) {
    console.error('Dodo checkout error:', err);
    return NextResponse.json(
      { error: err?.message || 'Failed to create Dodo checkout session' },
      { status: 500 }
    );
  }
}