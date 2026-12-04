'use client';

import React, { useState, useEffect, useCallback, createContext, useContext, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import {
  Search,
  LayoutGrid,
  Users,
  Briefcase,
  Calendar,
  Bookmark,
  BarChart3,
  CreditCard,
  Settings,
  Building2,
  Bell,
  ChevronDown,
  Menu,
  X,
  Globe,
  LogOut,
  Sparkles,
  CheckCheck,
  MessageSquare
} from 'lucide-react';
import {
  supabase,
  fetchActiveCompanySubscription,
  type LangCode,
  type B2BPlanConfig
} from '@/lib/business-supabase';

interface CompanyNotificationItem {
  id: string;
  company_id?: string | null;
  candidate_id?: string | null;
  candidate_name?: string | null;
  job_id?: string | null;
  job_title?: string | null;
  title: string;
  message?: string | null;
  is_read: boolean;
  created_at?: string | null;
}

const BUSINESS_TRANSLATIONS: Record<LangCode, any> = {
  en: {
    accountSub: 'Company Account',
    planLabel: 'Plan',
    notificationsTitle: 'Notifications',
    notificationsEmpty: 'No application notifications yet.',
    markAllRead: 'Mark all read',
    nav: {
      findTalent: 'Find Talent',
      overview: 'Overview',
      companyProfile: 'Company Profile',
      candidates: 'Candidates',
      messages: 'Messages',
      jobPositions: 'Job Positions',
      interviews: 'Interviews',
      shortlisted: 'Shortlisted',
      analytics: 'Analytics',
      skillgapAi: 'SkillGap AI',
      teamManagement: 'Team Management',
      subscription: 'Subscription',
      settings: 'Settings',
      signOut: 'Sign Out'
    },
    findTalentPage: {
      pill: 'AI-POWERED RECRUITMENT',
      titlePrefix: 'Find the right talent with',
      titleHighlight: 'AI.',
      subtitle: 'Describe the professional you are looking for, or use filters to get instant AI-recommended candidates.',
      promptPlaceholder: 'Describe the employee you are looking for...',
      promptExample: 'e.g. "I need 20 Account Managers in Germany with 3+ years of experience and strong sales skills."',
      addRequirements: 'Add requirements',
      aiBrandBadge: 'SkillGap AI',
      findMatches: 'Find AI Matches',
      orFilters: 'Or use manual filters',
      filters: ['Job Title', 'Skills', 'Experience', 'Location', 'Languages', 'Education']
    }
  },
  pt: {
    accountSub: 'Conta Empresarial',
    planLabel: 'Plano',
    notificationsTitle: 'Notificações',
    notificationsEmpty: 'Ainda não há notificações de candidaturas.',
    markAllRead: 'Marcar como lidas',
    nav: {
      findTalent: 'Encontrar Talento',
      overview: 'Visão Geral',
      companyProfile: 'Perfil da Empresa',
      candidates: 'Candidatos',
      messages: 'Mensagens',
      jobPositions: 'Vagas',
      interviews: 'Entrevistas',
      shortlisted: 'Pré-Selecionados',
      analytics: 'Estatísticas',
      skillgapAi: 'SkillGap AI',
      teamManagement: 'Gestão de Equipa',
      subscription: 'Subscrição',
      settings: 'Definições',
      signOut: 'Terminar Sessão'
    },
    findTalentPage: {
      pill: 'RECRUTAMENTO POTENCIADO POR IA',
      titlePrefix: 'Encontra o talento certo com',
      titleHighlight: 'IA.',
      subtitle: 'Descreve o profissional que procuras ou usa filtros para obter candidatos recomendados por IA na hora.',
      promptPlaceholder: 'Descreve o colaborador que estás a procurar...',
      promptExample: 'ex: "Preciso de 20 Gestores de Conta na Alemanha com 3+ anos de experiência e fortes competências comerciais."',
      addRequirements: 'Adicionar requisitos',
      aiBrandBadge: 'SkillGap AI',
      findMatches: 'Encontrar Matches IA',
      orFilters: 'Ou usa filtros manuais',
      filters: ['Cargo', 'Competências', 'Experiência', 'Localização', 'Idiomas', 'Educação']
    }
  },
  es: {
    accountSub: 'Cuenta de Empresa',
    planLabel: 'Plan',
    notificationsTitle: 'Notificaciones',
    notificationsEmpty: 'Aún no hay notificaciones de postulaciones.',
    markAllRead: 'Marcar como leídas',
    nav: {
      findTalent: 'Buscar Talento',
      overview: 'Resumen',
      companyProfile: 'Perfil de Empresa',
      candidates: 'Candidatos',
      messages: 'Mensajes',
      jobPositions: 'Puestos',
      interviews: 'Entrevistas',
      shortlisted: 'Preseleccionados',
      analytics: 'Analítica',
      skillgapAi: 'SkillGap AI',
      teamManagement: 'Gestión de Equipo',
      subscription: 'Suscripción',
      settings: 'Ajustes',
      signOut: 'Cerrar Sesión'
    },
    findTalentPage: {
      pill: 'RECLUTAMIENTO CON IA',
      titlePrefix: 'Encuentra el talento ideal con',
      titleHighlight: 'IA.',
      subtitle: 'Describe al profesional que buscas o usa filtros para obtener candidatos recomendados por IA al instante.',
      promptPlaceholder: 'Describe al empleado que estás buscando...',
      promptExample: 'ej: "Necesito 20 Account Managers en Alemania con más de 3 años de experiencia y sólidas habilidades de ventas."',
      addRequirements: 'Añadir requisitos',
      aiBrandBadge: 'SkillGap AI',
      findMatches: 'Buscar Matches IA',
      orFilters: 'O usa filtros manuales',
      filters: ['Puesto', 'Habilidades', 'Experiencia', 'Ubicación', 'Idiomas', 'Educación']
    }
  },
  fr: {
    accountSub: 'Compte Entreprise',
    planLabel: 'Offre',
    notificationsTitle: 'Notifications',
    notificationsEmpty: 'Aucune notification de candidature pour le moment.',
    markAllRead: 'Tout marquer comme lu',
    nav: {
      findTalent: 'Trouver des Talents',
      overview: "Vue d'ensemble",
      companyProfile: 'Profil Entreprise',
      candidates: 'Candidats',
      messages: 'Messages',
      jobPositions: 'Postes',
      interviews: 'Entretiens',
      shortlisted: 'Présélectionnés',
      analytics: 'Analytique',
      skillgapAi: 'SkillGap AI',
      teamManagement: "Gestion d'Équipe",
      subscription: 'Abonnement',
      settings: 'Paramètres',
      signOut: 'Déconnexion'
    },
    findTalentPage: {
      pill: 'RECRUTEMENT PILOTÉ PAR IA',
      titlePrefix: "Trouvez le bon talent grâce à l'",
      titleHighlight: 'IA.',
      subtitle: 'Décrivez le profil recherché ou utilisez des filtres pour obtenir instantanément des candidats recommandés par IA.',
      promptPlaceholder: 'Décrivez le collaborateur que vous recherchez...',
      promptExample: 'ex : "Je recherche 20 Account Managers en Allemagne avec 3+ ans d\'expérience et de solides compétences commerciales."',
      addRequirements: 'Ajouter des critères',
      aiBrandBadge: 'SkillGap AI',
      findMatches: 'Trouver des Matches IA',
      orFilters: 'Ou utilisez des filtres manuels',
      filters: ['Poste', 'Compétences', 'Expérience', 'Localisation', 'Langues', 'Formation']
    }
  },
  de: {
    accountSub: 'Unternehmenskonto',
    planLabel: 'Tarif',
    notificationsTitle: 'Benachrichtigungen',
    notificationsEmpty: 'Noch keine Bewerbungsbenachrichtigungen.',
    markAllRead: 'Alle als gelesen markieren',
    nav: {
      findTalent: 'Talente Finden',
      overview: 'Übersicht',
      companyProfile: 'Unternehmensprofil',
      candidates: 'Kandidaten',
      messages: 'Nachrichten',
      jobPositions: 'Stellenpositionen',
      interviews: 'Interviews',
      shortlisted: 'Auswahlliste',
      analytics: 'Analytik',
      skillgapAi: 'SkillGap AI',
      teamManagement: 'Teamverwaltung',
      subscription: 'Abonnement',
      settings: 'Einstellungen',
      signOut: 'Abmelden'
    },
    findTalentPage: {
      pill: 'KI-GESTÜTZTES RECRUITING',
      titlePrefix: 'Finden Sie passende Talente mit',
      titleHighlight: 'KI.',
      subtitle: 'Beschreiben Sie die gesuchte Fachkraft oder nutzen Sie Filter für sofortige KI-Kandidatenvorschläge.',
      promptPlaceholder: 'Beschreiben Sie den gewünschten Mitarbeiter...',
      promptExample: 'z.B. "Ich suche 20 Account Manager in Deutschland mit 3+ Jahren Erfahrung und starker Vertriebskompetenz."',
      addRequirements: 'Anforderungen hinzufügen',
      aiBrandBadge: 'SkillGap AI',
      findMatches: 'KI-Matches Finden',
      orFilters: 'Oder manuelle Filter nutzen',
      filters: ['Jobtitel', 'Skills', 'Erfahrung', 'Standort', 'Sprachen', 'Ausbildung']
    }
  },
  ar: {
    accountSub: 'حساب شركة',
    planLabel: 'الباقة',
    notificationsTitle: 'الإشعارات',
    notificationsEmpty: 'لا توجد إشعارات تقديم حتى الآن.',
    markAllRead: 'تحديد الكل كمقروء',
    nav: {
      findTalent: 'البحث عن المواهب',
      overview: 'نظرة عامة',
      companyProfile: 'ملف الشركة',
      candidates: 'المرشحون',
      messages: 'الرسائل',
      jobPositions: 'الوظائف الشاغرة',
      interviews: 'المقابلات',
      shortlisted: 'القائمة المختصرة',
      analytics: 'الإحصاءات',
      skillgapAi: 'SkillGap AI',
      teamManagement: 'إدارة الفريق',
      subscription: 'الاشتراك',
      settings: 'الإعدادات',
      signOut: 'تسجيل الخروج'
    },
    findTalentPage: {
      pill: 'توظيف مدعوم بالذكاء الاصطناعي',
      titlePrefix: 'اعثر على الكفاءات المناسبة مع',
      titleHighlight: 'الذكاء الاصطناعي.',
      subtitle: 'صف الكادر الوظيفي المطلوب أو استخدم الفلاتر للحصول على مرشحين موصى بهم بالذكاء الاصطناعي فوراً.',
      promptPlaceholder: 'صف الموظف الذي تبحث عنه...',
      promptExample: 'مثال: "أحتاج إلى 20 مدير حسابات في ألمانيا بخبرة 3+ سنوات ومهارات بيع قوية."',
      addRequirements: 'إضافة متطلبات',
      aiBrandBadge: 'SkillGap AI',
      findMatches: 'إيجاد تطابقات الذكاء الاصطناعي',
      orFilters: 'أو استخدم الفلاتر اليدوية',
      filters: ['المسمى الوظيفي', 'المهارات', 'الخبرة', 'الموقع', 'اللغات', 'التعليم']
    }
  }
};

interface BusinessDashboardContextType {
  lang: LangCode;
  setLang: (lang: LangCode) => void;
  t: any;
  companyName: string;
  companyLogoUrl: string;
  activePlan: B2BPlanConfig | null;
  unreadMessagesCount: number;
  refreshSubscription: () => Promise<void>;
  refreshUnreadMessages: () => Promise<void>;
}

const BusinessDashboardContext = createContext<BusinessDashboardContextType>({
  lang: 'en',
  setLang: () => {},
  t: BUSINESS_TRANSLATIONS['en'],
  companyName: '',
  companyLogoUrl: '',
  activePlan: null,
  unreadMessagesCount: 0,
  refreshSubscription: async () => {},
  refreshUnreadMessages: async () => {}
});

export const useBusinessDashboardLang = () => useContext(BusinessDashboardContext);

const SIX_LANGUAGES: { code: LangCode; label: string }[] = [
  { code: 'en', label: 'EN' },
  { code: 'pt', label: 'PT' },
  { code: 'es', label: 'ES' },
  { code: 'fr', label: 'FR' },
  { code: 'de', label: 'DE' },
  { code: 'ar', label: 'AR' }
];

function resolveRegisteredCompanyName(compRow: any, profRow: any, user: any): string {
  const pd =
    profRow?.profile_data && typeof profRow.profile_data === 'object'
      ? profRow.profile_data
      : {};

  const candidates = [
    pd.commercialName,
    pd.companyName,
    pd.company_name,
    pd.tradeName,
    pd.officialName,
    pd.legalName,
    pd.name,
    profRow?.company_name,
    profRow?.name,
    compRow?.name,
    compRow?.company_name,
    user?.user_metadata?.company_name,
    user?.user_metadata?.companyName,
    user?.user_metadata?.full_name
  ];

  for (const item of candidates) {
    if (typeof item === 'string') {
      const clean = item.trim();
      if (clean && clean.toLowerCase() !== 'company') {
        return clean;
      }
    }
  }

  return '';
}

export default function BusinessDashboardLayout({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<LangCode>('en');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [companyName, setCompanyName] = useState<string>('');
  const [companyLogoUrl, setCompanyLogoUrl] = useState<string>('');
  const [activePlan, setActivePlan] = useState<B2BPlanConfig | null>(null);
  const [notifications, setNotifications] = useState<CompanyNotificationItem[]>([]);
  const [unreadMessagesCount, setUnreadMessagesCount] = useState<number>(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement | null>(null);
  const pathname = usePathname();
  const router = useRouter();
  const t = BUSINESS_TRANSLATIONS[lang] || BUSINESS_TRANSLATIONS['en'];
  const isRtl = lang === 'ar';

  const loadNotifications = useCallback(async () => {
    if (!supabase) return;
    const { data } = await supabase
      .from('company_notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(20);
    setNotifications((data as CompanyNotificationItem[]) || []);
  }, []);

  const refreshUnreadMessages = useCallback(async () => {
    if (!supabase) return;
    try {
      const { count, error } = await supabase
        .from('candidate_messages')
        .select('*', { count: 'exact', head: true })
        .eq('sender_role', 'candidate')
        .eq('is_read', false);

      if (!error && typeof count === 'number') {
        setUnreadMessagesCount(count);
      }
    } catch {
      // Ignora erro transitório
    }
  }, []);

  const loadWorkspaceData = useCallback(async () => {
    const sub = await fetchActiveCompanySubscription();
    setActivePlan(sub.plan);

    if (supabase) {
      const {
        data: { user }
      } = await supabase.auth.getUser();

      if (user) {
        const [compRes, profRes, dirRes] = await Promise.all([
          supabase.from('companies').select('*').eq('owner_id', user.id).maybeSingle(),
          supabase
            .from('business_company_profiles')
            .select('*')
            .eq('user_id', user.id)
            .maybeSingle(),
          fetch('/api/chat/participants').then((r) => (r.ok ? r.json() : null)).catch(() => null)
        ]);

        const apiCompany = Array.isArray(dirRes?.companies)
          ? dirRes.companies.find(
              (c: any) => c.userId === user.id || (compRes.data?.id && c.companyId === compRes.data.id)
            )
          : null;

        const resolvedName =
          resolveRegisteredCompanyName(compRes.data, profRes.data, user) ||
          (apiCompany?.name && apiCompany.name.toLowerCase() !== 'company' ? apiCompany.name : '') ||
          user.email?.split('@')[0] ||
          '';

        const resolvedLogo =
          profRes.data?.logo_url ||
          compRes.data?.logo_url ||
          apiCompany?.logoUrl ||
          '';

        setCompanyName(resolvedName);
        setCompanyLogoUrl(resolvedLogo);
      }
    }

    await Promise.all([loadNotifications(), refreshUnreadMessages()]);
  }, [loadNotifications, refreshUnreadMessages]);

  useEffect(() => {
    loadWorkspaceData();
  }, [loadWorkspaceData, pathname]);

  useEffect(() => {
    if (!supabase) return;
    const channel = supabase
      .channel('company-workspace-rt')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'company_notifications' },
        () => {
          loadNotifications();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'candidate_messages' },
        () => {
          refreshUnreadMessages();
        }
      )
      .subscribe();

    return () => {
      supabase?.removeChannel(channel);
    };
  }, [loadNotifications, refreshUnreadMessages]);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    if (notifOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [notifOpen]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const markAsRead = async (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    if (supabase) {
      await supabase.from('company_notifications').update({ is_read: true }).eq('id', id);
    }
  };

  const markAllAsRead = async () => {
    const unreadIds = notifications.filter((n) => !n.is_read).map((n) => n.id);
    if (unreadIds.length === 0) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    if (supabase) {
      await supabase.from('company_notifications').update({ is_read: true }).in('id', unreadIds);
    }
  };

  const handleNotificationClick = async (item: CompanyNotificationItem) => {
    if (!item.is_read) {
      await markAsRead(item.id);
    }
    setNotifOpen(false);
    const targetQuery = item.candidate_name || item.job_title || '';
    const href = targetQuery
      ? `/dashboard/business/candidates?q=${encodeURIComponent(targetQuery)}`
      : '/dashboard/business/candidates';
    router.push(href);
  };

  const msgBadgeText =
    unreadMessagesCount > 0
      ? unreadMessagesCount > 99
        ? '99+'
        : String(unreadMessagesCount)
      : undefined;

  const primaryNav = [
    { href: '/dashboard/business', label: t.nav.findTalent, icon: Search },
    { href: '/dashboard/business/overview', label: t.nav.overview, icon: LayoutGrid },
    { href: '/dashboard/business/company-profile', label: t.nav.companyProfile, icon: Building2 },
    { href: '/dashboard/business/candidates', label: t.nav.candidates, icon: Users },
    {
      href: '/dashboard/business/messages',
      label: t.nav.messages,
      icon: MessageSquare,
      badge: msgBadgeText
    },
    { href: '/dashboard/business/job-positions', label: t.nav.jobPositions, icon: Briefcase },
    { href: '/dashboard/business/interviews', label: t.nav.interviews, icon: Calendar },
    { href: '/dashboard/business/shortlisted', label: t.nav.shortlisted, icon: Bookmark },
    { href: '/dashboard/business/analytics', label: t.nav.analytics, icon: BarChart3 },
    { href: '/dashboard/business/skillgap-ai', label: t.nav.skillgapAi, icon: Sparkles }
  ];

  const secondaryNav = [
    { href: '/dashboard/business/team', label: t.nav.teamManagement, icon: Users },
    { href: '/dashboard/business/subscription', label: t.nav.subscription, icon: CreditCard },
    { href: '/dashboard/business/settings', label: t.nav.settings, icon: Settings }
  ];

  const isActive = (href: string) => pathname === href.split('?')[0];

  return (
    <BusinessDashboardContext.Provider
      value={{
        lang,
        setLang,
        t,
        companyName,
        companyLogoUrl,
        activePlan,
        unreadMessagesCount,
        refreshSubscription: loadWorkspaceData,
        refreshUnreadMessages
      }}
    >
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className="min-h-screen bg-[#05020a] text-white flex overflow-x-hidden font-sans selection:bg-purple-600 selection:text-white"
      >
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm z-40 lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
          />
        )}

        <aside
          className={`fixed lg:static inset-y-0 ${
            isRtl ? 'right-0' : 'left-0'
          } z-50 w-64 max-w-[82vw] bg-[#07030e] border-white/[0.06] ${
            isRtl ? 'border-l' : 'border-r'
          } flex flex-col justify-between transition-transform duration-300 ease-in-out ${
            mobileMenuOpen
              ? 'translate-x-0'
              : isRtl
              ? 'translate-x-full lg:translate-x-0'
              : '-translate-x-full lg:translate-x-0'
          }`}
        >
          <div className="overflow-y-auto">
            <div className="px-5 pt-6 pb-5 flex items-center justify-between gap-2">
              <Link href={`/?lang=${lang}`} className="flex items-center gap-3 min-w-0">
                <div className="relative w-9 h-9 flex-shrink-0 flex items-center justify-center rounded-xl bg-purple-950/40 border border-purple-500/40 shadow-lg shadow-purple-900/50 p-1">
                  <Image
                    src="/images/logo-icon.png"
                    alt="Logotipo SkillGap"
                    width={36}
                    height={36}
                    priority
                    className="w-full h-full object-contain"
                  />
                </div>
                <span className="text-lg font-extrabold tracking-wider whitespace-nowrap bg-gradient-to-r from-purple-400 via-indigo-300 to-purple-500 bg-clip-text text-transparent">
                  SKILLGAP
                </span>
              </Link>

              <button
                onClick={() => setMobileMenuOpen(false)}
                className="lg:hidden p-1.5 rounded-lg text-gray-400 hover:text-white shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <nav className="px-3 space-y-1">
              {primaryNav.map(({ href, label, icon: Icon, badge }: any) => {
                const active = isActive(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[13px] font-medium transition-all ${
                      active
                        ? 'bg-[#6d28d9] text-white shadow-md shadow-purple-900/40'
                        : 'text-gray-300/90 hover:bg-white/[0.04] hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-gray-400'}`} />
                      <span className="truncate">{label}</span>
                    </div>
                    {badge && (
                      <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-purple-600 text-white shrink-0">
                        {badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            <div className="my-4 mx-4 border-t border-white/[0.06]" />

            <nav className="px-3 space-y-1">
              {secondaryNav.map(({ href, label, icon: Icon }) => {
                const active = isActive(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-medium transition-all ${
                      active
                        ? 'bg-[#6d28d9] text-white'
                        : 'text-gray-300/90 hover:bg-white/[0.04] hover:text-white'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-gray-400'}`} />
                    <span className="truncate">{label}</span>
                  </Link>
                );
              })}

              <Link
                href={`/?lang=${lang}`}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-medium text-red-400/80 hover:bg-red-950/30 hover:text-red-300 transition-all"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.nav.signOut}</span>
              </Link>
            </nav>
          </div>

          <div className="p-3 border-t border-white/[0.06]">
            <Link
              href="/dashboard/business/company-profile"
              className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-[#0d0718] border border-white/[0.06] hover:border-purple-500/35 transition"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-[#160d29] border border-purple-500/20 flex items-center justify-center text-gray-300 shrink-0 overflow-hidden">
                  {companyLogoUrl ? (
                    <img
                      src={companyLogoUrl}
                      alt={companyName || 'Company Logo'}
                      className="w-full h-full object-contain p-0.5"
                    />
                  ) : (
                    <Building2 className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white truncate">
                    {companyName || t.accountSub}
                  </p>
                  <p className="text-[11px] text-purple-300 truncate">
                    {activePlan ? `${t.planLabel}: ${activePlan.name}` : t.accountSub}
                  </p>
                </div>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-gray-500 shrink-0" />
            </Link>
          </div>
        </aside>

        <div className="flex-1 flex flex-col min-w-0 bg-[#05020a]">
          <header className="px-4 sm:px-6 py-4 flex items-center justify-between gap-2 sm:gap-4">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-lg bg-white/5 text-gray-300 hover:text-white shrink-0"
              >
                <Menu className="w-5 h-5" />
              </button>

              {(companyLogoUrl || companyName) && (
                <Link
                  href="/dashboard/business/company-profile"
                  className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-[#0d0718] border border-purple-500/30 hover:border-purple-400 transition min-w-0"
                >
                  {companyLogoUrl ? (
                    <img
                      src={companyLogoUrl}
                      alt={companyName || 'Company Logo'}
                      className="w-7 h-7 rounded-lg object-contain bg-white/5 shrink-0"
                    />
                  ) : (
                    <Building2 className="w-4 h-4 text-purple-300 shrink-0" />
                  )}
                  <span className="text-xs font-bold text-white truncate max-w-[140px] sm:max-w-[240px]">
                    {companyName || t.accountSub}
                  </span>
                </Link>
              )}
            </div>

            <div className={`flex items-center gap-2 sm:gap-3 shrink-0 ${isRtl ? 'mr-auto' : 'ml-auto'}`}>
              <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#0e081a] border border-purple-500/25 shrink-0">
                <Globe className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                <select
                  aria-label="Language"
                  value={lang}
                  onChange={(e) => setLang(e.target.value as LangCode)}
                  className="bg-transparent text-xs font-semibold text-white focus:outline-none cursor-pointer"
                >
                  {SIX_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code} className="bg-[#0e081a] text-white">
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>

              <div ref={notifRef} className="relative shrink-0">
                <button
                  type="button"
                  aria-label={t.notificationsTitle}
                  onClick={() => setNotifOpen((prev) => !prev)}
                  className="relative p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/[0.04] transition cursor-pointer"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-purple-600 text-[10px] font-bold text-white flex items-center justify-center">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div
                    className={`fixed sm:absolute top-16 sm:top-full mt-2 ${
                      isRtl ? 'left-4 sm:left-0' : 'right-4 sm:right-0'
                    } w-[calc(100vw-2rem)] sm:w-80 rounded-2xl bg-[#0d0718] border border-purple-500/35 shadow-2xl z-50 overflow-hidden`}
                  >
                    <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white">{t.notificationsTitle}</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllAsRead}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-purple-300 hover:text-white cursor-pointer"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          <span>{t.markAllRead}</span>
                        </button>
                      )}
                    </div>

                    <div className="max-h-80 overflow-y-auto divide-y divide-white/[0.06]">
                      {notifications.length === 0 ? (
                        <p className="p-5 text-center text-xs text-gray-400">
                          {t.notificationsEmpty}
                        </p>
                      ) : (
                        notifications.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleNotificationClick(item)}
                            className={`w-full text-start px-4 py-3 hover:bg-white/[0.04] transition flex items-start gap-2.5 cursor-pointer ${
                              !item.is_read ? 'bg-purple-950/25' : ''
                            }`}
                          >
                            <span
                              className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                                !item.is_read ? 'bg-purple-400' : 'bg-transparent'
                              }`}
                            />
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <p className="text-xs font-bold text-white truncate">{item.title}</p>
                              {item.message && (
                                <p className="text-[11px] text-gray-300 line-clamp-2">
                                  {item.message}
                                </p>
                              )}
                              {item.created_at && (
                                <p className="text-[10px] text-gray-500">
                                  {item.created_at.slice(0, 16).replace('T', ' ')}
                                </p>
                              )}
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>

          <main className="flex-1 px-4 sm:px-6 pb-8 flex flex-col min-w-0">{children}</main>
        </div>
      </div>
    </BusinessDashboardContext.Provider>
  );
}