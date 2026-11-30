'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Sparkles,
  Briefcase,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  MessageSquare,
  Send,
  User
} from 'lucide-react';
import { supabase, type LangCode } from '@/lib/business-supabase';
import { useBusinessDashboardLang } from '../layout';

interface AiJobItem {
  id: string;
  title: string;
  required_skills: string[] | null;
}

interface AiCandidateItem {
  id: string;
  full_name: string;
  role: string;
  location: string;
  skills: string[] | null;
}

interface EvaluatedCandidateRow extends AiCandidateItem {
  matched: string[];
  gaps: string[];
  score: number;
  recommendation?: string;
}

interface BusinessChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
}

const AI_PAGE_COPY: Record<
  LangCode,
  {
    pill: string;
    title: string;
    subtitle: string;
    planDepthLabel: string;
    selectJobLabel: string;
    runAiBtn: string;
    runningAiBtn: string;
    noJobsState: string;
    noCandidatesState: string;
    capLabel: string;
    matchedLabel: string;
    gapLabel: string;
    matchScoreLabel: string;
    aiError: string;
    chatTitle: string;
    chatSubtitle: string;
    chatWelcome: string;
    chatPlaceholder: string;
    chatSendBtn: string;
    chatSendingBtn: string;
    chatQuick1: string;
    chatQuick2: string;
    chatQuick3: string;
    chatError: string;
  }
> = {
  en: {
    pill: 'SKILLGAP AI ASSISTANT',
    title: 'SkillGap AI Evaluation',
    subtitle: 'Real AI evaluation of skill overlap and skill gaps stored in Supabase.',
    planDepthLabel: 'SkillGap Analysis Tier:',
    selectJobLabel: 'Target Job Position',
    runAiBtn: 'Run AI Evaluation & Save',
    runningAiBtn: 'Evaluating with AI...',
    noJobsState: 'No job positions found in Supabase.',
    noCandidatesState: 'No candidates found in Supabase.',
    capLabel: 'Shown candidates capped by active plan:',
    matchedLabel: 'Matched Skills',
    gapLabel: 'Skill Gaps',
    matchScoreLabel: 'Match',
    aiError: 'Could not run AI evaluation. Check API key and Supabase table.',
    chatTitle: 'Chat with SkillGap AI',
    chatSubtitle: 'Ask questions about candidates, interview questions, or job requirements stored in Supabase.',
    chatWelcome: 'Hello! I am your SkillGap AI hiring assistant. Ask me how to compare candidates or structure interviews for your open roles.',
    chatPlaceholder: 'Ask SkillGap AI about hiring or candidates...',
    chatSendBtn: 'Send',
    chatSendingBtn: 'Thinking...',
    chatQuick1: 'Compare the top candidates for this role',
    chatQuick2: 'Suggest interview questions for skill gaps',
    chatQuick3: 'How can I improve this job description?',
    chatError: 'Could not get an AI chat response right now. Check API key and Supabase table.'
  },
  pt: {
    pill: 'ASSISTENTE SKILLGAP AI',
    title: 'Avaliação SkillGap AI',
    subtitle: 'Avaliação real por IA de correspondência e lacunas de competências guardada no Supabase.',
    planDepthLabel: 'Nível de SkillGap Analysis:',
    selectJobLabel: 'Vaga Alvo',
    runAiBtn: 'Executar Avaliação IA & Guardar',
    runningAiBtn: 'A avaliar com IA...',
    noJobsState: 'Nenhuma vaga encontrada no Supabase.',
    noCandidatesState: 'Nenhum candidato encontrado no Supabase.',
    capLabel: 'Candidatos apresentados limitados pelo plano ativo:',
    matchedLabel: 'Competências Correspondentes',
    gapLabel: 'Lacunas (Skill Gaps)',
    matchScoreLabel: 'Compatibilidade',
    aiError: 'Não foi possível executar a avaliação IA. Verifica a chave da API e a tabela no Supabase.',
    chatTitle: 'Conversar com SkillGap AI',
    chatSubtitle: 'Faz perguntas sobre candidatos, guiões de entrevista ou requisitos de vagas guardados no Supabase.',
    chatWelcome: 'Olá! Sou o teu assistente de recrutamento SkillGap AI. Pergunta-me como comparar candidatos ou preparar entrevistas para as tuas vagas.',
    chatPlaceholder: 'Pergunta ao SkillGap AI sobre recrutamento ou candidatos...',
    chatSendBtn: 'Enviar',
    chatSendingBtn: 'A analisar...',
    chatQuick1: 'Compara os principais candidatos para esta vaga',
    chatQuick2: 'Sugere perguntas de entrevista para as lacunas',
    chatQuick3: 'Como posso melhorar a descrição desta vaga?',
    chatError: 'Não foi possível obter resposta do chat IA agora. Verifica a chave da API e a tabela no Supabase.'
  },
  es: {
    pill: 'ASISTENTE SKILLGAP AI',
    title: 'Evaluación SkillGap AI',
    subtitle: 'Evaluación real con IA de coincidencia y brechas de habilidades guardada en Supabase.',
    planDepthLabel: 'Nivel de SkillGap Analysis:',
    selectJobLabel: 'Puesto Objetivo',
    runAiBtn: 'Ejecutar Evaluación IA y Guardar',
    runningAiBtn: 'Evaluando con IA...',
    noJobsState: 'No se encontraron puestos en Supabase.',
    noCandidatesState: 'No se encontraron candidatos en Supabase.',
    capLabel: 'Candidatos mostrados limitados por el plan activo:',
    matchedLabel: 'Habilidades Coincidentes',
    gapLabel: 'Brechas (Skill Gaps)',
    matchScoreLabel: 'Compatibilidad',
    aiError: 'No se pudo ejecutar la evaluación IA. Revisa la clave de API y la tabla en Supabase.',
    chatTitle: 'Chatear con SkillGap AI',
    chatSubtitle: 'Haz preguntas sobre candidatos, entrevistas o requisitos del puesto guardados en Supabase.',
    chatWelcome: '¡Hola! Soy tu asistente de selección SkillGap AI. Pregúntame cómo comparar candidatos o preparar entrevistas.',
    chatPlaceholder: 'Pregunta a SkillGap AI sobre selección o candidatos...',
    chatSendBtn: 'Enviar',
    chatSendingBtn: 'Pensando...',
    chatQuick1: 'Compara los mejores candidatos para este puesto',
    chatQuick2: 'Sugiere preguntas de entrevista para las brechas',
    chatQuick3: '¿Cómo mejorar la descripción de este puesto?',
    chatError: 'No se pudo obtener respuesta del chat IA. Revisa la clave de API y la tabla en Supabase.'
  },
  fr: {
    pill: 'ASSISTANT SKILLGAP AI',
    title: 'Évaluation SkillGap AI',
    subtitle: 'Évaluation réelle par IA des correspondances et écarts enregistrée dans Supabase.',
    planDepthLabel: 'Niveau SkillGap Analysis :',
    selectJobLabel: 'Poste Ciblé',
    runAiBtn: 'Lancer l’Évaluation IA & Enregistrer',
    runningAiBtn: 'Évaluation IA en cours...',
    noJobsState: 'Aucun poste trouvé dans Supabase.',
    noCandidatesState: 'Aucun candidat trouvé dans Supabase.',
    capLabel: 'Candidats affichés limités par l’offre active :',
    matchedLabel: 'Compétences Validées',
    gapLabel: 'Écarts (Skill Gaps)',
    matchScoreLabel: 'Adéquation',
    aiError: 'Impossible de lancer l’évaluation IA. Vérifiez la clé API et la table Supabase.',
    chatTitle: 'Discuter avec SkillGap AI',
    chatSubtitle: 'Posez des questions sur les candidats, les entretiens ou les postes enregistrés dans Supabase.',
    chatWelcome: 'Bonjour ! Je suis votre assistant recrutement SkillGap AI. Demandez-moi comment comparer les candidats ou préparer vos entretiens.',
    chatPlaceholder: 'Posez une question à SkillGap AI sur le recrutement...',
    chatSendBtn: 'Envoyer',
    chatSendingBtn: 'Réflexion...',
    chatQuick1: 'Comparez les meilleurs candidats pour ce poste',
    chatQuick2: 'Proposez des questions d’entretien sur les écarts',
    chatQuick3: 'Comment améliorer la fiche de ce poste ?',
    chatError: 'Impossible d’obtenir une réponse du chat IA. Vérifiez la clé API et la table Supabase.'
  },
  de: {
    pill: 'SKILLGAP AI-ASSISTENT',
    title: 'SkillGap AI-Auswertung',
    subtitle: 'Echte KI-Auswertung von Skill-Matches und Skill-Gaps gespeichert in Supabase.',
    planDepthLabel: 'SkillGap Analysis-Stufe:',
    selectJobLabel: 'Zielstelle',
    runAiBtn: 'KI-Bewertung starten & speichern',
    runningAiBtn: 'KI bewertet...',
    noJobsState: 'Keine Stellenpositionen in Supabase gefunden.',
    noCandidatesState: 'Keine Kandidaten in Supabase gefunden.',
    capLabel: 'Angezeigte Kandidaten durch aktiven Tarif begrenzt:',
    matchedLabel: 'Passende Skills',
    gapLabel: 'Skill-Gaps',
    matchScoreLabel: 'Passung',
    aiError: 'KI-Bewertung fehlgeschlagen. Prüfen Sie API-Schlüssel und Supabase-Tabelle.',
    chatTitle: 'Mit SkillGap AI chatten',
    chatSubtitle: 'Stellen Sie Fragen zu Kandidaten, Interviews oder Stellenprofilen aus Supabase.',
    chatWelcome: 'Hallo! Ich bin Ihr SkillGap AI-Recruiting-Assistent. Fragen Sie mich nach Kandidatenvergleichen oder Interviewfragen.',
    chatPlaceholder: 'Fragen Sie SkillGap AI zu Recruiting oder Kandidaten...',
    chatSendBtn: 'Senden',
    chatSendingBtn: 'Denke nach...',
    chatQuick1: 'Vergleiche die besten Kandidaten für diese Stelle',
    chatQuick2: 'Schlage Interviewfragen zu Skill-Gaps vor',
    chatQuick3: 'Wie lässt sich diese Stellenbeschreibung verbessern?',
    chatError: 'Keine KI-Chat-Antwort erhalten. Prüfen Sie API-Schlüssel und Supabase-Tabelle.'
  },
  ar: {
    pill: 'مساعد SKILLGAP AI',
    title: 'تقييم SkillGap AI',
    subtitle: 'تقييم حقيقي بالذكاء الاصطناعي لتوافق المهارات وفجواتها محفوظ في Supabase.',
    planDepthLabel: 'مستوى تحليل الفجوات:',
    selectJobLabel: 'الوظيفة المستهدفة',
    runAiBtn: 'تشغيل تقييم الذكاء الاصطناعي وحفظه',
    runningAiBtn: 'جاري التقييم بالذكاء الاصطناعي...',
    noJobsState: 'لا توجد وظائف في Supabase.',
    noCandidatesState: 'لا يوجد مرشحون في Supabase.',
    capLabel: 'المرشحون المعروضون مقيدون بالباقة النشطة:',
    matchedLabel: 'المهارات المتطابقة',
    gapLabel: 'فجوات المهارات',
    matchScoreLabel: 'التوافق',
    aiError: 'تعذر تشغيل تقييم الذكاء الاصطناعي. تحقق من مفتاح API وجدول Supabase.',
    chatTitle: 'الدردشة مع SkillGap AI',
    chatSubtitle: 'اطرح أسئلة حول المرشحين أو أسئلة المقابلات أو الوظائف المحفوظة في Supabase.',
    chatWelcome: 'مرحباً! أنا مساعد التوظيف بالذكاء الاصطناعي SkillGap AI. اسألني عن مقارنة المرشحين أو إعداد المقابلات.',
    chatPlaceholder: 'اسأل SkillGap AI عن التوظيف أو المرشحين...',
    chatSendBtn: 'إرسال',
    chatSendingBtn: 'جاري التحليل...',
    chatQuick1: 'قارن بين أفضل المرشحين لهذه الوظيفة',
    chatQuick2: 'اقترح أسئلة مقابلة لفجوات المهارات',
    chatQuick3: 'كيف يمكن تحسين وصف هذه الوظيفة؟',
    chatError: 'تعذر الحصول على رد من الدردشة. تحقق من مفتاح API وجدول Supabase.'
  }
};

export default function BusinessSkillGapAiPage() {
  const { lang, activePlan } = useBusinessDashboardLang();
  const copy = AI_PAGE_COPY[lang] || AI_PAGE_COPY.en;
  const isRtl = lang === 'ar';

  const [jobs, setJobs] = useState<AiJobItem[]>([]);
  const [candidates, setCandidates] = useState<AiCandidateItem[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<string>('');
  const [aiSummary, setAiSummary] = useState<string>('');
  const [aiRows, setAiRows] = useState<EvaluatedCandidateRow[] | null>(null);
  const [runningAi, setRunningAi] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<BusinessChatMessage[]>([]);
  const [sendingChat, setSendingChat] = useState(false);
  const [chatErrorMsg, setChatErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    async function loadAiData() {
      if (!supabase) return;

      const [jobsRes, candRes] = await Promise.all([
        supabase.from('job_positions').select('id,title,required_skills'),
        supabase.from('candidates').select('id,full_name,role,location,skills')
      ]);

      const jobList = (jobsRes.data as AiJobItem[]) || [];
      const candList = (candRes.data as AiCandidateItem[]) || [];

      setJobs(jobList);
      setCandidates(candList);
      if (jobList[0]) {
        setSelectedJobId(jobList[0].id);
      }
    }

    loadAiData();
  }, []);

  const selectedJob = useMemo(
    () => jobs.find((j) => j.id === selectedJobId) || null,
    [jobs, selectedJobId]
  );

  const maxCandidates = activePlan?.candidatesPerJob ?? 5;
  const cappedCandidates = useMemo(
    () => candidates.slice(0, maxCandidates),
    [candidates, maxCandidates]
  );

  useEffect(() => {
    let active = true;

    async function loadLatestSavedEvaluation() {
      if (!supabase || !selectedJobId) {
        if (active) {
          setAiRows(null);
          setAiSummary('');
        }
        return;
      }

      const { data: authData } = await supabase.auth.getUser();
      const uid = authData?.user?.id;
      if (!uid || !active) return;

      const { data, error } = await supabase
        .from('business_ai_evaluations')
        .select('summary, evaluations')
        .eq('company_user_id', uid)
        .eq('job_id', String(selectedJobId))
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!active || error || !data) {
        if (active) {
          setAiRows(null);
          setAiSummary('');
        }
        return;
      }

      const evalMap = new Map<string, any>();
      if (Array.isArray(data.evaluations)) {
        data.evaluations.forEach((ev: any) => {
          if (ev?.candidateId) evalMap.set(String(ev.candidateId), ev);
        });
      }

      const merged: EvaluatedCandidateRow[] = cappedCandidates.map((cand) => {
        const match = evalMap.get(String(cand.id));
        return {
          ...cand,
          matched: Array.isArray(match?.matched) ? match.matched : [],
          gaps: Array.isArray(match?.gaps) ? match.gaps : [],
          score: typeof match?.score === 'number' ? match.score : 0,
          recommendation: match?.recommendation || '',
        };
      });

      setAiSummary(data.summary || '');
      setAiRows(merged);
    }

    loadLatestSavedEvaluation();
    return () => {
      active = false;
    };
  }, [selectedJobId, cappedCandidates]);

  useEffect(() => {
    let active = true;

    async function loadBusinessChatHistory() {
      const welcome: BusinessChatMessage = {
        id: 'business-welcome',
        sender: 'ai',
        text: copy.chatWelcome,
      };

      if (!supabase) {
        if (active) setChatMessages([welcome]);
        return;
      }

      try {
        const { data: authData } = await supabase.auth.getUser();
        const uid = authData?.user?.id;
        if (!uid || !active) {
          setChatMessages([welcome]);
          return;
        }

        const { data, error } = await supabase
          .from('business_ai_messages')
          .select('id, sender, content')
          .eq('company_user_id', uid)
          .order('created_at', { ascending: true });

        if (!active) return;

        if (!error && Array.isArray(data) && data.length > 0) {
          setChatMessages(
            data.map((row: any) => ({
              id: String(row.id),
              sender: row.sender === 'user' ? 'user' : 'ai',
              text: row.content || '',
            }))
          );
        } else {
          setChatMessages([welcome]);
        }
      } catch {
        if (active) setChatMessages([welcome]);
      }
    }

    loadBusinessChatHistory();
    return () => {
      active = false;
    };
  }, [lang, copy.chatWelcome]);

  const handleRunAiEvaluation = async () => {
    if (!supabase || !selectedJob || cappedCandidates.length === 0 || runningAi) return;

    setRunningAi(true);
    setErrorMsg(null);

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData?.session?.access_token;

      const res = await fetch('/api/ai/business', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({
          job: selectedJob,
          candidates: cappedCandidates,
          lang,
        }),
      });

      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error || copy.aiError);
      }

      const rec = payload?.evaluationRecord;
      const evalMap = new Map<string, any>();
      if (Array.isArray(rec?.evaluations)) {
        rec.evaluations.forEach((ev: any) => {
          if (ev?.candidateId) evalMap.set(String(ev.candidateId), ev);
        });
      }

      const merged: EvaluatedCandidateRow[] = cappedCandidates.map((cand) => {
        const match = evalMap.get(String(cand.id));
        return {
          ...cand,
          matched: Array.isArray(match?.matched) ? match.matched : [],
          gaps: Array.isArray(match?.gaps) ? match.gaps : [],
          score: typeof match?.score === 'number' ? match.score : 0,
          recommendation: match?.recommendation || '',
        };
      });

      setAiSummary(rec?.summary || '');
      setAiRows(merged);
    } catch (err: any) {
      setErrorMsg(err?.message || copy.aiError);
    } finally {
      setRunningAi(false);
    }
  };

  const handleSendBusinessChat = async (textToSend?: string) => {
    if (!supabase || sendingChat) return;
    const content = (textToSend ?? chatInput).trim();
    if (!content) return;

    setSendingChat(true);
    setChatErrorMsg(null);

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData?.session?.access_token;

      const res = await fetch('/api/ai/business-chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({
          prompt: content,
          lang,
          selectedJob,
          candidates: cappedCandidates,
        }),
      });

      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error || copy.chatError);
      }

      const added: BusinessChatMessage[] = [];
      if (payload?.userMessage) {
        added.push({
          id: String(payload.userMessage.id),
          sender: 'user',
          text: payload.userMessage.content,
        });
      }
      if (payload?.aiMessage) {
        added.push({
          id: String(payload.aiMessage.id),
          sender: 'ai',
          text: payload.aiMessage.content,
        });
      }

      setChatMessages((prev) => {
        const filtered = prev.filter((m) => m.id !== 'business-welcome');
        return [...filtered, ...added];
      });

      if (!textToSend) setChatInput('');
    } catch (err: any) {
      setChatErrorMsg(err?.message || copy.chatError);
    } finally {
      setSendingChat(false);
    }
  };

  const displayedCandidates: EvaluatedCandidateRow[] = aiRows ?? [];

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="w-full max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1a0d33] border border-purple-500/35 text-[10px] font-semibold tracking-widest text-purple-300 uppercase mb-3">
            <Sparkles className="w-3 h-3 text-purple-400" />
            <span>{copy.pill}</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">{copy.title}</h1>
          <p className="text-xs sm:text-sm text-gray-400 mt-1.5">{copy.subtitle}</p>
        </div>

        <div className="px-3.5 py-2 rounded-xl bg-[#0b0614] border border-purple-500/25 text-xs text-gray-300">
          {copy.planDepthLabel}{' '}
          <strong className="text-purple-300">{activePlan?.skillGapAnalysis || 'Básico'}</strong>
        </div>
      </div>

      <div className="rounded-2xl bg-[#0b0614] border border-white/[0.08] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <Briefcase className="w-4 h-4 text-purple-400 shrink-0" />
          <label className="text-xs font-semibold text-white">{copy.selectJobLabel}</label>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {jobs.length > 0 ? (
            <select
              value={selectedJobId}
              onChange={(e) => setSelectedJobId(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-[#130a24] border border-purple-500/35 text-xs font-medium text-white focus:outline-none"
            >
              {jobs.map((job) => (
                <option key={job.id} value={job.id} className="bg-[#0d0718]">
                  {job.title}
                </option>
              ))}
            </select>
          ) : (
            <span className="text-xs text-gray-400">{copy.noJobsState}</span>
          )}

          <button
            type="button"
            disabled={runningAi || !selectedJob || cappedCandidates.length === 0}
            onClick={handleRunAiEvaluation}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-xs font-semibold flex items-center gap-2 hover:opacity-95 transition cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{runningAi ? copy.runningAiBtn : copy.runAiBtn}</span>
          </button>

          <span className="text-xs text-purple-300">
            {copy.capLabel} <strong>{maxCandidates}</strong>
          </span>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-red-950/40 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {aiSummary && (
        <div className="rounded-2xl bg-[#130a24] border border-purple-500/30 p-4 text-xs text-purple-100 leading-relaxed">
          {aiSummary}
        </div>
      )}

      {cappedCandidates.length === 0 ? (
        <div className="rounded-2xl bg-[#0b0614] border border-white/[0.08] p-10 text-center text-xs text-gray-400">
          {copy.noCandidatesState}
        </div>
      ) : (
        <div className="space-y-4">
          {displayedCandidates.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl bg-[#0b0614] border border-white/[0.08] p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-white">{item.full_name}</h2>
                  <p className="text-xs text-gray-400">
                    {item.role} • {item.location}
                  </p>
                </div>

                <span className="px-3 py-1 rounded-full bg-purple-950/80 border border-purple-500/35 text-xs font-bold text-purple-200">
                  {copy.matchScoreLabel}: {item.score}%
                </span>
              </div>

              {item.recommendation && (
                <p className="text-xs text-gray-300 leading-relaxed">{item.recommendation}</p>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-white/[0.06] text-xs">
                <div className="space-y-1.5">
                  <p className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{copy.matchedLabel}</span>
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {item.matched.map((sk) => (
                      <span
                        key={sk}
                        className="px-2 py-0.5 rounded bg-emerald-950/50 border border-emerald-500/25 text-[11px] text-emerald-200"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="inline-flex items-center gap-1.5 font-semibold text-amber-300">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>{copy.gapLabel}</span>
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {item.gaps.map((sk) => (
                      <span
                        key={sk}
                        className="px-2 py-0.5 rounded bg-amber-950/50 border border-amber-500/25 text-[11px] text-amber-200"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="rounded-2xl bg-[#0b0614] border border-purple-500/25 p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <MessageSquare className="w-4 h-4 text-purple-400 shrink-0" />
          <div>
            <h2 className="text-base font-bold text-white">{copy.chatTitle}</h2>
            <p className="text-xs text-gray-400">{copy.chatSubtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {[copy.chatQuick1, copy.chatQuick2, copy.chatQuick3].map((q, idx) => (
            <button
              key={idx}
              type="button"
              disabled={sendingChat}
              onClick={() => handleSendBusinessChat(q)}
              className="px-3.5 py-2 rounded-xl bg-[#130a24] border border-purple-500/25 hover:border-purple-500/50 text-xs text-purple-200 transition cursor-pointer disabled:opacity-50"
            >
              {q}
            </button>
          ))}
        </div>

        {chatErrorMsg && (
          <div className="p-3.5 rounded-xl bg-red-950/40 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{chatErrorMsg}</span>
          </div>
        )}

        <div className="space-y-3 max-h-[380px] overflow-y-auto pe-1">
          {chatMessages.map((msg) => (
            <div
              key={msg.id}
              className={`flex items-start gap-3 ${
                msg.sender === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              {msg.sender === 'ai' && (
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-fuchsia-600 to-purple-600 flex items-center justify-center text-white shrink-0">
                  <Sparkles className="w-4 h-4" />
                </div>
              )}
              <div
                className={`max-w-2xl rounded-2xl px-4 py-3 text-xs leading-relaxed whitespace-pre-line ${
                  msg.sender === 'user'
                    ? 'bg-purple-600/30 border border-purple-500/40 text-white'
                    : 'bg-white/5 border border-purple-500/15 text-gray-200'
                }`}
              >
                {msg.text}
              </div>
              {msg.sender === 'user' && (
                <div className="w-8 h-8 rounded-xl bg-purple-950 border border-purple-500/30 flex items-center justify-center text-purple-300 shrink-0">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendBusinessChat();
          }}
          className="pt-3 border-t border-purple-900/30 flex items-center gap-3"
        >
          <input
            type="text"
            disabled={sendingChat}
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder={copy.chatPlaceholder}
            className="flex-1 bg-white/5 border border-purple-500/20 rounded-xl px-4 py-2.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
          />
          <button
            type="submit"
            disabled={sendingChat}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-xs font-semibold flex items-center gap-2 hover:opacity-95 transition cursor-pointer disabled:opacity-60"
          >
            <span>{sendingChat ? copy.chatSendingBtn : copy.chatSendBtn}</span>
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
}