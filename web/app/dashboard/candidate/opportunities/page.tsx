'use client';

import React, { useEffect, useState } from 'react';
import {
  Search,
  MapPin,
  Briefcase,
  Sparkles,
  ArrowRight,
  Bookmark,
  Layers,
  Laptop,
  Clock,
  Users,
  X,
  CheckCircle2,
  Building2
} from 'lucide-react';
import { useDashboardLang } from '../layout';
import { supabase } from '@/lib/supabase/client';

interface OpportunityItem {
  id: string;
  company_id: string | null;
  title: string;
  company_name: string | null;
  department: string | null;
  location: string | null;
  work_mode: string | null;
  job_type: string | null;
  experience_level: string | null;
  vacancies_count: number | null;
  description: string | null;
  requirements: string | null;
  required_skills: string[];
  match_score: number | null;
  created_at: string | null;
}

const OPPORTUNITIES_TEXTS: Record<string, any> = {
  en: {
    title: "Job Opportunities",
    subtitle: "Explore open vacancies published by companies in chronological order.",
    allTab: "All Open Jobs",
    savedTab: "Saved Jobs",
    searchPlaceholder: "Search by role, skill, keyword, location, or company...",
    searchBtn: "Search",
    clearBtn: "Clear",
    viewDetailsBtn: "View Details & Apply",
    applyNowBtn: "Apply for this Job",
    applyingBtn: "Submitting...",
    appliedBadge: "Applied",
    saveBtnLabel: "Save Job",
    savedBtnLabel: "Saved",
    matchSuffix: "Match",
    modePresencial: "On-site",
    modeRemoto: "Remote",
    modeHibrido: "Hybrid",
    vacanciesUnit: "openings",
    departmentLabel: "Department",
    locationLabel: "Location",
    modeLabel: "Work Mode",
    typeLabel: "Contract Type",
    experienceLabel: "Experience",
    vacanciesLabel: "Vacancies",
    descriptionLabel: "Job Description",
    requirementsLabel: "Requirements",
    skillsLabel: "Required Skills",
    publishedOnLabel: "Published on",
    applySuccessMsg: "Application sent to the company! You can track its status in My Applications.",
    applyErrorMsg: "Could not submit application. Please try again.",
    emptyTitle: "No job opportunities available yet",
    emptyDesc: "Check back soon as companies publish new openings, or refine your search filter.",
    aiTipTitle: "SkillGap AI Job Matcher",
    aiTipText: "Bookmark roles you are interested in and keep your profile updated to improve match accuracy."
  },
  pt: {
    title: "Oportunidades de Emprego",
    subtitle: "Explora todas as vagas publicadas pelas empresas por ordem cronológica.",
    allTab: "Todas as Vagas",
    savedTab: "Vagas Guardadas",
    searchPlaceholder: "Pesquisar por cargo, competência, localização ou empresa...",
    searchBtn: "Pesquisar",
    clearBtn: "Limpar",
    viewDetailsBtn: "Ver Detalhes & Candidatar",
    applyNowBtn: "Candidatar-me a esta Vaga",
    applyingBtn: "A submeter...",
    appliedBadge: "Candidatado",
    saveBtnLabel: "Guardar Vaga",
    savedBtnLabel: "Guardada",
    matchSuffix: "Match",
    modePresencial: "Presencial",
    modeRemoto: "Remoto",
    modeHibrido: "Híbrido",
    vacanciesUnit: "vagas",
    departmentLabel: "Departamento",
    locationLabel: "Localização",
    modeLabel: "Modalidade",
    typeLabel: "Tipo de Contrato",
    experienceLabel: "Experiência",
    vacanciesLabel: "Vagas a Preencher",
    descriptionLabel: "Descrição da Vaga",
    requirementsLabel: "Requisitos",
    skillsLabel: "Competências Exigidas",
    publishedOnLabel: "Publicada em",
    applySuccessMsg: "Candidatura enviada para a empresa! Podes acompanhá-la em Candidaturas.",
    applyErrorMsg: "Não foi possível submeter a candidatura. Tenta novamente.",
    emptyTitle: "Ainda não existem vagas disponíveis",
    emptyDesc: "Volta a verificar à medida que as empresas publicam novas vagas, ou ajusta o filtro de pesquisa.",
    aiTipTitle: "Correspondência de Vagas IA SkillGap",
    aiTipText: "Guarda as vagas do teu interesse e mantém o teu perfil atualizado para melhorar a precisão da correspondência."
  },
  es: {
    title: "Oportunidades de Empleo",
    subtitle: "Explora todas las vacantes publicadas por empresas en orden cronológico.",
    allTab: "Todas las Vacantes",
    savedTab: "Vacantes Guardadas",
    searchPlaceholder: "Buscar por puesto, habilidad, ubicación o empresa...",
    searchBtn: "Buscar",
    clearBtn: "Limpiar",
    viewDetailsBtn: "Ver Detalles y Postular",
    applyNowBtn: "Postularme a esta Vacante",
    applyingBtn: "Enviando...",
    appliedBadge: "Postulado",
    saveBtnLabel: "Guardar Vacante",
    savedBtnLabel: "Guardada",
    matchSuffix: "Match",
    modePresencial: "Presencial",
    modeRemoto: "Remoto",
    modeHibrido: "Híbrido",
    vacanciesUnit: "plazas",
    departmentLabel: "Departamento",
    locationLabel: "Ubicación",
    modeLabel: "Modalidad",
    typeLabel: "Tipo de Contrato",
    experienceLabel: "Experiencia",
    vacanciesLabel: "Plazas Disponibles",
    descriptionLabel: "Descripción del Puesto",
    requirementsLabel: "Requisitos",
    skillsLabel: "Habilidades Requeridas",
    publishedOnLabel: "Publicada el",
    applySuccessMsg: "¡Postulación enviada a la empresa! Puedes seguirla en Postulaciones.",
    applyErrorMsg: "No se pudo enviar la postulación. Inténtalo de nuevo.",
    emptyTitle: "Aún no hay vacantes disponibles",
    emptyDesc: "Vuelve a consultar a medida que se publiquen nuevas ofertas o ajusta tu búsqueda.",
    aiTipTitle: "Buscador de Empleos IA SkillGap",
    aiTipText: "Guarda las vacantes que te interesen y mantén tu perfil actualizado para mejorar la coincidencia."
  },
  fr: {
    title: "Opportunités d'Emploi",
    subtitle: "Explorez toutes les offres publiées par les entreprises par ordre chronologique.",
    allTab: "Toutes les Offres",
    savedTab: "Offres Sauvegardées",
    searchPlaceholder: "Rechercher par titre, compétence, lieu ou entreprise...",
    searchBtn: "Rechercher",
    clearBtn: "Effacer",
    viewDetailsBtn: "Voir Détails & Postuler",
    applyNowBtn: "Postuler à cette Offre",
    applyingBtn: "Envoi...",
    appliedBadge: "Postulé",
    saveBtnLabel: "Sauvegarder",
    savedBtnLabel: "Sauvegardée",
    matchSuffix: "Match",
    modePresencial: "Présentiel",
    modeRemoto: "Télétravail",
    modeHibrido: "Hybride",
    vacanciesUnit: "postes",
    departmentLabel: "Département",
    locationLabel: "Localisation",
    modeLabel: "Modalité",
    typeLabel: "Type de Contrat",
    experienceLabel: "Expérience",
    vacanciesLabel: "Postes à Pourvoir",
    descriptionLabel: "Description du Poste",
    requirementsLabel: "Prérequis",
    skillsLabel: "Compétences Requises",
    publishedOnLabel: "Publiée le",
    applySuccessMsg: "Candidature envoyée à l'entreprise ! Suivez-la dans Candidatures.",
    applyErrorMsg: "Impossible d'envoyer la candidature. Veuillez réessayer.",
    emptyTitle: "Aucune offre d'emploi disponible pour le moment",
    emptyDesc: "Revenez bientôt lorsque de nouvelles offres seront publiées ou modifiez votre recherche.",
    aiTipTitle: "Moteur de Correspondance IA SkillGap",
    aiTipText: "Enregistrez les postes qui vous intéressent et mettez à jour votre profil pour affiner les correspondances."
  },
  de: {
    title: "Stellenangebote",
    subtitle: "Entdecken Sie alle veröffentlichten Stellen in chronologischer Reihenfolge.",
    allTab: "Alle Stellen",
    savedTab: "Gespeicherte Stellen",
    searchPlaceholder: "Nach Titel, Skill, Ort oder Unternehmen suchen...",
    searchBtn: "Suchen",
    clearBtn: "Zurücksetzen",
    viewDetailsBtn: "Details & Bewerben",
    applyNowBtn: "Auf diese Stelle bewerben",
    applyingBtn: "Wird gesendet...",
    appliedBadge: "Beworben",
    saveBtnLabel: "Speichern",
    savedBtnLabel: "Gespeichert",
    matchSuffix: "Match",
    modePresencial: "Vor Ort",
    modeRemoto: "Remote",
    modeHibrido: "Hybrid",
    vacanciesUnit: "Stellen",
    departmentLabel: "Abteilung",
    locationLabel: "Standort",
    modeLabel: "Arbeitsmodell",
    typeLabel: "Vertragsart",
    experienceLabel: "Erfahrung",
    vacanciesLabel: "Offene Stellen",
    descriptionLabel: "Stellenbeschreibung",
    requirementsLabel: "Anforderungen",
    skillsLabel: "Erforderliche Skills",
    publishedOnLabel: "Veröffentlicht am",
    applySuccessMsg: "Bewerbung an das Unternehmen gesendet! Sie finden sie unter Bewerbungen.",
    applyErrorMsg: "Bewerbung konnte nicht gesendet werden. Bitte erneut versuchen.",
    emptyTitle: "Derzeit sind keine Stellenangebote verfügbar",
    emptyDesc: "Schauen Sie bald wieder vorbei, wenn neue Stellen veröffentlicht werden, oder passen Sie die Suche an.",
    aiTipTitle: "SkillGap KI-Job-Matcher",
    aiTipText: "Merken Sie sich passende Stellen und halten Sie Ihr Profil aktuell, um genauere Übereinstimmungen zu erhalten."
  },
  ar: {
    title: "الفرص الوظيفية",
    subtitle: "استكشف جميع الوظائف المنشورة من الشركات مرتبة زمنياً.",
    allTab: "جميع الوظائف",
    savedTab: "الوظائف المحفوظة",
    searchPlaceholder: "ابحث بالمسمى الوظيفي أو المهارة أو الموقع أو الشركة...",
    searchBtn: "بحث",
    clearBtn: "مسح",
    viewDetailsBtn: "عرض التفاصيل والتقديم",
    applyNowBtn: "التقديم على هذه الوظيفة",
    applyingBtn: "جاري التقديم...",
    appliedBadge: "تم التقديم",
    saveBtnLabel: "حفظ الوظيفة",
    savedBtnLabel: "محفوظة",
    matchSuffix: "تطابق",
    modePresencial: "حضوري",
    modeRemoto: "عن بُعد",
    modeHibrido: "هجين",
    vacanciesUnit: "شواغر",
    departmentLabel: "القسم",
    locationLabel: "الموقع",
    modeLabel: "نمط العمل",
    typeLabel: "نوع العقد",
    experienceLabel: "الخبرة المطلوبة",
    vacanciesLabel: "الشواغر المتاحة",
    descriptionLabel: "وصف الوظيفة",
    requirementsLabel: "المتطلبات",
    skillsLabel: "المهارات المطلوبة",
    publishedOnLabel: "تاريخ النشر",
    applySuccessMsg: "تم إرسال طلبك إلى الشركة بنجاح! يمكنك متابعته في قسم طلبات التوظيف.",
    applyErrorMsg: "تعذر إرسال الطلب. يرجى المحاولة مرة أخرى.",
    emptyTitle: "لا توجد فرص وظيفية متاحة حالياً",
    emptyDesc: "تحقق لاحقاً عند نشر الشركات لوظائف جديدة أو قم بتعديل عبارة البحث.",
    aiTipTitle: "محرك مطابقة الوظائف بالذكاء الاصطناعي SkillGap",
    aiTipText: "احفظ الوظائف التي تهمك وحدّث ملفك الشخصي باستمرار لتحسين دقة التطابق."
  }
};

export default function CandidateOpportunitiesPage() {
  const { lang, candidate } = useDashboardLang();
  const opp = OPPORTUNITIES_TEXTS[lang] || OPPORTUNITIES_TEXTS['en'];
  const isRtl = lang === 'ar';

  const [userId, setUserId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'saved'>('all');
  const [searchInput, setSearchInput] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [jobs, setJobs] = useState<OpportunityItem[]>([]);
  const [savedJobIds, setSavedJobIds] = useState<string[]>([]);
  const [appliedJobKeys, setAppliedJobKeys] = useState<string[]>([]);
  const [selectedJob, setSelectedJob] = useState<OpportunityItem | null>(null);
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const formatWorkMode = (mode?: string | null) => {
    if (mode === 'remoto' || mode === 'remote') return opp.modeRemoto;
    if (mode === 'hibrido' || mode === 'hybrid') return opp.modeHibrido;
    return opp.modePresencial;
  };

  useEffect(() => {
    let active = true;

    async function loadOpportunities() {
      try {
        const { data: authData } = await supabase.auth.getUser();
        const uid = authData?.user?.id || null;
        if (active) setUserId(uid);

        const [positionsRes, legacyJobsRes] = await Promise.all([
          supabase
            .from('job_positions')
            .select('*')
            .order('created_at', { ascending: false }),
          supabase
            .from('jobs')
            .select('*')
            .order('created_at', { ascending: false }),
        ]);

        const rawPositions = Array.isArray(positionsRes.data) ? positionsRes.data : [];
        const rawLegacyJobs = Array.isArray(legacyJobsRes.data) ? legacyJobsRes.data : [];

        const combinedRaw = [...rawPositions, ...rawLegacyJobs].filter(
          (row: any) => !row.status || row.status === 'active'
        );

        const companyIds = Array.from(
          new Set(
            combinedRaw
              .map((r: any) => r.company_id)
              .filter((cid: any) => Boolean(cid))
          )
        );

        const companyMap = new Map<string, string>();
        if (companyIds.length > 0) {
          const { data: compRows } = await supabase
            .from('companies')
            .select('id,name')
            .in('id', companyIds);

          for (const c of (compRows as any[]) || []) {
            if (c.id && c.name) companyMap.set(String(c.id), String(c.name));
          }
        }

        let matchMap: Record<string, number> = {};
        let savedIds: string[] = [];
        let appliedKeys: string[] = [];

        if (uid) {
          const [{ data: matchesData }, { data: savedData }, { data: appsData }] = await Promise.all([
            supabase
              .from('job_matches')
              .select('job_id, match_score')
              .eq('candidate_id', uid),
            supabase
              .from('saved_jobs')
              .select('job_id')
              .eq('user_id', uid),
            supabase
              .from('job_applications')
              .select('job_id, job_title')
              .eq('candidate_id', uid),
          ]);

          if (Array.isArray(matchesData)) {
            matchesData.forEach((m: any) => {
              if (m.job_id && typeof m.match_score === 'number') {
                matchMap[String(m.job_id)] = m.match_score;
              }
            });
          }

          if (Array.isArray(savedData)) {
            savedIds = savedData.map((s: any) => String(s.job_id));
          }

          if (Array.isArray(appsData)) {
            appliedKeys = appsData.flatMap((a: any) =>
              [a.job_id ? String(a.job_id) : null, a.job_title ? String(a.job_title).toLowerCase() : null].filter(Boolean) as string[]
            );
          }
        }

        if (!active) return;

        const formatted: OpportunityItem[] = combinedRaw
          .map((j: any) => ({
            id: String(j.id),
            company_id: j.company_id ? String(j.company_id) : null,
            title: j.title || j.role_title || '',
            company_name:
              j.company_name ||
              (j.company_id ? companyMap.get(String(j.company_id)) || null : null),
            department: j.department || null,
            location: j.location || null,
            work_mode: j.work_mode || null,
            job_type: j.job_type || j.employment_type || null,
            experience_level: j.experience_level || j.seniority || null,
            vacancies_count: typeof j.vacancies_count === 'number' ? j.vacancies_count : null,
            description: j.description || null,
            requirements: j.requirements || null,
            required_skills: Array.isArray(j.required_skills) ? j.required_skills : [],
            match_score: typeof matchMap[String(j.id)] === 'number' ? matchMap[String(j.id)] : null,
            created_at: j.created_at || null,
          }))
          .sort((a, b) => {
            const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
            const tb = b.created_at ? new Date(b.created_at).getTime() : 0;
            return tb - ta;
          });

        setJobs(formatted);
        setSavedJobIds(savedIds);
        setAppliedJobKeys(appliedKeys);
      } catch {
        setJobs([]);
      }
    }

    loadOpportunities();
    return () => {
      active = false;
    };
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAppliedQuery(searchInput);
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setAppliedQuery('');
  };

  const toggleSaveJob = async (jobId: string) => {
    if (!userId) return;
    const isSaved = savedJobIds.includes(jobId);

    if (isSaved) {
      setSavedJobIds((prev) => prev.filter((id) => id !== jobId));
      await supabase
        .from('saved_jobs')
        .delete()
        .eq('user_id', userId)
        .eq('job_id', jobId);
    } else {
      setSavedJobIds((prev) => [...prev, jobId]);
      const { error } = await supabase
        .from('saved_jobs')
        .insert({ user_id: userId, job_id: jobId });

      if (error) {
        setSavedJobIds((prev) => prev.filter((id) => id !== jobId));
      }
    }
  };

  const isJobApplied = (job: OpportunityItem) =>
    appliedJobKeys.includes(job.id) || appliedJobKeys.includes(job.title.toLowerCase());

  const handleApplyToJob = async (job: OpportunityItem) => {
    if (!userId || applyingId || isJobApplied(job)) return;
    setApplyingId(job.id);
    setFeedbackMsg(null);

    try {
      const { error } = await supabase.from('job_applications').insert({
        candidate_id: userId,
        job_id: job.id,
        company_id: job.company_id,
        job_title: job.title,
        company_name: job.company_name || 'SkillGap Partner Company',
        status: 'in_review',
        applied_date: new Date().toISOString().slice(0, 10),
        match_score: job.match_score,
      });

      if (error) throw error;

      const candidateLabel = candidate?.fullName || 'Candidate';
      await supabase.from('company_notifications').insert({
        company_id: job.company_id || userId,
        candidate_id: userId,
        candidate_name: candidateLabel,
        job_id: job.id,
        job_title: job.title,
        title: `${candidateLabel} — ${job.title}`,
        message: `${candidateLabel} applied for ${job.title}.`,
        is_read: false,
      });

      if (job.company_id) {
        await supabase.from('notifications').insert({
          user_id: job.company_id,
          title: `New Application: ${job.title}`,
          body: `${candidateLabel} applied for ${job.title}.`,
          is_read: false,
        });
      }

      setAppliedJobKeys((prev) => [...prev, job.id, job.title.toLowerCase()]);
      setFeedbackMsg({ type: 'success', text: opp.applySuccessMsg });
    } catch {
      setFeedbackMsg({ type: 'error', text: opp.applyErrorMsg });
    } finally {
      setApplyingId(null);
    }
  };

  const activeFilter = (appliedQuery || searchInput).trim().toLowerCase();

  const filteredJobs = jobs.filter((job) => {
    if (activeTab === 'saved' && !savedJobIds.includes(job.id)) return false;
    if (!activeFilter) return true;
    return (
      job.title.toLowerCase().includes(activeFilter) ||
      (job.company_name || '').toLowerCase().includes(activeFilter) ||
      (job.department || '').toLowerCase().includes(activeFilter) ||
      (job.location || '').toLowerCase().includes(activeFilter) ||
      (job.description || '').toLowerCase().includes(activeFilter) ||
      (job.requirements || '').toLowerCase().includes(activeFilter) ||
      job.required_skills.some((sk) => sk.toLowerCase().includes(activeFilter))
    );
  });

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="space-y-8 animate-fadeIn">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-purple-950/40 via-indigo-950/20 to-transparent p-6 rounded-2xl border border-purple-500/20">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            {opp.title}
          </h1>
          <p className="text-sm text-gray-400 mt-1">{opp.subtitle}</p>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
              activeTab === 'all'
                ? 'bg-purple-600/30 border-purple-500/50 text-white'
                : 'bg-white/5 border-purple-500/20 text-gray-400 hover:text-white'
            }`}
          >
            {opp.allTab} ({jobs.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('saved')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'saved'
                ? 'bg-purple-600/30 border-purple-500/50 text-white'
                : 'bg-white/5 border-purple-500/20 text-gray-400 hover:text-white'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>
              {opp.savedTab} ({savedJobIds.length})
            </span>
          </button>
        </div>
      </div>

      {feedbackMsg && (
        <div
          className={`p-4 rounded-2xl border text-xs flex items-center gap-2 ${
            feedbackMsg.type === 'success'
              ? 'bg-emerald-950/40 border-emerald-500/35 text-emerald-300'
              : 'bg-red-950/40 border-red-500/35 text-red-300'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedbackMsg.text}</span>
        </div>
      )}

      <form
        onSubmit={handleSearchSubmit}
        className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 bg-[#0c0716] p-4 rounded-2xl border border-purple-900/40"
      >
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-gray-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              if (!e.target.value.trim()) setAppliedQuery('');
            }}
            placeholder={opp.searchPlaceholder}
            className="w-full bg-white/5 border border-purple-500/20 rounded-xl ps-10 pe-4 py-2.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 transition"
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {searchInput.trim() && (
            <button
              type="button"
              onClick={handleClearSearch}
              className="px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-500/20 text-xs font-semibold text-gray-300 transition cursor-pointer"
            >
              {opp.clearBtn}
            </button>
          )}
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-semibold text-xs shadow-lg shadow-purple-600/25 hover:opacity-95 transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            <span>{opp.searchBtn}</span>
          </button>
        </div>
      </form>

      {filteredJobs.length > 0 ? (
        <div className="grid grid-cols-1 gap-4">
          {filteredJobs.map((job) => {
            const isSaved = savedJobIds.includes(job.id);
            const alreadyApplied = isJobApplied(job);

            return (
              <div
                key={job.id}
                className="p-6 rounded-2xl bg-[#0c0716] border border-purple-900/40 hover:border-purple-500/40 transition flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden"
              >
                <div className="space-y-3 flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    {typeof job.match_score === 'number' && (
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-950/60 border border-emerald-500/30 text-[10px] font-bold text-emerald-400">
                        {job.match_score}% {opp.matchSuffix}
                      </span>
                    )}
                    {job.company_name && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-950/60 border border-blue-500/30 text-[10px] font-bold text-blue-300">
                        <Building2 className="w-3 h-3" />
                        {job.company_name}
                      </span>
                    )}
                    {job.created_at && (
                      <span className="text-[11px] text-gray-500">
                        {opp.publishedOnLabel}: {job.created_at.slice(0, 10)}
                      </span>
                    )}
                  </div>

                  <div>
                    <h2 className="text-lg font-bold text-white">{job.title}</h2>
                    <p className="text-xs text-gray-400 mt-1 flex flex-wrap items-center gap-3">
                      {job.department && (
                        <span className="flex items-center gap-1">
                          <Layers className="w-3.5 h-3.5 text-purple-400" /> {job.department}
                        </span>
                      )}
                      {job.location && (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-purple-400" /> {job.location}
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <Laptop className="w-3.5 h-3.5 text-purple-400" />{' '}
                        {formatWorkMode(job.work_mode)}
                      </span>
                      {job.job_type && (
                        <span className="flex items-center gap-1">
                          <Briefcase className="w-3.5 h-3.5 text-blue-400" /> {job.job_type}
                        </span>
                      )}
                      {job.experience_level && (
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-amber-400" /> {job.experience_level}
                        </span>
                      )}
                      {typeof job.vacancies_count === 'number' && job.vacancies_count > 0 && (
                        <span className="flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-emerald-400" /> {job.vacancies_count}{' '}
                          {opp.vacanciesUnit}
                        </span>
                      )}
                    </p>
                  </div>

                  {job.description && (
                    <p className="text-xs text-gray-300 line-clamp-2 leading-relaxed">
                      {job.description}
                    </p>
                  )}

                  {job.required_skills.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {job.required_skills.map((sk) => (
                        <span
                          key={sk}
                          className="px-2 py-0.5 rounded bg-purple-950/70 border border-purple-500/25 text-[11px] text-purple-200"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2.5 self-end md:self-center shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleSaveJob(job.id)}
                    title={isSaved ? opp.savedBtnLabel : opp.saveBtnLabel}
                    className={`p-2.5 rounded-xl border transition cursor-pointer ${
                      isSaved
                        ? 'bg-purple-600/35 border-purple-400/60 text-purple-200'
                        : 'bg-white/5 border-purple-500/20 text-gray-300 hover:text-white'
                    }`}
                  >
                    <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-purple-300' : ''}`} />
                  </button>

                  {alreadyApplied && (
                    <span className="px-3 py-2 rounded-xl bg-emerald-950/60 border border-emerald-500/35 text-emerald-300 text-xs font-bold">
                      {opp.appliedBadge}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => setSelectedJob(job)}
                    className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-semibold text-xs shadow-lg shadow-purple-600/25 hover:shadow-purple-600/40 transition flex items-center gap-2 cursor-pointer"
                  >
                    <span>{opp.viewDetailsBtn}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-8 rounded-2xl bg-[#0c0716] border border-purple-900/40 text-center space-y-2">
          <h2 className="text-base font-bold text-white">{opp.emptyTitle}</h2>
          <p className="text-xs text-gray-400 max-w-md mx-auto">{opp.emptyDesc}</p>
        </div>
      )}

      {selectedJob && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-2xl bg-[#0c0716] border border-purple-500/35 p-6 space-y-5 text-xs my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                {selectedJob.company_name && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-950/60 border border-blue-500/30 text-[11px] font-bold text-blue-300">
                    <Building2 className="w-3.5 h-3.5" />
                    {selectedJob.company_name}
                  </span>
                )}
                <h2 className="text-xl font-extrabold text-white">{selectedJob.title}</h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedJob(null)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-white/[0.03] border border-purple-500/20">
              {selectedJob.department && (
                <div>
                  <span className="text-gray-400 block">{opp.departmentLabel}</span>
                  <strong className="text-white">{selectedJob.department}</strong>
                </div>
              )}
              {selectedJob.location && (
                <div>
                  <span className="text-gray-400 block">{opp.locationLabel}</span>
                  <strong className="text-white">{selectedJob.location}</strong>
                </div>
              )}
              <div>
                <span className="text-gray-400 block">{opp.modeLabel}</span>
                <strong className="text-white">{formatWorkMode(selectedJob.work_mode)}</strong>
              </div>
              {selectedJob.job_type && (
                <div>
                  <span className="text-gray-400 block">{opp.typeLabel}</span>
                  <strong className="text-white">{selectedJob.job_type}</strong>
                </div>
              )}
              {selectedJob.experience_level && (
                <div>
                  <span className="text-gray-400 block">{opp.experienceLabel}</span>
                  <strong className="text-white">{selectedJob.experience_level}</strong>
                </div>
              )}
              {typeof selectedJob.vacancies_count === 'number' && selectedJob.vacancies_count > 0 && (
                <div>
                  <span className="text-gray-400 block">{opp.vacanciesLabel}</span>
                  <strong className="text-white">
                    {selectedJob.vacancies_count} {opp.vacanciesUnit}
                  </strong>
                </div>
              )}
            </div>

            {selectedJob.description && (
              <div className="space-y-1.5">
                <h3 className="text-sm font-bold text-white">{opp.descriptionLabel}</h3>
                <p className="text-gray-300 whitespace-pre-line leading-relaxed">
                  {selectedJob.description}
                </p>
              </div>
            )}

            {selectedJob.requirements && (
              <div className="space-y-1.5">
                <h3 className="text-sm font-bold text-white">{opp.requirementsLabel}</h3>
                <p className="text-gray-300 whitespace-pre-line leading-relaxed">
                  {selectedJob.requirements}
                </p>
              </div>
            )}

            {selectedJob.required_skills.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-white">{opp.skillsLabel}</h3>
                <div className="flex flex-wrap gap-1.5">
                  {selectedJob.required_skills.map((sk) => (
                    <span
                      key={sk}
                      className="px-2.5 py-1 rounded-lg bg-purple-950/70 border border-purple-500/30 text-xs text-purple-200"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => toggleSaveJob(selectedJob.id)}
                className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition ${
                  savedJobIds.includes(selectedJob.id)
                    ? 'bg-purple-600/35 border-purple-400/60 text-purple-200'
                    : 'bg-white/5 hover:bg-white/10 border-purple-500/25 text-gray-200'
                }`}
              >
                <Bookmark
                  className={`w-4 h-4 ${
                    savedJobIds.includes(selectedJob.id) ? 'fill-purple-300' : ''
                  }`}
                />
                <span>
                  {savedJobIds.includes(selectedJob.id) ? opp.savedBtnLabel : opp.saveBtnLabel}
                </span>
              </button>

              {isJobApplied(selectedJob) ? (
                <span className="px-4 py-2.5 rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 font-bold text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{opp.appliedBadge}</span>
                </span>
              ) : (
                <button
                  type="button"
                  disabled={applyingId === selectedJob.id || !userId}
                  onClick={() => handleApplyToJob(selectedJob)}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold text-xs shadow-lg shadow-purple-600/25 hover:opacity-95 transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <span>
                    {applyingId === selectedJob.id ? opp.applyingBtn : opp.applyNowBtn}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="p-6 rounded-2xl bg-[#0c0716] border border-purple-900/40 flex items-start gap-3.5">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-fuchsia-600 to-purple-600 flex items-center justify-center text-white shrink-0">
          <Sparkles className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-white">{opp.aiTipTitle}</h3>
          <p className="text-xs text-gray-300 mt-1 leading-relaxed">{opp.aiTipText}</p>
        </div>
      </div>
    </div>
  );
}