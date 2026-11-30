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

function cleanEvaluationObject(rawObj: any) {
  const summary = typeof rawObj?.summary === 'string' ? cleanPlainText(rawObj.summary) : '';
  const evaluations = Array.isArray(rawObj?.evaluations)
    ? rawObj.evaluations.map((item: any) => ({
        candidateId: String(item?.candidateId ?? ''),
        score: Number(item?.score ?? 0),
        matched: Array.isArray(item?.matched)
          ? item.matched.map((s: any) => cleanPlainText(String(s)))
          : [],
        gaps: Array.isArray(item?.gaps)
          ? item.gaps.map((s: any) => cleanPlainText(String(s)))
          : [],
        recommendation:
          typeof item?.recommendation === 'string'
            ? cleanPlainText(item.recommendation)
            : ''
      }))
    : [];

  return { summary, evaluations };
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

async function callGeminiBusiness(
  apiKey: string,
  systemPrompt: string,
  userPrompt: string
) {
  let lastError = 'Gemini business request failed';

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
            temperature: 0.3,
            maxOutputTokens: 1200,
            responseMimeType: 'application/json'
          }
        })
      },
      8000
    );

    if (res.ok) {
      const json = await res.json();
      const raw = json?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!raw) {
        lastError = 'Empty AI evaluation response from Gemini';
        continue;
      }
      return cleanEvaluationObject(JSON.parse(raw));
    }

    const errText = await res.text();
    lastError = `Gemini (${res.status}): ${errText.slice(0, 180)}`;

    if (res.status === 503 || res.status === 429 || res.status === 404) {
      continue;
    }
    throw new Error(lastError);
  }

  throw new Error(lastError);
}

async function callGroqBusiness(
  apiKey: string,
  systemPrompt: string,
  userPrompt: string
) {
  let lastError = 'Groq business request failed';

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
          temperature: 0.3,
          max_tokens: 1200,
          response_format: { type: 'json_object' },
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
      const raw = json?.choices?.[0]?.message?.content;
      if (typeof raw !== 'string' || !raw.trim()) {
        lastError = 'Empty AI evaluation response from Groq';
        continue;
      }
      return cleanEvaluationObject(JSON.parse(raw));
    }

    const errText = await res.text();
    lastError = `Groq (${res.status}): ${errText.slice(0, 180)}`;

    if (res.status === 503 || res.status === 429 || res.status === 404 || res.status === 400) {
      continue;
    }
    throw new Error(lastError);
  }

  throw new Error(lastError);
}

async function callRealBusinessLLM(systemPrompt: string, userPrompt: string) {
  const groqKey = process.env.GROQ_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;

  if (!groqKey && !geminiKey) {
    throw new Error('No AI API key configured in server environment');
  }

  const errors: string[] = [];

  if (groqKey) {
    try {
      return await callGroqBusiness(groqKey, systemPrompt, userPrompt);
    } catch (err: any) {
      errors.push(err?.message || 'Groq error');
    }
  }

  if (geminiKey) {
    try {
      return await callGeminiBusiness(geminiKey, systemPrompt, userPrompt);
    } catch (err: any) {
      errors.push(err?.message || 'Gemini error');
    }
  }

  throw new Error(`Business LLM request failed: ${errors.join(' | ')}`);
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

    const { job, candidates, lang = 'en' } = body || {};
    if (!job || !Array.isArray(candidates)) {
      return NextResponse.json({ error: 'Job and candidates are required' }, { status: 400 });
    }

    const systemPrompt = `You are SkillGap AI Talent Evaluator for recruiters. Respond in language code "${lang}".
Do not use asterisks (** or *) in any text fields.
Return ONLY a valid JSON object with this exact structure:
{
  "summary": "concise executive summary for the recruiter",
  "evaluations": [
    {
      "candidateId": "string",
      "score": 0,
      "matched": ["skill"],
      "gaps": ["skill"],
      "recommendation": "short recruiter note based strictly on provided candidate data"
    }
  ]
}`;

    const aiResult = await callRealBusinessLLM(
      systemPrompt,
      JSON.stringify({ job, candidates })
    );

    const { data: savedEval, error: saveErr } = await supabaseUser
      .from('business_ai_evaluations')
      .insert({
        company_user_id: user.id,
        job_id: String(job.id),
        job_title: String(job.title || ''),
        summary: aiResult.summary,
        evaluations: aiResult.evaluations,
        lang
      })
      .select()
      .single();

    if (saveErr) {
      return NextResponse.json({ error: saveErr.message }, { status: 500 });
    }

    return NextResponse.json({ evaluationRecord: savedEval });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Internal Business AI error' },
      { status: 500 }
    );
  }
}