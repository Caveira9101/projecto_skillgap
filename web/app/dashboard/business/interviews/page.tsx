'use client';

import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Clock,
  Plus,
  Trash2,
  X,
  MapPin,
  Video,
  Link as LinkIcon,
  Building2,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { supabase, type LangCode } from '@/lib/business-supabase';
import { useBusinessDashboardLang } from '../layout';

interface InterviewRow {
  id: string;
  company_id?: string | null;
  company_name?: string | null;
  candidate_id: string | null;
  candidate_name: string;
  job_position_id: string | null;
  job_title: string;
  scheduled_at: string;
  interviewer: string;
  mode?: 'presencial' | 'online' | string | null;
  location?: string | null;
  platform?: string | null;
  meeting_url?: string | null;
  status: string;
}

interface LookupCandidate {
  id: string;
  user_id: string;
  full_name: string;
  email?: string | null;
  role?: string | null;
}

interface SimpleJob {
  id: string;
  title: string;
}

const INTERVIEWS_COPY: Record<
  LangCode,
  {
    title: string;
    subtitle: string;
    scheduleBtn: string;
    emptyState: string;
    modalTitle: string;
    candidateLabel: string;
    candidatePlaceholder: string;
    candidateNotFound: string;
    candidateMatchedPrefix: string;
    jobLabel: string;
    customJobPlaceholder: string;
    dateLabel: string;
    interviewerLabel: string;
    interviewerPlaceholder: string;
    modeLabel: string;
    modePresencial: string;
    modeOnline: string;
    locationLabel: string;
    locationPlaceholder: string;
    platformLabel: string;
    platformPlaceholder: string;
    meetingUrlLabel: string;
    meetingUrlPlaceholder: string;
    invalidUrlError: string;
    saveBtn: string;
    savingBtn: string;
    cancelBtn: string;
    deleteBtn: string;
    generalJob: string;
    companyFallback: string;
    savedWithNotification: string;
    saveError: string;
  }
> = {
  en: {
    title: 'Interviews',
    subtitle: 'Schedule and track candidate interviews synced with your Supabase database.',
    scheduleBtn: 'Schedule Interview',
    emptyState: 'No interviews scheduled in Supabase yet.',
    modalTitle: 'Schedule Interview',
    candidateLabel: 'Candidate Name',
    candidatePlaceholder: 'Type the candidate full name as registered on SkillGap...',
    candidateNotFound: 'Candidate not found. Check the spelling or confirm the candidate is registered on SkillGap.',
    candidateMatchedPrefix: 'Candidate found:',
    jobLabel: 'Job Position / Role',
    customJobPlaceholder: 'Or type the role for this interview...',
    dateLabel: 'Date & Time',
    interviewerLabel: 'Interviewer',
    interviewerPlaceholder: 'e.g. HR Team / Hiring Manager',
    modeLabel: 'Interview Mode',
    modePresencial: 'In-Person',
    modeOnline: 'Online',
    locationLabel: 'Location / Address',
    locationPlaceholder: 'Enter the interview address or office location...',
    platformLabel: 'Platform Name',
    platformPlaceholder: 'e.g. Google Meet, Zoom, Microsoft Teams',
    meetingUrlLabel: 'Meeting Link',
    meetingUrlPlaceholder: 'https://...',
    invalidUrlError: 'Please enter a valid meeting link (starting with http:// or https://).',
    saveBtn: 'Save Interview',
    savingBtn: 'Saving...',
    cancelBtn: 'Cancel',
    deleteBtn: 'Delete',
    generalJob: 'General Evaluation',
    companyFallback: 'SkillGap Partner Company',
    savedWithNotification: 'Interview scheduled and candidate notified on SkillGap.',
    saveError: 'Could not save interview. Check Supabase permissions and fields.',
  },
  pt: {
    title: 'Entrevistas',
    subtitle: 'Agenda e acompanha as entrevistas com candidatos sincronizadas com o Supabase.',
    scheduleBtn: 'Agendar Entrevista',
    emptyState: 'Ainda não existem entrevistas agendadas no Supabase.',
    modalTitle: 'Agendar Entrevista',
    candidateLabel: 'Nome do Candidato',
    candidatePlaceholder: 'Escreve o nome completo do candidato registado na SkillGap...',
    candidateNotFound: 'Candidato não encontrado. Verifica bem o nome ou confirma se o candidato está registado na SkillGap.',
    candidateMatchedPrefix: 'Candidato encontrado:',
    jobLabel: 'Cargo / Vaga',
    customJobPlaceholder: 'Ou escreve o cargo desta entrevista...',
    dateLabel: 'Data e Hora',
    interviewerLabel: 'Entrevistador',
    interviewerPlaceholder: 'ex: Equipa de RH / Gestor',
    modeLabel: 'Modalidade da Entrevista',
    modePresencial: 'Presencial',
    modeOnline: 'Online',
    locationLabel: 'Local / Endereço',
    locationPlaceholder: 'Indica o local ou endereço onde será feita a entrevista...',
    platformLabel: 'Plataforma',
    platformPlaceholder: 'ex: Google Meet, Zoom, Microsoft Teams',
    meetingUrlLabel: 'Link da Entrevista',
    meetingUrlPlaceholder: 'https://...',
    invalidUrlError: 'Insere um link válido para a entrevista (a começar por http:// ou https://).',
    saveBtn: 'Guardar Entrevista',
    savingBtn: 'A guardar...',
    cancelBtn: 'Cancelar',
    deleteBtn: 'Eliminar',
    generalJob: 'Avaliação Geral',
    companyFallback: 'Empresa na SkillGap',
    savedWithNotification: 'Entrevista agendada e candidato notificado na SkillGap.',
    saveError: 'Não foi possível guardar a entrevista. Verifica as permissões e campos no Supabase.',
  },
  es: {
    title: 'Entrevistas',
    subtitle: 'Programa y sigue las entrevistas con candidatos sincronizadas con Supabase.',
    scheduleBtn: 'Programar Entrevista',
    emptyState: 'Aún no hay entrevistas programadas en Supabase.',
    modalTitle: 'Programar Entrevista',
    candidateLabel: 'Nombre del Candidato',
    candidatePlaceholder: 'Escribe el nombre completo del candidato registrado en SkillGap...',
    candidateNotFound: 'Candidato no encontrado. Revisa bien el nombre o verifica que esté registrado en SkillGap.',
    candidateMatchedPrefix: 'Candidato encontrado:',
    jobLabel: 'Puesto / Cargo',
    customJobPlaceholder: 'O escribe el cargo de esta entrevista...',
    dateLabel: 'Fecha y Hora',
    interviewerLabel: 'Entrevistador',
    interviewerPlaceholder: 'ej: Equipo de RR. HH.',
    modeLabel: 'Modalidad de la Entrevista',
    modePresencial: 'Presencial',
    modeOnline: 'Online',
    locationLabel: 'Lugar / Dirección',
    locationPlaceholder: 'Indica el lugar o dirección de la entrevista...',
    platformLabel: 'Plataforma',
    platformPlaceholder: 'ej: Google Meet, Zoom, Microsoft Teams',
    meetingUrlLabel: 'Enlace de la Entrevista',
    meetingUrlPlaceholder: 'https://...',
    invalidUrlError: 'Introduce un enlace válido (que comience por http:// o https://).',
    saveBtn: 'Guardar Entrevista',
    savingBtn: 'Guardando...',
    cancelBtn: 'Cancelar',
    deleteBtn: 'Eliminar',
    generalJob: 'Evaluación General',
    companyFallback: 'Empresa en SkillGap',
    savedWithNotification: 'Entrevista programada y candidato notificado en SkillGap.',
    saveError: 'No se pudo guardar la entrevista. Revisa los permisos en Supabase.',
  },
  fr: {
    title: 'Entretiens',
    subtitle: 'Planifiez et suivez les entretiens candidats synchronisés avec Supabase.',
    scheduleBtn: 'Planifier un Entretien',
    emptyState: 'Aucun entretien planifié dans Supabase pour le moment.',
    modalTitle: 'Planifier un Entretien',
    candidateLabel: 'Nom du Candidat',
    candidatePlaceholder: 'Saisissez le nom complet du candidat inscrit sur SkillGap...',
    candidateNotFound: 'Candidat introuvable. Vérifiez l’orthographe ou confirmez son inscription sur SkillGap.',
    candidateMatchedPrefix: 'Candidat trouvé :',
    jobLabel: 'Poste / Fonction',
    customJobPlaceholder: 'Ou saisissez le poste de cet entretien...',
    dateLabel: 'Date et Heure',
    interviewerLabel: 'Recruteur / Interviewer',
    interviewerPlaceholder: 'ex : Équipe RH',
    modeLabel: 'Modalité de l’Entretien',
    modePresencial: 'Présentiel',
    modeOnline: 'En ligne',
    locationLabel: 'Lieu / Adresse',
    locationPlaceholder: 'Indiquez le lieu ou l’adresse de l’entretien...',
    platformLabel: 'Plateforme',
    platformPlaceholder: 'ex : Google Meet, Zoom, Microsoft Teams',
    meetingUrlLabel: 'Lien de l’Entretien',
    meetingUrlPlaceholder: 'https://...',
    invalidUrlError: 'Veuillez saisir un lien valide (commençant par http:// ou https://).',
    saveBtn: 'Enregistrer',
    savingBtn: 'Enregistrement...',
    cancelBtn: 'Annuler',
    deleteBtn: 'Supprimer',
    generalJob: 'Évaluation Générale',
    companyFallback: 'Entreprise sur SkillGap',
    savedWithNotification: 'Entretien planifié et candidat notifié sur SkillGap.',
    saveError: 'Impossible d’enregistrer l’entretien. Vérifiez les droits Supabase.',
  },
  de: {
    title: 'Interviews',
    subtitle: 'Planen und verfolgen Sie Kandidateninterviews aus Ihrer Supabase-Datenbank.',
    scheduleBtn: 'Interview Planen',
    emptyState: 'Noch keine Interviews in Supabase geplant.',
    modalTitle: 'Interview Planen',
    candidateLabel: 'Name des Kandidaten',
    candidatePlaceholder: 'Geben Sie den vollständigen Namen des Kandidaten ein...',
    candidateNotFound: 'Kandidat nicht gefunden. Prüfen Sie die Schreibweise oder ob der Kandidat auf SkillGap registriert ist.',
    candidateMatchedPrefix: 'Kandidat gefunden:',
    jobLabel: 'Stellenposition / Rolle',
    customJobPlaceholder: 'Oder Rolle für dieses Interview eingeben...',
    dateLabel: 'Datum & Uhrzeit',
    interviewerLabel: 'Interviewer',
    interviewerPlaceholder: 'z.B. HR-Team',
    modeLabel: 'Interviewformat',
    modePresencial: 'Vor Ort',
    modeOnline: 'Online',
    locationLabel: 'Ort / Adresse',
    locationPlaceholder: 'Geben Sie Ort oder Adresse für das Interview ein...',
    platformLabel: 'Plattform',
    platformPlaceholder: 'z.B. Google Meet, Zoom, Microsoft Teams',
    meetingUrlLabel: 'Meeting-Link',
    meetingUrlPlaceholder: 'https://...',
    invalidUrlError: 'Bitte geben Sie einen gültigen Link ein (mit http:// oder https://).',
    saveBtn: 'Interview Speichern',
    savingBtn: 'Speichern...',
    cancelBtn: 'Abbrechen',
    deleteBtn: 'Löschen',
    generalJob: 'Allgemeine Prüfung',
    companyFallback: 'Unternehmen auf SkillGap',
    savedWithNotification: 'Interview geplant und Kandidat auf SkillGap benachrichtigt.',
    saveError: 'Interview konnte nicht gespeichert werden. Prüfen Sie die Supabase-Rechte.',
  },
  ar: {
    title: 'المقابلات',
    subtitle: 'جدولة ومتابعة مقابلات المرشحين المتزامنة مع قاعدة بيانات Supabase.',
    scheduleBtn: 'جدولة مقابلة',
    emptyState: 'لا توجد مقابلات مجدولة في Supabase حتى الآن.',
    modalTitle: 'جدولة مقابلة',
    candidateLabel: 'اسم المرشح',
    candidatePlaceholder: 'اكتب الاسم الكامل للمرشح المسجل في SkillGap...',
    candidateNotFound: 'لم يتم العثور على المرشح. تحقق من صحة الاسم أو تأكد من تسجيل المرشح في SkillGap.',
    candidateMatchedPrefix: 'تم العثور على المرشح:',
    jobLabel: 'الوظيفة / الدور',
    customJobPlaceholder: 'أو اكتب مسمى الدور لهذه المقابلة...',
    dateLabel: 'التاريخ والوقت',
    interviewerLabel: 'المحاور',
    interviewerPlaceholder: 'مثال: فريق الموارد البشرية',
    modeLabel: 'طريقة المقابلة',
    modePresencial: 'حضوري',
    modeOnline: 'عن بُعد (أونلاين)',
    locationLabel: 'المكان / العنوان',
    locationPlaceholder: 'أدخل مكان أو عنوان المقابلة...',
    platformLabel: 'المنصة',
    platformPlaceholder: 'مثال: Google Meet، Zoom، Microsoft Teams',
    meetingUrlLabel: 'رابط المقابلة',
    meetingUrlPlaceholder: 'https://...',
    invalidUrlError: 'يرجى إدخال رابط صحيح يبدأ بـ http:// أو https://.',
    saveBtn: 'حفظ المقابلة',
    savingBtn: 'جاري الحفظ...',
    cancelBtn: 'إلغاء',
    deleteBtn: 'حذف',
    generalJob: 'تقييم عام',
    companyFallback: 'شركة على SkillGap',
    savedWithNotification: 'تمت جدولة المقابلة وإشعار المرشح على SkillGap.',
    saveError: 'تعذر حفظ المقابلة. تحقق من صلاحيات Supabase.',
  },
};

function normalizeText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

function isValidMeetingUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

async function resolveCompanyIdForUser(
  userId: string,
  fallbackCompanyName?: string | null
): Promise<string | null> {
  if (!supabase) return null;

  const { data: tmRow } = await supabase
    .from('team_members')
    .select('company_id')
    .eq('user_id', userId)
    .maybeSingle();

  if (tmRow?.company_id) return String(tmRow.company_id);

  const { data: compByOwner } = await supabase
    .from('companies')
    .select('id')
    .eq('owner_id', userId)
    .maybeSingle();

  if (compByOwner?.id) return String(compByOwner.id);

  const { data: compByUser } = await supabase
    .from('companies')
    .select('id')
    .eq('user_id', userId)
    .maybeSingle();

  if (compByUser?.id) return String(compByUser.id);

  const companyLabel = fallbackCompanyName?.trim() || 'Company';
  const { data: created } = await supabase
    .from('companies')
    .insert({ owner_id: userId, name: companyLabel })
    .select('id')
    .maybeSingle();

  return created?.id ? String(created.id) : null;
}

export default function BusinessInterviewsPage() {
  const { lang, companyName } = useBusinessDashboardLang();
  const copy = INTERVIEWS_COPY[lang] || INTERVIEWS_COPY.en;
  const isRtl = lang === 'ar';

  const [interviews, setInterviews] = useState<InterviewRow[]>([]);
  const [registeredCandidates, setRegisteredCandidates] = useState<LookupCandidate[]>([]);
  const [jobs, setJobs] = useState<SimpleJob[]>([]);
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [candidateNameInput, setCandidateNameInput] = useState('');
  const [candidateError, setCandidateError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [bannerFeedback, setBannerFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [jobId, setJobId] = useState('');
  const [customJobTitle, setCustomJobTitle] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [interviewer, setInterviewer] = useState('');
  const [mode, setMode] = useState<'presencial' | 'online'>('online');
  const [location, setLocation] = useState('');
  const [platform, setPlatform] = useState('');
  const [meetingUrl, setMeetingUrl] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadData() {
      if (!supabase) return;

      const { data: authData } = await supabase.auth.getUser();
      const uid = authData?.user?.id || null;
      const resolvedCompId = uid ? await resolveCompanyIdForUser(uid, companyName) : null;
      if (active) setCompanyId(resolvedCompId);

      const [intRes, profRes, candRes, jobRes] = await Promise.all([
        supabase
          .from('interviews')
          .select('*')
          .order('scheduled_at', { ascending: true }),
        supabase.from('individual_profiles').select('*'),
        supabase.from('candidates').select('*'),
        supabase.from('job_positions').select('id,title'),
      ]);

      if (!active) return;

      const profRows = (profRes.data as any[]) || [];
      const candRows = (candRes.data as any[]) || [];

      const candByKey = new Map<string, any>();
      for (const c of candRows) {
        if (c.user_id) candByKey.set(String(c.user_id), c);
        if (c.id) candByKey.set(String(c.id), c);
      }

      const mergedLookup: LookupCandidate[] = [];
      const seenUsers = new Set<string>();

      for (const p of profRows) {
        const resolvedUserId = String(p.user_id || p.id || '');
        const extra = candByKey.get(resolvedUserId) || candByKey.get(String(p.id || ''));
        const fullName = String(p.full_name || extra?.full_name || '').trim();
        if (!fullName || !resolvedUserId) continue;
        seenUsers.add(resolvedUserId);
        mergedLookup.push({
          id: String(extra?.id || p.id || resolvedUserId),
          user_id: resolvedUserId,
          full_name: fullName,
          email: p.email || extra?.email || null,
          role: p.headline || p.role || extra?.role || null,
        });
      }

      for (const c of candRows) {
        const resolvedUserId = String(c.user_id || c.id || '');
        const fullName = String(c.full_name || '').trim();
        if (!fullName || !resolvedUserId || seenUsers.has(resolvedUserId)) continue;
        seenUsers.add(resolvedUserId);
        mergedLookup.push({
          id: String(c.id || resolvedUserId),
          user_id: resolvedUserId,
          full_name: fullName,
          email: c.email || null,
          role: c.role || null,
        });
      }

      setInterviews((intRes.data as InterviewRow[]) || []);
      setRegisteredCandidates(mergedLookup);
      setJobs((jobRes.data as SimpleJob[]) || []);
    }

    loadData();
    return () => {
      active = false;
    };
  }, [companyName]);

  const findMatchingCandidate = (typedName: string): LookupCandidate | null => {
    const target = normalizeText(typedName);
    if (!target) return null;

    const exact = registeredCandidates.find(
      (c) => normalizeText(c.full_name) === target
    );
    if (exact) return exact;

    return null;
  };

  const matchedCandidate = findMatchingCandidate(candidateNameInput);

  const resetModalFields = () => {
    setCandidateNameInput('');
    setCandidateError(null);
    setFormError(null);
    setJobId('');
    setCustomJobTitle('');
    setScheduledAt('');
    setInterviewer('');
    setMode('online');
    setLocation('');
    setPlatform('');
    setMeetingUrl('');
  };

  const handleOpenModal = () => {
    resetModalFields();
    setBannerFeedback(null);
    setModalOpen(true);
  };

  const handleCreateInterview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduledAt || saving) return;

    setCandidateError(null);
    setFormError(null);

    const candidateMatch = findMatchingCandidate(candidateNameInput);
    if (!candidateMatch) {
      setCandidateError(copy.candidateNotFound);
      return;
    }

    const cleanLocation = location.trim();
    const cleanPlatform = platform.trim();
    const cleanMeetingUrl = meetingUrl.trim();

    if (mode === 'presencial' && !cleanLocation) {
      setFormError(copy.locationPlaceholder);
      return;
    }

    if (mode === 'online') {
      if (!cleanPlatform) {
        setFormError(copy.platformPlaceholder);
        return;
      }
      if (!cleanMeetingUrl || !isValidMeetingUrl(cleanMeetingUrl)) {
        setFormError(copy.invalidUrlError);
        return;
      }
    }

    setSaving(true);

    try {
      let activeCompanyId = companyId;
      if (!activeCompanyId && supabase) {
        const { data: authData } = await supabase.auth.getUser();
        if (authData?.user?.id) {
          activeCompanyId = await resolveCompanyIdForUser(authData.user.id, companyName);
          setCompanyId(activeCompanyId);
        }
      }

      const chosenJob = jobs.find((j) => j.id === jobId);
      const resolvedJobTitle =
        customJobTitle.trim() || chosenJob?.title || copy.generalJob;
      const resolvedCompanyName = companyName?.trim() || copy.companyFallback;
      const resolvedInterviewer = interviewer.trim() || 'HR Team';

      const payload: Record<string, any> = {
        company_id: activeCompanyId,
        company_name: resolvedCompanyName,
        candidate_id: candidateMatch.user_id,
        candidate_name: candidateMatch.full_name,
        job_position_id: chosenJob?.id || null,
        job_title: resolvedJobTitle,
        scheduled_at: scheduledAt,
        interviewer: resolvedInterviewer,
        mode,
        location: mode === 'presencial' ? cleanLocation : '',
        platform: mode === 'online' ? cleanPlatform : '',
        meeting_url: mode === 'online' ? cleanMeetingUrl : '',
        status: 'scheduled',
      };

      if (!supabase) {
        setFormError(copy.saveError);
        return;
      }

      let insertedRow: InterviewRow | null = null;

      const { data: fullInserted, error: fullError } = await supabase
        .from('interviews')
        .insert(payload)
        .select('*')
        .single();

      if (!fullError && fullInserted) {
        insertedRow = fullInserted as InterviewRow;
      } else {
        const basePayload = {
          company_id: activeCompanyId,
          candidate_id: candidateMatch.user_id,
          candidate_name: candidateMatch.full_name,
          job_position_id: chosenJob?.id || null,
          job_title: resolvedJobTitle,
          scheduled_at: scheduledAt,
          interviewer: resolvedInterviewer,
          status: 'scheduled',
        };
        const { data: baseInserted, error: baseError } = await supabase
          .from('interviews')
          .insert(basePayload)
          .select('*')
          .single();

        if (baseError || !baseInserted) {
          setFormError(fullError?.message || baseError?.message || copy.saveError);
          return;
        }

        insertedRow = {
          ...(baseInserted as InterviewRow),
          company_name: resolvedCompanyName,
          mode,
          location: mode === 'presencial' ? cleanLocation : '',
          platform: mode === 'online' ? cleanPlatform : '',
          meeting_url: mode === 'online' ? cleanMeetingUrl : '',
        };
      }

      setInterviews((prev) => [...prev, insertedRow!]);

      const modeLabelText = mode === 'presencial' ? copy.modePresencial : copy.modeOnline;
      const accessDetailsText =
        mode === 'presencial'
          ? `${copy.locationLabel}: ${cleanLocation}`
          : `${copy.platformLabel}: ${cleanPlatform} | ${copy.meetingUrlLabel}: ${cleanMeetingUrl}`;

      const notifTitle = `${resolvedCompanyName} — ${copy.modalTitle} (${resolvedJobTitle})`;
      const notifBody = `${resolvedCompanyName} | ${copy.jobLabel}: ${resolvedJobTitle} | ${copy.dateLabel}: ${scheduledAt} | ${copy.modeLabel}: ${modeLabelText} | ${accessDetailsText}`;

      await supabase.from('notifications').insert({
        user_id: candidateMatch.user_id,
        title: notifTitle,
        body: notifBody,
        is_read: false,
      });

      if (candidateMatch.email) {
        fetch('/api/interviews/notify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: candidateMatch.email,
            candidateName: candidateMatch.full_name,
            companyName: resolvedCompanyName,
            jobTitle: resolvedJobTitle,
            scheduledAt,
            interviewer: resolvedInterviewer,
            mode,
            location: mode === 'presencial' ? cleanLocation : '',
            platform: mode === 'online' ? cleanPlatform : '',
            meetingUrl: mode === 'online' ? cleanMeetingUrl : '',
          }),
        }).catch(() => {});
      }

      setBannerFeedback({ type: 'ok', text: copy.savedWithNotification });
      setModalOpen(false);
      resetModalFields();
    } catch {
      setFormError(copy.saveError);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setInterviews((prev) => prev.filter((item) => item.id !== id));
    if (supabase) {
      await supabase.from('interviews').delete().eq('id', id);
    }
  };

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="w-full max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">{copy.title}</h1>
          <p className="text-xs sm:text-sm text-gray-400 mt-1.5">{copy.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={handleOpenModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#6d28d9] hover:bg-[#7c3aed] text-xs font-bold text-white transition cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{copy.scheduleBtn}</span>
        </button>
      </div>

      {bannerFeedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center gap-2 ${
            bannerFeedback.type === 'ok'
              ? 'bg-emerald-950/35 border-emerald-500/30 text-emerald-300'
              : 'bg-red-950/35 border-red-500/30 text-red-300'
          }`}
        >
          {bannerFeedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{bannerFeedback.text}</span>
        </div>
      )}

      {interviews.length === 0 ? (
        <div className="rounded-2xl bg-[#0b0614] border border-white/[0.08] p-10 text-center text-xs text-gray-400">
          {copy.emptyState}
        </div>
      ) : (
        <div className="space-y-3">
          {interviews.map((item) => {
            const isOnline = item.mode === 'online';
            return (
              <div
                key={item.id}
                className="rounded-2xl bg-[#0b0614] border border-white/[0.08] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-sm font-bold text-white">{item.candidate_name}</h2>
                    {item.company_name && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/5 border border-white/10 text-[11px] text-gray-300">
                        <Building2 className="w-3 h-3 text-purple-400" />
                        {item.company_name}
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-purple-300">{item.job_title}</p>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-gray-400 pt-1">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-purple-400" />
                      {item.scheduled_at}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-purple-400" />
                      {item.interviewer}
                    </span>
                    {item.mode && (
                      <span className="inline-flex items-center gap-1.5 text-purple-200">
                        {isOnline ? (
                          <Video className="w-3.5 h-3.5 text-purple-400" />
                        ) : (
                          <MapPin className="w-3.5 h-3.5 text-purple-400" />
                        )}
                        {isOnline ? copy.modeOnline : copy.modePresencial}
                      </span>
                    )}
                  </div>

                  {!isOnline && item.location && (
                    <p className="text-xs text-gray-300">
                      <strong className="text-gray-400">{copy.locationLabel}:</strong> {item.location}
                    </p>
                  )}

                  {isOnline && (item.platform || item.meeting_url) && (
                    <div className="flex flex-wrap items-center gap-3 text-xs text-gray-300">
                      {item.platform && (
                        <span>
                          <strong className="text-gray-400">{copy.platformLabel}:</strong> {item.platform}
                        </span>
                      )}
                      {item.meeting_url && (
                        <a
                          href={item.meeting_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-purple-300 hover:text-purple-200 underline"
                        >
                          <LinkIcon className="w-3.5 h-3.5" />
                          <span>{item.meeting_url}</span>
                        </a>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="px-2.5 py-1 rounded-lg bg-purple-950/70 border border-purple-500/25 text-[11px] font-semibold text-purple-200">
                    {item.status}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-950/35 hover:bg-red-950/60 border border-red-500/25 text-xs font-semibold text-red-300 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{copy.deleteBtn}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateInterview}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-[#0c0716] border border-purple-500/35 p-6 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">{copy.modalTitle}</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-gray-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1">
              <label className="text-gray-300 font-semibold">{copy.candidateLabel}</label>
              <input
                type="text"
                required
                value={candidateNameInput}
                onChange={(e) => {
                  setCandidateNameInput(e.target.value);
                  if (candidateError) setCandidateError(null);
                }}
                placeholder={copy.candidatePlaceholder}
                className="w-full px-3.5 py-2 rounded-xl bg-[#080410] border border-purple-500/30 text-white placeholder-gray-500 focus:outline-none focus:border-purple-400"
              />
              {candidateError && (
                <p className="text-red-400 font-medium pt-0.5">{candidateError}</p>
              )}
              {!candidateError && matchedCandidate && (
                <p className="text-emerald-400 font-medium pt-0.5">
                  {copy.candidateMatchedPrefix} {matchedCandidate.full_name}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-gray-300 font-semibold">{copy.jobLabel}</label>
              {jobs.length > 0 && (
                <select
                  value={jobId}
                  onChange={(e) => setJobId(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#080410] border border-purple-500/30 text-white focus:outline-none"
                >
                  <option value="" className="bg-[#080410]">
                    — {copy.generalJob} —
                  </option>
                  {jobs.map((j) => (
                    <option key={j.id} value={j.id} className="bg-[#080410]">
                      {j.title}
                    </option>
                  ))}
                </select>
              )}
              <input
                type="text"
                value={customJobTitle}
                onChange={(e) => setCustomJobTitle(e.target.value)}
                placeholder={copy.customJobPlaceholder}
                className="w-full px-3.5 py-2 rounded-xl bg-[#080410] border border-purple-500/30 text-white placeholder-gray-500 focus:outline-none focus:border-purple-400"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-gray-300 font-semibold">{copy.dateLabel}</label>
                <input
                  type="datetime-local"
                  required
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#080410] border border-purple-500/30 text-white focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-gray-300 font-semibold">{copy.interviewerLabel}</label>
                <input
                  type="text"
                  value={interviewer}
                  onChange={(e) => setInterviewer(e.target.value)}
                  placeholder={copy.interviewerPlaceholder}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#080410] border border-purple-500/30 text-white placeholder-gray-500 focus:outline-none focus:border-purple-400"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-gray-300 font-semibold">{copy.modeLabel}</label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setMode('presencial');
                    setFormError(null);
                  }}
                  className={`px-3.5 py-2.5 rounded-xl border font-semibold flex items-center justify-center gap-2 transition cursor-pointer ${
                    mode === 'presencial'
                      ? 'bg-purple-600/30 border-purple-400 text-white'
                      : 'bg-[#080410] border-purple-500/20 text-gray-400 hover:text-white'
                  }`}
                >
                  <MapPin className="w-4 h-4" />
                  <span>{copy.modePresencial}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMode('online');
                    setFormError(null);
                  }}
                  className={`px-3.5 py-2.5 rounded-xl border font-semibold flex items-center justify-center gap-2 transition cursor-pointer ${
                    mode === 'online'
                      ? 'bg-purple-600/30 border-purple-400 text-white'
                      : 'bg-[#080410] border-purple-500/20 text-gray-400 hover:text-white'
                  }`}
                >
                  <Video className="w-4 h-4" />
                  <span>{copy.modeOnline}</span>
                </button>
              </div>
            </div>

            {mode === 'presencial' ? (
              <div className="space-y-1">
                <label className="text-gray-300 font-semibold">{copy.locationLabel}</label>
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder={copy.locationPlaceholder}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#080410] border border-purple-500/30 text-white placeholder-gray-500 focus:outline-none focus:border-purple-400"
                />
              </div>
            ) : (
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-gray-300 font-semibold">{copy.platformLabel}</label>
                  <input
                    type="text"
                    required
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value)}
                    placeholder={copy.platformPlaceholder}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#080410] border border-purple-500/30 text-white placeholder-gray-500 focus:outline-none focus:border-purple-400"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-gray-300 font-semibold">{copy.meetingUrlLabel}</label>
                  <input
                    type="url"
                    required
                    value={meetingUrl}
                    onChange={(e) => setMeetingUrl(e.target.value)}
                    placeholder={copy.meetingUrlPlaceholder}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#080410] border border-purple-500/30 text-white placeholder-gray-500 focus:outline-none focus:border-purple-400"
                  />
                </div>
              </div>
            )}

            {formError && (
              <p className="text-red-400 font-medium">{formError}</p>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 font-semibold cursor-pointer"
              >
                {copy.cancelBtn}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-xl bg-[#6d28d9] hover:bg-[#7c3aed] disabled:opacity-50 text-white font-bold cursor-pointer"
              >
                {saving ? copy.savingBtn : copy.saveBtn}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}