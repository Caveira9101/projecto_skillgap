'use client';

import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  Plus,
  MapPin,
  Layers,
  Trash2,
  X,
  Users,
  Clock,
  Laptop,
  AlertCircle
} from 'lucide-react';
import { supabase, type LangCode } from '@/lib/business-supabase';
import { useBusinessDashboardLang } from '../layout';

interface JobPositionItem {
  id: string;
  company_id?: string | null;
  company_name?: string | null;
  title: string;
  department: string;
  location: string;
  work_mode?: string | null;
  job_type?: string | null;
  experience_level?: string | null;
  vacancies_count?: number | null;
  description?: string | null;
  requirements?: string | null;
  status: string;
  required_skills: string[];
  created_at?: string;
}

const JOBS_COPY: Record<
  LangCode,
  {
    title: string;
    subtitle: string;
    newJobBtn: string;
    limitBadge: string;
    unlimitedLabel: string;
    emptyState: string;
    modalTitle: string;
    jobTitleLabel: string;
    departmentLabel: string;
    locationLabel: string;
    workModeLabel: string;
    modePresencial: string;
    modeRemoto: string;
    modeHibrido: string;
    jobTypeLabel: string;
    jobTypePlaceholder: string;
    experienceLabel: string;
    experiencePlaceholder: string;
    vacanciesLabel: string;
    descriptionLabel: string;
    descriptionPlaceholder: string;
    requirementsLabel: string;
    requirementsPlaceholder: string;
    skillsLabel: string;
    skillsPlaceholder: string;
    vacanciesUnit: string;
    createBtn: string;
    publishingBtn: string;
    cancelBtn: string;
    deleteBtn: string;
    statusActive: string;
    publishError: string;
  }
> = {
  en: {
    title: 'Job Positions',
    subtitle: 'Create and manage active job openings synced with your Supabase database.',
    newJobBtn: 'New Job Position',
    limitBadge: 'Active jobs used:',
    unlimitedLabel: 'Unlimited',
    emptyState: 'No job positions registered in Supabase yet.',
    modalTitle: 'Create Job Position',
    jobTitleLabel: 'Job Title',
    departmentLabel: 'Department',
    locationLabel: 'Location',
    workModeLabel: 'Work Mode',
    modePresencial: 'On-site',
    modeRemoto: 'Remote',
    modeHibrido: 'Hybrid',
    jobTypeLabel: 'Contract / Job Type',
    jobTypePlaceholder: 'e.g. Full-time, Part-time, Internship',
    experienceLabel: 'Required Experience',
    experiencePlaceholder: 'e.g. 2+ years, Junior, Mid-level, Senior',
    vacanciesLabel: 'Number of Vacancies',
    descriptionLabel: 'Job Description & Responsibilities',
    descriptionPlaceholder: 'Describe the role, daily tasks, team context, and benefits...',
    requirementsLabel: 'Requirements & Qualifications',
    requirementsPlaceholder: 'List education, certifications, languages, and mandatory criteria...',
    skillsLabel: 'Required Skills (comma-separated)',
    skillsPlaceholder: 'e.g. Sales, Account Management, English',
    vacanciesUnit: 'openings',
    createBtn: 'Publish Job Position',
    publishingBtn: 'Publishing...',
    cancelBtn: 'Cancel',
    deleteBtn: 'Remove',
    statusActive: 'Active',
    publishError: 'Could not publish job position. Check Supabase connection or permissions.'
  },
  pt: {
    title: 'Vagas',
    subtitle: 'Cria e gere as vagas ativas sincronizadas com a tua base de dados Supabase.',
    newJobBtn: 'Nova Vaga',
    limitBadge: 'Vagas ativas utilizadas:',
    unlimitedLabel: 'Ilimitado',
    emptyState: 'Ainda não existem vagas registadas no Supabase.',
    modalTitle: 'Criar Nova Vaga',
    jobTitleLabel: 'Título da Vaga',
    departmentLabel: 'Departamento',
    locationLabel: 'Localização',
    workModeLabel: 'Modalidade de Trabalho',
    modePresencial: 'Presencial',
    modeRemoto: 'Remoto',
    modeHibrido: 'Híbrido',
    jobTypeLabel: 'Tipo de Contrato',
    jobTypePlaceholder: 'ex: Tempo Integral, Meio Período, Estágio',
    experienceLabel: 'Experiência Exigida',
    experiencePlaceholder: 'ex: 2+ anos, Júnior, Pleno, Sénior',
    vacanciesLabel: 'Número de Vagas a Preencher',
    descriptionLabel: 'Descrição da Vaga e Responsabilidades',
    descriptionPlaceholder: 'Descreve a função, atividades diárias, contexto da equipa e benefícios...',
    requirementsLabel: 'Requisitos e Qualificações',
    requirementsPlaceholder: 'Indica formação académica, certificações, idiomas e critérios obrigatórios...',
    skillsLabel: 'Competências Exigidas (separadas por vírgula)',
    skillsPlaceholder: 'ex: Vendas, Gestão de Conta, Inglês',
    vacanciesUnit: 'vagas',
    createBtn: 'Publicar Vaga',
    publishingBtn: 'A publicar...',
    cancelBtn: 'Cancelar',
    deleteBtn: 'Remover',
    statusActive: 'Ativa',
    publishError: 'Não foi possível publicar a vaga. Verifica a ligação ou permissões no Supabase.'
  },
  es: {
    title: 'Puestos',
    subtitle: 'Crea y gestiona las vacantes activas sincronizadas con tu base de datos Supabase.',
    newJobBtn: 'Nuevo Puesto',
    limitBadge: 'Puestos activos usados:',
    unlimitedLabel: 'Ilimitado',
    emptyState: 'Aún no hay puestos registrados en Supabase.',
    modalTitle: 'Crear Nuevo Puesto',
    jobTitleLabel: 'Título del Puesto',
    departmentLabel: 'Departamento',
    locationLabel: 'Ubicación',
    workModeLabel: 'Modalidad de Trabajo',
    modePresencial: 'Presencial',
    modeRemoto: 'Remoto',
    modeHibrido: 'Híbrido',
    jobTypeLabel: 'Tipo de Contrato',
    jobTypePlaceholder: 'ej: Tiempo Completo, Medio Tiempo, Prácticas',
    experienceLabel: 'Experiencia Requerida',
    experiencePlaceholder: 'ej: 2+ años, Junior, Semi-Senior, Senior',
    vacanciesLabel: 'Plazas Disponibles',
    descriptionLabel: 'Descripción del Puesto y Responsabilidades',
    descriptionPlaceholder: 'Describe el rol, tareas diarias, equipo y beneficios...',
    requirementsLabel: 'Requisitos y Calificaciones',
    requirementsPlaceholder: 'Indica estudios, certificaciones, idiomas y criterios obligatorios...',
    skillsLabel: 'Habilidades Requeridas (separadas por coma)',
    skillsPlaceholder: 'ej: Ventas, Gestión de Cuentas, Inglés',
    vacanciesUnit: 'plazas',
    createBtn: 'Publicar Puesto',
    publishingBtn: 'Publicando...',
    cancelBtn: 'Cancelar',
    deleteBtn: 'Eliminar',
    statusActive: 'Activo',
    publishError: 'No se pudo publicar el puesto. Revisa la conexión o permisos en Supabase.'
  },
  fr: {
    title: 'Postes',
    subtitle: 'Créez et gérez les offres actives synchronisées avec votre base de données Supabase.',
    newJobBtn: 'Nouveau Poste',
    limitBadge: 'Postes actifs utilisés :',
    unlimitedLabel: 'Illimité',
    emptyState: 'Aucun poste enregistré dans Supabase pour le moment.',
    modalTitle: 'Créer un Poste',
    jobTitleLabel: 'Intitulé du Poste',
    departmentLabel: 'Département',
    locationLabel: 'Localisation',
    workModeLabel: 'Modalité de Travail',
    modePresencial: 'Présentiel',
    modeRemoto: 'Télétravail',
    modeHibrido: 'Hybride',
    jobTypeLabel: 'Type de Contrat',
    jobTypePlaceholder: 'ex : Temps plein, Temps partiel, Stage',
    experienceLabel: 'Expérience Requise',
    experiencePlaceholder: 'ex : 2+ ans, Junior, Confirmé, Senior',
    vacanciesLabel: 'Nombre de Postes à Pourvoir',
    descriptionLabel: 'Description du Poste et Missions',
    descriptionPlaceholder: 'Décrivez le rôle, les missions quotidiennes et les avantages...',
    requirementsLabel: 'Prérequis et Qualifications',
    requirementsPlaceholder: 'Indiquez diplômes, certifications, langues et critères obligatoires...',
    skillsLabel: 'Compétences Requises (séparées par des virgules)',
    skillsPlaceholder: 'ex : Vente, Gestion de Compte, Anglais',
    vacanciesUnit: 'postes',
    createBtn: 'Publier le Poste',
    publishingBtn: 'Publication...',
    cancelBtn: 'Annuler',
    deleteBtn: 'Supprimer',
    statusActive: 'Actif',
    publishError: 'Impossible de publier le poste. Vérifiez Supabase.'
  },
  de: {
    title: 'Stellenpositionen',
    subtitle: 'Erstellen und verwalten Sie aktive Stellenanzeigen aus Ihrer Supabase-Datenbank.',
    newJobBtn: 'Neue Stelle',
    limitBadge: 'Genutzte aktive Stellen:',
    unlimitedLabel: 'Unbegrenzt',
    emptyState: 'Noch keine Stellenpositionen in Supabase registriert.',
    modalTitle: 'Neue Stelle Erstellen',
    jobTitleLabel: 'Stellentitel',
    departmentLabel: 'Abteilung',
    locationLabel: 'Standort',
    workModeLabel: 'Arbeitsmodell',
    modePresencial: 'Vor Ort',
    modeRemoto: 'Remote',
    modeHibrido: 'Hybrid',
    jobTypeLabel: 'Vertragsart',
    jobTypePlaceholder: 'z.B. Vollzeit, Teilzeit, Praktikum',
    experienceLabel: 'Erforderliche Erfahrung',
    experiencePlaceholder: 'z.B. 2+ Jahre, Junior, Mid-Level, Senior',
    vacanciesLabel: 'Anzahl offener Stellen',
    descriptionLabel: 'Stellenbeschreibung & Aufgaben',
    descriptionPlaceholder: 'Beschreiben Sie Rolle, tägliche Aufgaben, Team und Vorteile...',
    requirementsLabel: 'Anforderungen & Qualifikationen',
    requirementsPlaceholder: 'Nennen Sie Ausbildung, Zertifikate, Sprachen und Pflichtkriterien...',
    skillsLabel: 'Erforderliche Skills (kommagetrennt)',
    skillsPlaceholder: 'z.B. Vertrieb, Account Management, Englisch',
    vacanciesUnit: 'Stellen',
    createBtn: 'Stelle Veröffentlichen',
    publishingBtn: 'Wird veröffentlicht...',
    cancelBtn: 'Abbrechen',
    deleteBtn: 'Entfernen',
    statusActive: 'Aktiv',
    publishError: 'Stelle konnte nicht veröffentlicht werden. Prüfen Sie Supabase.'
  },
  ar: {
    title: 'الوظائف الشاغرة',
    subtitle: 'أنشئ وأدر الوظائف النشطة المتزامنة مع قاعدة بيانات Supabase.',
    newJobBtn: 'وظيفة جديدة',
    limitBadge: 'الوظائف النشطة المستخدمة:',
    unlimitedLabel: 'غير محدود',
    emptyState: 'لا توجد وظائف مسجلة في Supabase حتى الآن.',
    modalTitle: 'إنشاء وظيفة جديدة',
    jobTitleLabel: 'المسمى الوظيفي',
    departmentLabel: 'القسم',
    locationLabel: 'الموقع',
    workModeLabel: 'نمط العمل',
    modePresencial: 'حضوري',
    modeRemoto: 'عن بُعد',
    modeHibrido: 'هجين',
    jobTypeLabel: 'نوع العقد',
    jobTypePlaceholder: 'مثال: دوام كامل، دوام جزئي، تدريب',
    experienceLabel: 'الخبرة المطلوبة',
    experiencePlaceholder: 'مثال: سنتان فأكثر، مبتدئ، متوسط، خبير',
    vacanciesLabel: 'عدد الشواغر المطلوبة',
    descriptionLabel: 'وصف الوظيفة والمسؤوليات',
    descriptionPlaceholder: 'اشرح الدور الوظيفي والمهام اليومية وبيئة العمل والمزايا...',
    requirementsLabel: 'المتطلبات والمؤهلات',
    requirementsPlaceholder: 'اذكر المؤهل العلمي والشهادات واللغات والمعايير الأساسية...',
    skillsLabel: 'المهارات المطلوبة (مفصولة بفاصلة)',
    skillsPlaceholder: 'مثال: المبيعات، إدارة الحسابات، الإنجليزية',
    vacanciesUnit: 'شواغر',
    createBtn: 'نشر الوظيفة',
    publishingBtn: 'جاري النشر...',
    cancelBtn: 'إلغاء',
    deleteBtn: 'حذف',
    statusActive: 'نشط',
    publishError: 'تعذر نشر الوظيفة. يرجى التحقق من اتصال Supabase.'
  }
};

export default function BusinessJobPositionsPage() {
  const { lang } = useBusinessDashboardLang();
  const copy = JOBS_COPY[lang] || JOBS_COPY.en;
  const isRtl = lang === 'ar';

  const [jobs, setJobs] = useState<JobPositionItem[]>([]);
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [department, setDepartment] = useState('');
  const [location, setLocation] = useState('');
  const [workMode, setWorkMode] = useState<'presencial' | 'remoto' | 'hibrido'>('presencial');
  const [jobType, setJobType] = useState('');
  const [experienceLevel, setExperienceLevel] = useState('');
  const [vacanciesCount, setVacanciesCount] = useState(1);
  const [description, setDescription] = useState('');
  const [requirements, setRequirements] = useState('');
  const [skillsInput, setSkillsInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const formatWorkMode = (mode?: string | null) => {
    if (mode === 'remoto' || mode === 'remote') return copy.modeRemoto;
    if (mode === 'hibrido' || mode === 'hybrid') return copy.modeHibrido;
    return copy.modePresencial;
  };

  useEffect(() => {
    async function loadJobs() {
      if (!supabase) return;
      const { data } = await supabase
        .from('job_positions')
        .select('*')
        .order('created_at', { ascending: false });
      setJobs((data as JobPositionItem[]) || []);
    }

    loadJobs();
  }, []);

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || saving) return;
    setSaving(true);
    setErrorMsg(null);

    const parsedSkills = skillsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      if (!supabase) throw new Error('Supabase not configured');

      let resolvedCompanyId: string | null = null;
      let resolvedCompanyName: string | null = null;

      const { data: authData } = await supabase.auth.getUser();
      const uid = authData?.user?.id;
      if (uid) {
        resolvedCompanyId = uid;
        const { data: compRow } = await supabase
          .from('companies')
          .select('id,name')
          .eq('id', uid)
          .maybeSingle();

        if (compRow?.name) {
          resolvedCompanyName = compRow.name;
        } else {
          resolvedCompanyName =
            authData?.user?.user_metadata?.company_name ||
            authData?.user?.user_metadata?.full_name ||
            'SkillGap Partner Company';
        }
      }

      const payload = {
        company_id: resolvedCompanyId,
        company_name: resolvedCompanyName,
        title: title.trim(),
        department: department.trim() || 'General',
        location: location.trim() || 'Remote',
        work_mode: workMode,
        job_type: jobType.trim() || 'Full-time',
        experience_level: experienceLevel.trim() || '',
        vacancies_count: Math.max(1, Number(vacanciesCount) || 1),
        description: description.trim(),
        requirements: requirements.trim(),
        status: 'active',
        required_skills: parsedSkills,
      };

      const { data, error } = await supabase
        .from('job_positions')
        .insert(payload)
        .select('*')
        .single();

      if (error || !data) {
        throw error || new Error('Insert failed');
      }

      setJobs((prev) => [data as JobPositionItem, ...prev]);

      setTitle('');
      setDepartment('');
      setLocation('');
      setWorkMode('presencial');
      setJobType('');
      setExperienceLevel('');
      setVacanciesCount(1);
      setDescription('');
      setRequirements('');
      setSkillsInput('');
      setModalOpen(false);
    } catch (err: any) {
      setErrorMsg(err?.message ? `${copy.publishError} (${err.message})` : copy.publishError);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteJob = async (id: string) => {
    setJobs((prev) => prev.filter((j) => j.id !== id));
    if (supabase) {
      await supabase.from('job_positions').delete().eq('id', id);
    }
  };

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="w-full max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">{copy.title}</h1>
          <p className="text-xs sm:text-sm text-gray-400 mt-1.5">{copy.subtitle}</p>
        </div>

        <div className="flex items-center gap-3">
          <span className="px-3 py-2 rounded-xl bg-[#0b0614] border border-purple-500/25 text-xs text-gray-300">
            {copy.limitBadge}{' '}
            <strong className="text-white">
              {jobs.length} / {copy.unlimitedLabel}
            </strong>
          </span>

          <button
            type="button"
            onClick={() => {
              setErrorMsg(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#6d28d9] hover:bg-[#7c3aed] text-xs font-bold text-white transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{copy.newJobBtn}</span>
          </button>
        </div>
      </div>

      {jobs.length === 0 ? (
        <div className="rounded-2xl bg-[#0b0614] border border-white/[0.08] p-10 text-center text-xs text-gray-400">
          {copy.emptyState}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {jobs.map((job) => (
            <div
              key={job.id}
              className="rounded-2xl bg-[#0b0614] border border-white/[0.08] p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-[#1a0d33] border border-purple-500/30 flex items-center justify-center text-purple-300 shrink-0">
                      <Briefcase className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-sm font-bold text-white">{job.title}</h2>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-gray-400 mt-0.5">
                        <span className="inline-flex items-center gap-1">
                          <Layers className="w-3 h-3 text-purple-400" />
                          {job.department}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-purple-400" />
                          {job.location}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Laptop className="w-3 h-3 text-purple-400" />
                          {formatWorkMode(job.work_mode)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-950/70 border border-emerald-500/35 text-[11px] font-semibold text-emerald-300 shrink-0">
                    {copy.statusActive}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[11px] text-gray-300">
                  {job.job_type && (
                    <span className="px-2 py-0.5 rounded bg-white/5 border border-white/10">
                      {job.job_type}
                    </span>
                  )}
                  {job.experience_level && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/5 border border-white/10">
                      <Clock className="w-3 h-3 text-purple-400" />
                      {job.experience_level}
                    </span>
                  )}
                  {typeof job.vacancies_count === 'number' && job.vacancies_count > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/5 border border-white/10">
                      <Users className="w-3 h-3 text-purple-400" />
                      {job.vacancies_count} {copy.vacanciesUnit}
                    </span>
                  )}
                </div>

                {job.description && (
                  <p className="text-xs text-gray-300 line-clamp-2 leading-relaxed">
                    {job.description}
                  </p>
                )}

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {(job.required_skills || []).map((sk) => (
                    <span
                      key={sk}
                      className="px-2 py-0.5 rounded bg-purple-950/70 border border-purple-500/25 text-[11px] text-purple-200"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-white/[0.06] flex justify-end">
                <button
                  type="button"
                  onClick={() => handleDeleteJob(job.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-950/35 hover:bg-red-950/60 border border-red-500/25 text-xs font-semibold text-red-300 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{copy.deleteBtn}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleCreateJob}
            className="w-full max-w-2xl rounded-2xl bg-[#0c0716] border border-purple-500/35 p-6 space-y-4 text-xs my-8 max-h-[90vh] overflow-y-auto"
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

            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-950/40 border border-red-500/35 text-red-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <label className="text-gray-300 font-semibold">{copy.jobTitleLabel} *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#080410] border border-purple-500/30 text-white focus:outline-none focus:border-purple-400"
                />
              </div>

              <div className="space-y-1">
                <label className="text-gray-300 font-semibold">{copy.departmentLabel}</label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#080410] border border-purple-500/30 text-white focus:outline-none focus:border-purple-400"
                />
              </div>

              <div className="space-y-1">
                <label className="text-gray-300 font-semibold">{copy.locationLabel}</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#080410] border border-purple-500/30 text-white focus:outline-none focus:border-purple-400"
                />
              </div>

              <div className="space-y-1">
                <label className="text-gray-300 font-semibold">{copy.workModeLabel}</label>
                <select
                  value={workMode}
                  onChange={(e) =>
                    setWorkMode(e.target.value as 'presencial' | 'remoto' | 'hibrido')
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-[#080410] border border-purple-500/30 text-white focus:outline-none focus:border-purple-400"
                >
                  <option value="presencial">{copy.modePresencial}</option>
                  <option value="remoto">{copy.modeRemoto}</option>
                  <option value="hibrido">{copy.modeHibrido}</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-gray-300 font-semibold">{copy.jobTypeLabel}</label>
                <input
                  type="text"
                  value={jobType}
                  onChange={(e) => setJobType(e.target.value)}
                  placeholder={copy.jobTypePlaceholder}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#080410] border border-purple-500/30 text-white placeholder-gray-500 focus:outline-none focus:border-purple-400"
                />
              </div>

              <div className="space-y-1">
                <label className="text-gray-300 font-semibold">{copy.experienceLabel}</label>
                <input
                  type="text"
                  value={experienceLevel}
                  onChange={(e) => setExperienceLevel(e.target.value)}
                  placeholder={copy.experiencePlaceholder}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#080410] border border-purple-500/30 text-white placeholder-gray-500 focus:outline-none focus:border-purple-400"
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label className="text-gray-300 font-semibold">{copy.vacanciesLabel}</label>
                <input
                  type="number"
                  min={1}
                  value={vacanciesCount}
                  onChange={(e) => setVacanciesCount(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#080410] border border-purple-500/30 text-white focus:outline-none focus:border-purple-400"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-gray-300 font-semibold">{copy.descriptionLabel}</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={copy.descriptionPlaceholder}
                className="w-full px-3.5 py-2 rounded-xl bg-[#080410] border border-purple-500/30 text-white placeholder-gray-500 focus:outline-none focus:border-purple-400"
              />
            </div>

            <div className="space-y-1">
              <label className="text-gray-300 font-semibold">{copy.requirementsLabel}</label>
              <textarea
                rows={3}
                value={requirements}
                onChange={(e) => setRequirements(e.target.value)}
                placeholder={copy.requirementsPlaceholder}
                className="w-full px-3.5 py-2 rounded-xl bg-[#080410] border border-purple-500/30 text-white placeholder-gray-500 focus:outline-none focus:border-purple-400"
              />
            </div>

            <div className="space-y-1">
              <label className="text-gray-300 font-semibold">{copy.skillsLabel}</label>
              <input
                type="text"
                value={skillsInput}
                onChange={(e) => setSkillsInput(e.target.value)}
                placeholder={copy.skillsPlaceholder}
                className="w-full px-3.5 py-2 rounded-xl bg-[#080410] border border-purple-500/30 text-white placeholder-gray-500 focus:outline-none focus:border-purple-400"
              />
            </div>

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
                {saving ? copy.publishingBtn : copy.createBtn}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}