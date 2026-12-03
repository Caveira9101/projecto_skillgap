'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Bell,
  CheckCheck,
  MailOpen,
  Sparkles,
  RefreshCw,
  Trash2,
  Calendar,
  MapPin,
  Video,
  Building2,
  ExternalLink
} from 'lucide-react';
import { useDashboardLang } from '../layout';
import { supabase } from '@/lib/supabase/client';

interface NotificationRecord {
  id: string;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  created_at?: string;
}

interface CandidateInterviewRecord {
  id: string;
  company_name: string;
  job_title: string;
  scheduled_at: string;
  interviewer: string;
  mode: 'presencial' | 'online' | string;
  location: string;
  platform: string;
  meeting_url: string;
  status: string;
}

const NOTIF_TEXTS: Record<string, any> = {
  en: {
    title: 'Notifications',
    subtitle: 'Manage system alerts, application status updates, and scheduled interviews.',
    filterAll: 'All',
    filterUnread: 'Unread',
    filterInterviews: 'Interviews',
    markAllReadBtn: 'Mark All as Read',
    clearReadBtn: 'Delete Read',
    refreshBtn: 'Refresh',
    unreadBadge: 'Unread',
    readBadge: 'Read',
    markReadBtn: 'Mark as Read',
    deleteBtn: 'Delete',
    interviewsSectionTitle: 'Scheduled Interviews',
    interviewsSectionSubtitle: 'Interviews scheduled by companies for your profile.',
    emptyInterviewsTitle: 'No interviews scheduled yet',
    emptyInterviewsDesc: 'When a company schedules an interview, date/time, mode, location, or meeting link will appear here.',
    companyLabel: 'Company',
    roleLabel: 'Role',
    dateTimeLabel: 'Date & Time',
    modeLabel: 'Mode',
    modePresencial: 'In-Person',
    modeOnline: 'Online',
    locationLabel: 'Location / Address',
    platformLabel: 'Platform',
    meetingLinkLabel: 'Meeting Link',
    openMeetingBtn: 'Open Link',
    alertsSectionTitle: 'Alerts & Updates',
    emptyTitle: 'No notifications in this filter',
    emptyDesc: 'Application updates, profile alerts, and company activity will appear here.',
    aiTipTitle: 'Notification Management Tip',
    aiTipText: 'Keep unread alerts cleared and check scheduled interviews ahead of time so you never miss a session.'
  },
  pt: {
    title: 'Notificações',
    subtitle: 'Gere alertas do sistema, estados de candidaturas e entrevistas agendadas.',
    filterAll: 'Todas',
    filterUnread: 'Por Ler',
    filterInterviews: 'Entrevistas',
    markAllReadBtn: 'Marcar Todas como Lidas',
    clearReadBtn: 'Apagar Lidas',
    refreshBtn: 'Atualizar',
    unreadBadge: 'Por Ler',
    readBadge: 'Lida',
    markReadBtn: 'Marcar como Lida',
    deleteBtn: 'Apagar',
    interviewsSectionTitle: 'Entrevistas Agendadas',
    interviewsSectionSubtitle: 'Entrevistas marcadas por empresas para o teu perfil.',
    emptyInterviewsTitle: 'Ainda não tens entrevistas agendadas',
    emptyInterviewsDesc: 'Quando uma empresa agendar uma entrevista, verás aqui data/hora, modalidade, local ou link.',
    companyLabel: 'Empresa',
    roleLabel: 'Cargo',
    dateTimeLabel: 'Data e Hora',
    modeLabel: 'Modalidade',
    modePresencial: 'Presencial',
    modeOnline: 'Online',
    locationLabel: 'Local / Endereço',
    platformLabel: 'Plataforma',
    meetingLinkLabel: 'Link da Entrevista',
    openMeetingBtn: 'Abrir Link',
    alertsSectionTitle: 'Alertas & Atualizações',
    emptyTitle: 'Sem notificações neste filtro',
    emptyDesc: 'As atualizações das tuas candidaturas e alertas da plataforma aparecerão aqui.',
    aiTipTitle: 'Gestão de Notificações',
    aiTipText: 'Acompanha as entrevistas agendadas e marca notificações concluídas para manter o painel organizado.'
  },
  es: {
    title: 'Notificaciones',
    subtitle: 'Gestiona avisos del sistema, estados de postulaciones y entrevistas programadas.',
    filterAll: 'Todas',
    filterUnread: 'No Leídas',
    filterInterviews: 'Entrevistas',
    markAllReadBtn: 'Marcar Todas como Leídas',
    clearReadBtn: 'Eliminar Leídas',
    refreshBtn: 'Actualizar',
    unreadBadge: 'No Leída',
    readBadge: 'Leída',
    markReadBtn: 'Marcar como Leída',
    deleteBtn: 'Eliminar',
    interviewsSectionTitle: 'Entrevistas Programadas',
    interviewsSectionSubtitle: 'Entrevistas programadas por empresas para tu perfil.',
    emptyInterviewsTitle: 'Aún no tienes entrevistas programadas',
    emptyInterviewsDesc: 'Cuando una empresa programe una entrevista, verás aquí fecha/hora, modalidad, lugar o enlace.',
    companyLabel: 'Empresa',
    roleLabel: 'Cargo',
    dateTimeLabel: 'Fecha y Hora',
    modeLabel: 'Modalidad',
    modePresencial: 'Presencial',
    modeOnline: 'Online',
    locationLabel: 'Lugar / Dirección',
    platformLabel: 'Plataforma',
    meetingLinkLabel: 'Enlace de la Entrevista',
    openMeetingBtn: 'Abrir Enlace',
    alertsSectionTitle: 'Avisos y Actualizaciones',
    emptyTitle: 'No hay notificaciones en este filtro',
    emptyDesc: 'Las actualizaciones de postulaciones y avisos aparecerán aquí.',
    aiTipTitle: 'Gestión de Notificaciones',
    aiTipText: 'Revisa tus entrevistas programadas con antelación y mantén tus alertas al día.'
  },
  fr: {
    title: 'Notifications',
    subtitle: 'Gérez les alertes système, le suivi des candidatures et les entretiens planifiés.',
    filterAll: 'Toutes',
    filterUnread: 'Non Lues',
    filterInterviews: 'Entretiens',
    markAllReadBtn: 'Tout Marquer comme Lu',
    clearReadBtn: 'Supprimer Lues',
    refreshBtn: 'Actualiser',
    unreadBadge: 'Non Lu',
    readBadge: 'Lu',
    markReadBtn: 'Marquer comme Lu',
    deleteBtn: 'Supprimer',
    interviewsSectionTitle: 'Entretiens Planifiés',
    interviewsSectionSubtitle: 'Entretiens planifiés par des entreprises pour votre profil.',
    emptyInterviewsTitle: 'Aucun entretien planifié pour l’instant',
    emptyInterviewsDesc: 'Lorsqu’une entreprise planifie un entretien, date/heure, modalité, lieu ou lien s’afficheront ici.',
    companyLabel: 'Entreprise',
    roleLabel: 'Poste',
    dateTimeLabel: 'Date et Heure',
    modeLabel: 'Modalité',
    modePresencial: 'Présentiel',
    modeOnline: 'En ligne',
    locationLabel: 'Lieu / Adresse',
    platformLabel: 'Plateforme',
    meetingLinkLabel: 'Lien de l’Entretien',
    openMeetingBtn: 'Ouvrir le Lien',
    alertsSectionTitle: 'Alertes & Mises à Jour',
    emptyTitle: 'Aucune notification dans ce filtre',
    emptyDesc: 'Les mises à jour de candidatures et alertes apparaîtront ici.',
    aiTipTitle: 'Gestion des Notifications',
    aiTipText: 'Consultez vos entretiens à l’avance et nettoyez les alertes déjà traitées.'
  },
  de: {
    title: 'Benachrichtigungen',
    subtitle: 'Verwalten Sie Systemhinweise, Bewerbungsstatus und geplante Interviews.',
    filterAll: 'Alle',
    filterUnread: 'Ungelesen',
    filterInterviews: 'Interviews',
    markAllReadBtn: 'Alle als gelesen markieren',
    clearReadBtn: 'Gelesene löschen',
    refreshBtn: 'Aktualisieren',
    unreadBadge: 'Ungelesen',
    readBadge: 'Gelesen',
    markReadBtn: 'Als gelesen markieren',
    deleteBtn: 'Löschen',
    interviewsSectionTitle: 'Geplante Interviews',
    interviewsSectionSubtitle: 'Von Unternehmen für Ihr Profil geplante Interviews.',
    emptyInterviewsTitle: 'Noch keine Interviews geplant',
    emptyInterviewsDesc: 'Sobald ein Unternehmen ein Interview plant, erscheinen hier Datum/Uhrzeit, Format, Ort oder Link.',
    companyLabel: 'Unternehmen',
    roleLabel: 'Position',
    dateTimeLabel: 'Datum & Uhrzeit',
    modeLabel: 'Format',
    modePresencial: 'Vor Ort',
    modeOnline: 'Online',
    locationLabel: 'Ort / Adresse',
    platformLabel: 'Plattform',
    meetingLinkLabel: 'Meeting-Link',
    openMeetingBtn: 'Link Öffnen',
    alertsSectionTitle: 'Hinweise & Updates',
    emptyTitle: 'Keine Benachrichtigungen in diesem Filter',
    emptyDesc: 'Bewerbungsupdates und Systemhinweise erscheinen hier.',
    aiTipTitle: 'Benachrichtigungen verwalten',
    aiTipText: 'Prüfen Sie geplante Interviews rechtzeitig und halten Sie Hinweise übersichtlich.'
  },
  ar: {
    title: 'الإشعارات',
    subtitle: 'أدر تنبيهات النظام وحالة طلبات التوظيف والمقابلات المجدولة.',
    filterAll: 'الكل',
    filterUnread: 'غير المقروءة',
    filterInterviews: 'المقابلات',
    markAllReadBtn: 'تحديد الكل كمقروء',
    clearReadBtn: 'حذف المقروءة',
    refreshBtn: 'تحديث',
    unreadBadge: 'غير مقروءة',
    readBadge: 'مقروءة',
    markReadBtn: 'تحديد كمقروءة',
    deleteBtn: 'حذف',
    interviewsSectionTitle: 'المقابلات المجدولة',
    interviewsSectionSubtitle: 'المقابلات التي حددتها الشركات لملفك.',
    emptyInterviewsTitle: 'لا توجد مقابلات مجدولة لك بعد',
    emptyInterviewsDesc: 'عندما تحدد شركة مقابلة ستظهر هنا التاريخ والوقت والطريقة والمكان أو الرابط.',
    companyLabel: 'الشركة',
    roleLabel: 'الدور الوظيفي',
    dateTimeLabel: 'التاريخ والوقت',
    modeLabel: 'الطريقة',
    modePresencial: 'حضوري',
    modeOnline: 'عن بُعد (أونلاين)',
    locationLabel: 'المكان / العنوان',
    platformLabel: 'المنصة',
    meetingLinkLabel: 'رابط المقابلة',
    openMeetingBtn: 'فتح الرابط',
    alertsSectionTitle: 'التنبيهات والتحديثات',
    emptyTitle: 'لا توجد إشعارات ضمن هذا الفلتر',
    emptyDesc: 'ستظهر هنا تحديثات طلبات التوظيف وتنبيهات المنصة.',
    aiTipTitle: 'إدارة الإشعارات',
    aiTipText: 'تابع مواعيد المقابلات مسبقاً ونظّم الإشعارات المقروءة بانتظام.'
  }
};

export default function CandidateNotificationsPage() {
  const { lang, refreshCandidate } = useDashboardLang();
  const txt = NOTIF_TEXTS[lang] || NOTIF_TEXTS['en'];
  const isRtl = lang === 'ar';

  const [userId, setUserId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'unread' | 'interviews'>('all');
  const [items, setItems] = useState<NotificationRecord[]>([]);
  const [interviews, setInterviews] = useState<CandidateInterviewRecord[]>([]);
  const [loading, setLoading] = useState(false);

  const loadNotificationsAndInterviews = useCallback(
    async (uid: string) => {
      setLoading(true);
      try {
        const [{ data: notifData, error: notifErr }, { data: intData, error: intErr }] =
          await Promise.all([
            supabase
              .from('notifications')
              .select('*')
              .eq('user_id', uid)
              .order('created_at', { ascending: false }),
            supabase
              .from('interviews')
              .select('*')
              .eq('candidate_id', uid)
              .order('scheduled_at', { ascending: true })
          ]);

        if (!notifErr && Array.isArray(notifData)) {
          setItems(
            notifData.map((n: any) => ({
              id: String(n.id),
              title: n.title || '',
              message: n.message ?? n.body ?? '',
              type: n.type || 'general',
              is_read: Boolean(n.is_read),
              created_at: n.created_at ? String(n.created_at).slice(0, 16).replace('T', ' ') : undefined
            }))
          );
        }

        if (!intErr && Array.isArray(intData)) {
          const missingCompanyIds = Array.from(
            new Set(
              intData
                .map((row: any) => row.company_id)
                .filter((cid: any) => Boolean(cid) && !intData.find((r: any) => r.company_id === cid && r.company_name))
            )
          );

          const companyMap = new Map<string, string>();
          if (missingCompanyIds.length > 0) {
            const { data: compRows } = await supabase
              .from('companies')
              .select('id,name')
              .in('id', missingCompanyIds);
            for (const comp of (compRows as any[]) || []) {
              if (comp.id && comp.name) companyMap.set(String(comp.id), String(comp.name));
            }
          }

          setInterviews(
            intData.map((row: any) => ({
              id: String(row.id),
              company_name:
                row.company_name?.trim() ||
                (row.company_id ? companyMap.get(String(row.company_id)) || '' : '') ||
                txt.companyLabel,
              job_title: row.job_title || txt.roleLabel,
              scheduled_at: row.scheduled_at || '',
              interviewer: row.interviewer || 'HR Team',
              mode: row.mode === 'presencial' ? 'presencial' : 'online',
              location: row.location || '',
              platform: row.platform || '',
              meeting_url: row.meeting_url || '',
              status: row.status || 'scheduled'
            }))
          );
        }
      } catch {
        // Mantém estado atual
      } finally {
        setLoading(false);
      }
    },
    [txt.companyLabel, txt.roleLabel]
  );

  useEffect(() => {
    let active = true;
    async function init() {
      const { data: authData } = await supabase.auth.getUser();
      const uid = authData?.user?.id;
      if (!uid || !active) return;
      setUserId(uid);
      await loadNotificationsAndInterviews(uid);
    }
    init();
    return () => {
      active = false;
    };
  }, [loadNotificationsAndInterviews]);

  useEffect(() => {
    if (!userId) return;
    const channel = supabase
      .channel(`cand-notifs-rt-${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`
        },
        () => {
          loadNotificationsAndInterviews(userId);
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'interviews',
          filter: `candidate_id=eq.${userId}`
        },
        () => {
          loadNotificationsAndInterviews(userId);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, loadNotificationsAndInterviews]);

  const handleMarkAsRead = async (id: string) => {
    if (!userId) return;
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    await supabase.from('notifications').update({ is_read: true }).eq('id', id).eq('user_id', userId);
    await refreshCandidate();
  };

  const handleMarkAllRead = async () => {
    if (!userId) return;
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', userId)
      .eq('is_read', false);
    await refreshCandidate();
  };

  const handleDeleteNotification = async (id: string) => {
    if (!userId) return;
    setItems((prev) => prev.filter((n) => n.id !== id));
    await supabase.from('notifications').delete().eq('id', id).eq('user_id', userId);
    await refreshCandidate();
  };

  const handleDeleteRead = async () => {
    if (!userId) return;
    const readIds = items.filter((n) => n.is_read).map((n) => n.id);
    if (readIds.length === 0) return;
    setItems((prev) => prev.filter((n) => !n.is_read));
    await supabase.from('notifications').delete().in('id', readIds).eq('user_id', userId);
    await refreshCandidate();
  };

  const hasUnread = items.some((i) => !i.is_read);
  const hasRead = items.some((i) => i.is_read);

  const visibleAlerts = items.filter((item) => {
    if (filter === 'unread') return !item.is_read;
    if (filter === 'interviews') return item.type === 'interview';
    return true;
  });

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="space-y-8 animate-fadeIn">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-purple-950/40 via-indigo-950/20 to-transparent p-6 rounded-2xl border border-purple-500/20">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white flex items-center gap-2.5">
            <Bell className="w-6 h-6 text-purple-400" />
            <span>{txt.title}</span>
          </h1>
          <p className="text-sm text-gray-400 mt-1">{txt.subtitle}</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap self-start md:self-auto">
          {userId && (
            <button
              type="button"
              onClick={() => loadNotificationsAndInterviews(userId)}
              disabled={loading}
              className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-500/25 text-purple-200 font-medium text-xs transition inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{txt.refreshBtn}</span>
            </button>
          )}

          {hasRead && (
            <button
              type="button"
              onClick={handleDeleteRead}
              className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-red-950/35 border border-white/10 text-gray-300 hover:text-red-200 font-medium text-xs transition inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{txt.clearReadBtn}</span>
            </button>
          )}

          {hasUnread && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-medium text-xs shadow-lg shadow-purple-600/25 hover:opacity-95 transition inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCheck className="w-4 h-4" />
              <span>{txt.markAllReadBtn}</span>
            </button>
          )}
        </div>
      </div>

      {/* Filtros */}
      <div className="flex items-center gap-2 flex-wrap">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
            filter === 'all'
              ? 'bg-purple-600/30 border-purple-500/50 text-white'
              : 'bg-white/5 border-purple-500/20 text-gray-400 hover:text-white'
          }`}
        >
          {txt.filterAll} ({items.length})
        </button>
        <button
          type="button"
          onClick={() => setFilter('unread')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
            filter === 'unread'
              ? 'bg-purple-600/30 border-purple-500/50 text-white'
              : 'bg-white/5 border-purple-500/20 text-gray-400 hover:text-white'
          }`}
        >
          {txt.filterUnread} ({items.filter((i) => !i.is_read).length})
        </button>
        <button
          type="button"
          onClick={() => setFilter('interviews')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
            filter === 'interviews'
              ? 'bg-purple-600/30 border-purple-500/50 text-white'
              : 'bg-white/5 border-purple-500/20 text-gray-400 hover:text-white'
          }`}
        >
          {txt.filterInterviews} ({interviews.length})
        </button>
      </div>

      {/* Entrevistas agendadas */}
      <div className="p-6 rounded-2xl bg-[#0c0716] border border-purple-500/30 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-purple-300 shrink-0">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">{txt.interviewsSectionTitle}</h2>
            <p className="text-xs text-gray-400 mt-0.5">{txt.interviewsSectionSubtitle}</p>
          </div>
        </div>

        {interviews.length > 0 ? (
          <div className="space-y-3">
            {interviews.map((iv) => {
              const isOnline = iv.mode === 'online';
              return (
                <div
                  key={iv.id}
                  className="p-4 rounded-2xl bg-[#080410] border border-purple-500/25 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="inline-flex items-center gap-1.5 font-bold text-sm text-white">
                        <Building2 className="w-4 h-4 text-purple-400 shrink-0" />
                        {iv.company_name}
                      </span>
                      <span className="text-purple-300 font-semibold">• {iv.job_title}</span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-purple-950/80 border border-purple-500/30 text-[11px] font-semibold text-purple-200">
                      {iv.status}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-gray-300">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-purple-400" />
                      <strong>{txt.dateTimeLabel}:</strong> {iv.scheduled_at}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      {isOnline ? (
                        <Video className="w-3.5 h-3.5 text-purple-400" />
                      ) : (
                        <MapPin className="w-3.5 h-3.5 text-purple-400" />
                      )}
                      <strong>{txt.modeLabel}:</strong>{' '}
                      {isOnline ? txt.modeOnline : txt.modePresencial}
                    </span>
                  </div>

                  {!isOnline && iv.location && (
                    <p className="text-gray-300">
                      <strong className="text-gray-400">{txt.locationLabel}:</strong> {iv.location}
                    </p>
                  )}

                  {isOnline && (
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <div className="space-y-1 text-gray-300">
                        {iv.platform && (
                          <p>
                            <strong className="text-gray-400">{txt.platformLabel}:</strong>{' '}
                            {iv.platform}
                          </p>
                        )}
                        {iv.meeting_url && (
                          <p className="break-all">
                            <strong className="text-gray-400">{txt.meetingLinkLabel}:</strong>{' '}
                            {iv.meeting_url}
                          </p>
                        )}
                      </div>

                      {iv.meeting_url && (
                        <a
                          href={iv.meeting_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-semibold text-xs hover:opacity-95 transition shrink-0"
                        >
                          <span>{txt.openMeetingBtn}</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-6 rounded-xl bg-white/5 border border-purple-500/15 text-center space-y-1.5">
            <h3 className="text-sm font-bold text-white">{txt.emptyInterviewsTitle}</h3>
            <p className="text-xs text-gray-400 max-w-md mx-auto">{txt.emptyInterviewsDesc}</p>
          </div>
        )}
      </div>

      {/* Lista de alertas */}
      {filter !== 'interviews' && (
        <div className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-gray-400">
            {txt.alertsSectionTitle}
          </h2>

          {visibleAlerts.length > 0 ? (
            <div className="space-y-3">
              {visibleAlerts.map((item) => (
                <div
                  key={item.id}
                  className={`p-5 rounded-2xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    item.is_read
                      ? 'bg-[#0c0716] border-purple-900/30 opacity-80'
                      : 'bg-[#0c0716] border-purple-500/40'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        item.is_read
                          ? 'bg-white/5 text-gray-400'
                          : 'bg-purple-600/20 text-purple-300 border border-purple-500/30'
                      }`}
                    >
                      {item.is_read ? (
                        <MailOpen className="w-4 h-4" />
                      ) : (
                        <Bell className="w-4 h-4" />
                      )}
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            item.is_read
                              ? 'bg-white/5 text-gray-400'
                              : 'bg-purple-950 text-purple-300 border border-purple-500/30'
                          }`}
                        >
                          {item.is_read ? txt.readBadge : txt.unreadBadge}
                        </span>
                        {item.created_at && (
                          <span className="text-[11px] text-gray-500">{item.created_at}</span>
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-white">{item.title}</h3>
                      <p className="text-xs text-gray-300 leading-relaxed">{item.message}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                    {!item.is_read && (
                      <button
                        type="button"
                        onClick={() => handleMarkAsRead(item.id)}
                        className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-500/25 text-xs font-semibold text-purple-200 transition cursor-pointer"
                      >
                        {txt.markReadBtn}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteNotification(item.id)}
                      className="px-3 py-2 rounded-xl bg-white/5 hover:bg-red-950/35 border border-white/10 text-xs font-semibold text-gray-300 hover:text-red-200 transition inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{txt.deleteBtn}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 rounded-2xl bg-[#0c0716] border border-purple-900/40 text-center space-y-2">
              <h3 className="text-base font-bold text-white">{txt.emptyTitle}</h3>
              <p className="text-xs text-gray-400 max-w-md mx-auto">{txt.emptyDesc}</p>
            </div>
          )}
        </div>
      )}

      <div className="p-6 rounded-2xl bg-[#0c0716] border border-purple-900/40 flex items-start gap-3.5">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-fuchsia-600 to-purple-600 flex items-center justify-center text-white shrink-0">
          <Sparkles className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-white">{txt.aiTipTitle}</h3>
          <p className="text-xs text-gray-300 mt-1 leading-relaxed">{txt.aiTipText}</p>
        </div>
      </div>
    </div>
  );
}