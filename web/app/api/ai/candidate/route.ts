import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const GEMINI_MODELS = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];

async function callRealLLM(systemPrompt: string, userPrompt: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Missing GEMINI_API_KEY in server environment');
  }

  let lastError = 'LLM request failed';

  for (const model of GEMINI_MODELS) {
    const maxAttempts = model === 'gemini-3.8-flash' ? 2 : 1;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);

      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemPrompt }] },
              contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
              generationConfig: {
                temperature: 0.4,
                maxOutputTokens: 900
              }
            })
          }
        );

        clearTimeout(timeout);

        if (res.ok) {
          const json = await res.json();
          const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (!text) {
            lastError = 'Empty response from LLM';
            continue;
          }
          return text.trim();
        }

        const errText = await res.text();
        lastError = `LLM request failed (${res.status}): ${errText.slice(0, 200)}`;

        if (res.status === 503 || res.status === 429) {
          await new Promise((r) => setTimeout(r, 400));
          continue;
        }
        break;
      } catch (err: any) {
        clearTimeout(timeout);
        lastError = err?.name === 'AbortError' ? 'LLM request timed out' : (err?.message || 'Network error calling LLM');
      }
    }
  }

  throw new Error(lastError);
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

    const { prompt, lang = 'en' } = body || {};
    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 });
    }

    const [profileRes, skillsRes, expRes, eduRes] = await Promise.all([
      supabaseUser.from('individual_profiles').select('full_name,headline,location,summary').eq('user_id', user.id).maybeSingle(),
      supabaseUser.from('candidate_skills').select('name,category,level_label').eq('user_id', user.id),
      supabaseUser.from('candidate_experience').select('role_title,organization,period').eq('user_id', user.id),
      supabaseUser.from('candidate_education').select('title,institution,status').eq('user_id', user.id)
    ]);

    const contextPayload = {
      profile: profileRes.data || null,
      skills: skillsRes.data || [],
      experience: expRes.data || [],
      education: eduRes.data || []
    };

    const systemPrompt = `You are SkillGap AI Career Assistant.
Detect the exact language of the user's message and ALWAYS reply in that same language (for example, Portuguese for Portuguese, Arabic for Arabic, French for French). Only fall back to "${lang}" if the language cannot be determined.
Be concise, structured, and practical. Ground guidance strictly in the candidate's real Supabase profile data below without inventing facts.
Candidate Data: ${JSON.stringify(contextPayload)}`;

    const { data: savedUserMsg, error: userInsertErr } = await supabaseUser
      .from('candidate_ai_messages')
      .insert({
        user_id: user.id,
        sender: 'user',
        content: prompt.trim(),
        lang
      })
      .select()
      .single();

    if (userInsertErr) {
      return NextResponse.json({ error: userInsertErr.message }, { status: 500 });
    }

    const aiReplyText = await callRealLLM(systemPrompt, prompt.trim());

    const { data: savedAiMsg, error: aiInsertErr } = await supabaseUser
      .from('candidate_ai_messages')
      .insert({
        user_id: user.id,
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
      { error: err?.message || 'Internal AI error' },
      { status: 500 }
    );
  }
}