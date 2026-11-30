import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const GEMINI_MODELS = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];
const GROQ_MODELS = ['openai/gpt-oss-120b', 'openai/gpt-oss-20b'];

function cleanPlainText(text: string): string {
  return text
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*\n]+)\*/g, '$1')
    .replace(/^\s*\*\s+/gm, '- ')
    .trim();
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 8000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function callGeminiChat(
  apiKey: string,
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  let lastError = 'Gemini business chat failed';

  for (const model of GEMINI_MODELS) {
    const res = await fetchWithTimeout(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 900
          }
        })
      },
      8000
    );

    if (res.ok) {
      const json = await res.json();
      const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (text) return text.trim();
      lastError = 'Empty response from Gemini';
      continue;
    }

    const errText = await res.text();
    lastError = `Gemini (${res.status}): ${errText.slice(0, 180)}`;
    if (res.status === 503 || res.status === 429 || res.status === 404) continue;
    throw new Error(lastError);
  }

  throw new Error(lastError);
}

async function callGroqChat(
  apiKey: string,
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  let lastError = 'Groq business chat failed';

  for (const model of GROQ_MODELS) {
    const res = await fetchWithTimeout(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model,
          temperature: 0.4,
          max_tokens: 900,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ]
        })
      },
      8000
    );

    if (res.ok) {
      const json = await res.json();
      const text = json?.choices?.[0]?.message?.content;
      if (typeof text === 'string' && text.trim()) return text.trim();
      lastError = 'Empty response from Groq';
      continue;
    }

    const errText = await res.text();
    lastError = `Groq (${res.status}): ${errText.slice(0, 180)}`;
    if (res.status === 503 || res.status === 429 || res.status === 404 || res.status === 400) continue;
    throw new Error(lastError);
  }

  throw new Error(lastError);
}

async function callRealChatLLM(systemPrompt: string, userPrompt: string): Promise<string> {
  const groqKey = process.env.GROQ_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;

  if (!groqKey && !geminiKey) {
    throw new Error('No AI API key configured in server environment');
  }

  const errors: string[] = [];

  if (groqKey) {
    try {
      const text = await callGroqChat(groqKey, systemPrompt, userPrompt);
      return cleanPlainText(text);
    } catch (err: any) {
      errors.push(err?.message || 'Groq error');
    }
  }

  if (geminiKey) {
    try {
      const text = await callGeminiChat(geminiKey, systemPrompt, userPrompt);
      return cleanPlainText(text);
    } catch (err: any) {
      errors.push(err?.message || 'Gemini error');
    }
  }

  throw new Error(`Business chat LLM failed: ${errors.join(' | ')}`);
}

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization');
    const token = authHeader?.replace(/^Bearer\s+/i, '');
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const supabaseUser = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } }
    });

    const { data: authData, error: authErr } = await supabaseUser.auth.getUser(token);
    const user = authData?.user;
    if (authErr || !user) {
      return NextResponse.json({ error: 'Invalid session' }, { status: 401 });
    }

    let body: any;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON request body' }, { status: 400 });
    }

    const { prompt, lang = 'en', selectedJob = null, candidates = [] } = body || {};
    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 });
    }

    const systemPrompt = `You are SkillGap AI Recruiter Assistant.
Detect the exact language of the user's message and ALWAYS reply in that same language (Portuguese for Portuguese, Arabic for Arabic, French for French, Spanish for Spanish, German for German, English for English). Only fall back to "${lang}" if the language cannot be determined.
Write in clean, natural plain text without using asterisks (** or *) for bolding or bullet points. Use numbered lists (1., 2., 3.) or hyphens (-) when needed.
Provide practical hiring, candidate comparison, job description, and interview guidance grounded strictly in the provided job and candidates data.
Company Context: ${JSON.stringify({ selectedJob, candidates })}`;

    const { data: savedUserMsg, error: userInsertErr } = await supabaseUser
      .from('business_ai_messages')
      .insert({
        company_user_id: user.id,
        sender: 'user',
        content: prompt.trim(),
        lang
      })
      .select()
      .single();

    if (userInsertErr) {
      return NextResponse.json({ error: userInsertErr.message }, { status: 500 });
    }

    const aiReplyText = await callRealChatLLM(systemPrompt, prompt.trim());

    const { data: savedAiMsg, error: aiInsertErr } = await supabaseUser
      .from('business_ai_messages')
      .insert({
        company_user_id: user.id,
        sender: 'ai',
        content: aiReplyText,
        lang
      })
      .select()
      .single();

    if (aiInsertErr) {
      return NextResponse.json({ error: aiInsertErr.message }, { status: 500 });
    }

    return NextResponse.json({
      userMessage: savedUserMsg,
      aiMessage: savedAiMsg
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Internal Business Chat AI error' },
      { status: 500 }
    );
  }
}