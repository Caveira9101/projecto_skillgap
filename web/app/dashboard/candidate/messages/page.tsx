'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  MessageSquare,
  Send,
  Search,
  Check,
  CheckCheck,
  Pencil,
  Trash2,
  X,
  Sparkles,
  RefreshCw,
  AlertCircle,
  Building2,
  Clock
} from 'lucide-react';
import { useDashboardLang } from '../layout';
import { supabase } from '@/lib/supabase/client';

interface CompanyProfileDirectoryItem {
  userId: string;
  companyId: string;
  name: string;
  logoUrl: string | null;
}

interface RecruiterThread {
  threadId: string;
  senderUserId: string;
  recruiterName: string;
  companyLogoUrl: string | null;
  subjectLabel: string;
  lastMessage: string;
  lastTime: string;
  lastTimestamp: number;
  unreadCount: number;
}

interface CandidateChatMsg {
  id: string;
  candidate_user_id: string;
  sender_user_id: string;
  sender_role: 'recruiter' | 'candidate';
  sender_name: string;
  subject: string | null;
  message_text: string;
  is_read: boolean;
  created_at: string;
  edited?: boolean;
}

interface ContextMenuState {
  messageId: string;
  x: number;
  y: number;
}

const CAND_MSG_TEXTS: Record<string, any> = {
  en: {
    title: 'Messages',
    subtitle: 'Direct chat with recruiters and companies in real time.',
    searchPlaceholder: 'Search company or topic...',
    refreshBtn: 'Refresh',
    emptyThreadsTitle: 'No company messages yet',
    emptyThreadsDesc: 'When a company or recruiter messages you, the conversation will appear here.',
    selectThreadTitle: 'Select a conversation',
    selectThreadDesc: 'Choose a company on the left panel to read messages and reply.',
    recruiterBadge: 'Recruiter',
    youBadge: 'You',
    editedBadge: 'Edited',
    typingIndicator: 'Drafting reply...',
    replyPlaceholder: 'Write a reply to the company...',
    sendBtn: 'Send',
    sendingBtn: 'Sending...',
    editOption: 'Edit Message',
    deleteOption: 'Delete Message',
    saveEditBtn: 'Save',
    cancelBtn: 'Cancel',
    sendError: 'Could not send message. Check your connection or Supabase table permissions.',
    updateError: 'Could not update message in Supabase.',
    deleteError: 'Could not delete message from Supabase.',
    aiTipTitle: 'Candidate Messenger Tip',
    aiTipText: 'Keep replies clear and timely so recruiters can coordinate interviews smoothly.'
  },
  pt: {
    title: 'Mensagens',
    subtitle: 'Conversa direta com recrutadores e empresas em tempo real.',
    searchPlaceholder: 'Pesquisar empresa ou assunto...',
    refreshBtn: 'Atualizar',
    emptyThreadsTitle: 'Ainda sem mensagens de empresas',
    emptyThreadsDesc: 'Quando uma empresa ou recrutador enviar mensagem, a conversa aparecerá aqui.',
    selectThreadTitle: 'Seleciona uma conversa',
    selectThreadDesc: 'Escolhe uma empresa na coluna esquerda para ler e responder.',
    recruiterBadge: 'Recrutador',
    youBadge: 'Tu',
    editedBadge: 'Editada',
    typingIndicator: 'A escrever resposta...',
    replyPlaceholder: 'Escreve uma resposta para a empresa...',
    sendBtn: 'Enviar',
    sendingBtn: 'A enviar...',
    editOption: 'Editar Mensagem',
    deleteOption: 'Apagar Mensagem',
    saveEditBtn: 'Guardar',
    cancelBtn: 'Cancelar',
    sendError: 'Não foi possível enviar a mensagem. Verifica a ligação ou as políticas no Supabase.',
    updateError: 'Não foi possível atualizar a mensagem no Supabase.',
    deleteError: 'Não foi possível apagar a mensagem no Supabase.',
    aiTipTitle: 'Dica de Mensagens do Candidato',
    aiTipText: 'Responde de forma clara e rápida para facilitar o agendamento de entrevistas com as empresas.'
  },
  es: {
    title: 'Mensajes',
    subtitle: 'Chat directo con reclutadores y empresas en tiempo real.',
    searchPlaceholder: 'Buscar empresa o tema...',
    refreshBtn: 'Actualizar',
    emptyThreadsTitle: 'Aún no hay mensajes de empresas',
    emptyThreadsDesc: 'Cuando una empresa o reclutador te escriba, verás la conversación aquí.',
    selectThreadTitle: 'Selecciona una conversación',
    selectThreadDesc: 'Elige una empresa a la izquierda para leer y responder.',
    recruiterBadge: 'Reclutador',
    youBadge: 'Tú',
    editedBadge: 'Editado',
    typingIndicator: 'Escribiendo respuesta...',
    replyPlaceholder: 'Escribe una respuesta para la empresa...',
    sendBtn: 'Enviar',
    sendingBtn: 'Enviando...',
    editOption: 'Editar Mensaje',
    deleteOption: 'Eliminar Mensaje',
    saveEditBtn: 'Guardar',
    cancelBtn: 'Cancelar',
    sendError: 'No se pudo enviar el mensaje. Revisa la conexión o los permisos en Supabase.',
    updateError: 'No se pudo actualizar el mensaje en Supabase.',
    deleteError: 'No se pudo eliminar el mensaje en Supabase.',
    aiTipTitle: 'Consejo de Mensajería',
    aiTipText: 'Responde con claridad y agilidad para coordinar entrevistas fácilmente.'
  },
  fr: {
    title: 'Messages',
    subtitle: 'Messagerie directe avec les recruteurs et entreprises en temps réel.',
    searchPlaceholder: 'Rechercher entreprise ou sujet...',
    refreshBtn: 'Actualiser',
    emptyThreadsTitle: 'Aucun message d’entreprise pour le moment',
    emptyThreadsDesc: 'Lorsqu’une entreprise vous écrit, la conversation s’affichera ici.',
    selectThreadTitle: 'Sélectionnez une conversation',
    selectThreadDesc: 'Choisissez une entreprise à gauche pour lire et répondre.',
    recruiterBadge: 'Recruteur',
    youBadge: 'Vous',
    editedBadge: 'Modifié',
    typingIndicator: 'Rédaction en cours...',
    replyPlaceholder: 'Écrivez une réponse à l’entreprise...',
    sendBtn: 'Envoyer',
    sendingBtn: 'Envoi...',
    editOption: 'Modifier le Message',
    deleteOption: 'Supprimer le Message',
    saveEditBtn: 'Enregistrer',
    cancelBtn: 'Annuler',
    sendError: 'Impossible d’envoyer le message. Vérifiez Supabase et les droits d’accès.',
    updateError: 'Impossible de modifier le message dans Supabase.',
    deleteError: 'Impossible de supprimer le message dans Supabase.',
    aiTipTitle: 'Conseil Messagerie Candidat',
    aiTipText: 'Répondez clairement et rapidement pour faciliter la planification des entretiens.'
  },
  de: {
    title: 'Nachrichten',
    subtitle: 'Direkter Chat mit Recruitern und Unternehmen in Echtzeit.',
    searchPlaceholder: 'Unternehmen oder Thema suchen...',
    refreshBtn: 'Aktualisieren',
    emptyThreadsTitle: 'Noch keine Nachrichten von Unternehmen',
    emptyThreadsDesc: 'Sobald ein Unternehmen schreibt, erscheint die Unterhaltung hier.',
    selectThreadTitle: 'Unterhaltung auswählen',
    selectThreadDesc: 'Wählen Sie links ein Unternehmen aus, um Nachrichten zu lesen und zu antworten.',
    recruiterBadge: 'Recruiter',
    youBadge: 'Sie',
    editedBadge: 'Bearbeitet',
    typingIndicator: 'Antwort wird verfasst...',
    replyPlaceholder: 'Antwort an das Unternehmen schreiben...',
    sendBtn: 'Senden',
    sendingBtn: 'Wird gesendet...',
    editOption: 'Nachricht bearbeiten',
    deleteOption: 'Nachricht löschen',
    saveEditBtn: 'Speichern',
    cancelBtn: 'Abbrechen',
    sendError: 'Nachricht konnte nicht gesendet werden. Supabase-Rechte prüfen.',
    updateError: 'Nachricht konnte in Supabase nicht aktualisiert werden.',
    deleteError: 'Nachricht konnte in Supabase nicht gelöscht werden.',
    aiTipTitle: 'Tipp für Kandidaten-Nachrichten',
    aiTipText: 'Antworten Sie zeitnah und klar, damit Gespräche reibungslos geplant werden können.'
  },
  ar: {
    title: 'الرسائل',
    subtitle: 'محادثة مباشرة مع مسؤولي التوظيف والشركات في الوقت الفعلي.',
    searchPlaceholder: 'ابحث عن شركة أو موضوع...',
    refreshBtn: 'تحديث',
    emptyThreadsTitle: 'لا توجد رسائل من الشركات بعد',
    emptyThreadsDesc: 'عندما تراسلك شركة أو مسؤول توظيف ستظهر المحادثة هنا.',
    selectThreadTitle: 'اختر محادثة',
    selectThreadDesc: 'اختر شركة من القائمة اليسرى لقراءة الرسائل والرد.',
    recruiterBadge: 'مسؤول توظيف',
    youBadge: 'أنت',
    editedBadge: 'معدّلة',
    typingIndicator: 'جاري كتابة الرد...',
    replyPlaceholder: 'اكتب رداً للشركة...',
    sendBtn: 'إرسال',
    sendingBtn: 'جاري الإرسال...',
    editOption: 'تعديل الرسالة',
    deleteOption: 'حذف الرسالة',
    saveEditBtn: 'حفظ',
    cancelBtn: 'إلغاء',
    sendError: 'تعذر إرسال الرسالة. تحقق من الاتصال أو صلاحيات Supabase.',
    updateError: 'تعذر تحديث الرسالة في Supabase.',
    deleteError: 'تعذر حذف الرسالة من Supabase.',
    aiTipTitle: 'نصيحة مراسلة المرشح',
    aiTipText: 'ردّ بوضوح وبسرعة لتسهيل تنسيق مواعيد المقابلات.'
  }
};

function formatMsgTime(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(11, 16) || '';
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export default function CandidateMessagesPage() {
  const { lang, candidate, refreshCandidate } = useDashboardLang();
  const txt = CAND_MSG_TEXTS[lang] || CAND_MSG_TEXTS['en'];
  const isRtl = lang === 'ar';

  const [userId, setUserId] = useState<string | null>(null);
  const [candidateName, setCandidateName] = useState<string>('Candidate');
  const [companyDirectory, setCompanyDirectory] = useState<CompanyProfileDirectoryItem[]>([]);
  const [messages, setMessages] = useState<CandidateChatMsg[]>([]);
  const [selectedThreadKey, setSelectedThreadKey] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [selectedMsgId, setSelectedMsgId] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const closeMenu = () => setContextMenu(null);
    window.addEventListener('click', closeMenu);
    return () => window.removeEventListener('click', closeMenu);
  }, []);

  const loadMessages = useCallback(
    async (uid: string, currentName?: string) => {
      setLoading(true);
      try {
        const [{ data, error }, apiDirRes, bcpRes, compRes] = await Promise.all([
          supabase
            .from('candidate_messages')
            .select('*')
            .eq('candidate_user_id', uid)
            .order('created_at', { ascending: true }),
          fetch('/api/chat/participants')
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
          supabase.from('business_company_profiles').select('*').limit(200),
          supabase.from('companies').select('*').limit(200)
        ]);

        const compMap = new Map<string, CompanyProfileDirectoryItem>();

        if (Array.isArray(apiDirRes?.companies)) {
          for (const c of apiDirRes.companies) {
            const key = String(c.userId || c.companyId || '');
            if (!key) continue;
            compMap.set(key, {
              userId: String(c.userId || ''),
              companyId: String(c.companyId || ''),
              name: String(c.name || '').trim(),
              logoUrl: c.logoUrl || null
            });
          }
        }

        if (Array.isArray(compRes.data)) {
          for (const comp of compRes.data as any[]) {
            const key = String(comp.owner_id || comp.user_id || comp.id || '');
            if (!key) continue;
            const prev = compMap.get(key);
            compMap.set(key, {
              userId: String(comp.owner_id || comp.user_id || prev?.userId || ''),
              companyId: String(comp.id || prev?.companyId || ''),
              name: String(comp.name || prev?.name || '').trim(),
              logoUrl: comp.logo_url || prev?.logoUrl || null
            });
          }
        }

        if (Array.isArray(bcpRes.data)) {
          for (const bcp of bcpRes.data as any[]) {
            const key = String(bcp.user_id || bcp.company_id || '');
            if (!key) continue;
            const prev = compMap.get(key);
            const pd = bcp.profile_data || {};
            const pName = String(
              pd.commercialName || pd.companyName || pd.officialName || prev?.name || ''
            ).trim();
            compMap.set(key, {
              userId: String(bcp.user_id || prev?.userId || ''),
              companyId: String(bcp.company_id || prev?.companyId || ''),
              name: pName,
              logoUrl: bcp.logo_url || prev?.logoUrl || null
            });
          }
        }

        const dirValues = Array.from(compMap.values());
        setCompanyDirectory(dirValues);

        if (!error && Array.isArray(data)) {
          const mapped: CandidateChatMsg[] = data.map((m: any) => {
            const compInfo =
              compMap.get(String(m.sender_user_id)) ||
              dirValues.find(
                (c) =>
                  c.name &&
                  m.sender_name &&
                  c.name.toLowerCase() === String(m.sender_name).trim().toLowerCase()
              );

            const cleanSender = String(m.sender_name || '').trim();
            const resolvedRecruiterName =
              (compInfo?.name && compInfo.name.toLowerCase() !== 'company' ? compInfo.name : '') ||
              (cleanSender && cleanSender.toLowerCase() !== 'company' ? cleanSender : '') ||
              txt.recruiterBadge;

            return {
              id: String(m.id),
              candidate_user_id: String(m.candidate_user_id),
              sender_user_id: String(m.sender_user_id),
              sender_role: m.sender_role === 'recruiter' ? 'recruiter' : 'candidate',
              sender_name:
                m.sender_role === 'recruiter'
                  ? resolvedRecruiterName
                  : cleanSender || currentName || candidateName,
              subject: m.subject || null,
              message_text: m.message_text || '',
              is_read: Boolean(m.is_read),
              created_at: m.created_at || new Date().toISOString()
            };
          });
          setMessages(mapped);

          if (!selectedThreadKey && mapped.length > 0) {
            const firstRecruiter = mapped.find((m) => m.sender_role === 'recruiter') || mapped[0];
            setSelectedThreadKey(firstRecruiter.sender_user_id);
          }
        }
      } catch {
        // Mantém estado atual
      } finally {
        setLoading(false);
      }
    },
    [candidateName, selectedThreadKey, txt.recruiterBadge]
  );

  useEffect(() => {
    let active = true;
    async function init() {
      const { data: authData } = await supabase.auth.getUser();
      const uid = authData?.user?.id;
      if (!uid || !active) return;

      const resolvedName =
        candidate?.fullName ||
        authData?.user?.user_metadata?.full_name ||
        authData?.user?.email?.split('@')[0] ||
        'Candidate';

      setUserId(uid);
      setCandidateName(resolvedName);
      await loadMessages(uid, resolvedName);
    }
    init();
    return () => {
      active = false;
    };
  }, [candidate?.fullName, loadMessages]);

  useEffect(() => {
    if (!userId) return;
    const channel = supabase
      .channel(`cand-chat-rt-${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'candidate_messages',
          filter: `candidate_user_id=eq.${userId}`
        },
        () => {
          loadMessages(userId);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, loadMessages]);

  useEffect(() => {
    if (!userId || !selectedThreadKey) return;
    const unreadRecruiter = messages.filter(
      (m) => m.sender_role === 'recruiter' && !m.is_read
    );
    if (unreadRecruiter.length === 0) return;

    (async () => {
      setMessages((prev) =>
        prev.map((m) => (m.sender_role === 'recruiter' ? { ...m, is_read: true } : m))
      );
      await supabase
        .from('candidate_messages')
        .update({ is_read: true })
        .eq('candidate_user_id', userId)
        .eq('sender_role', 'recruiter')
        .eq('is_read', false);
      await refreshCandidate();
    })();
  }, [userId, selectedThreadKey, messages, refreshCandidate]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, selectedThreadKey]);

  const threads: RecruiterThread[] = (() => {
    const recruiterSenders = messages.filter((m) => m.sender_role === 'recruiter');
    const grouped = new Map<string, RecruiterThread>();

    for (const m of recruiterSenders) {
      const key = m.sender_user_id || 'recruiter';
      const ts = new Date(m.created_at).getTime() || 0;
      const existing = grouped.get(key);
      const unreadInc = !m.is_read ? 1 : 0;

      const compInfo =
        companyDirectory.find((c) => c.userId && c.userId === m.sender_user_id) ||
        companyDirectory.find(
          (c) =>
            c.name &&
            m.sender_name &&
            c.name.toLowerCase() === m.sender_name.trim().toLowerCase()
        );

      const resolvedName =
        (compInfo?.name && compInfo.name.toLowerCase() !== 'company' ? compInfo.name : '') ||
        m.sender_name ||
        txt.recruiterBadge;

      if (!existing) {
        grouped.set(key, {
          threadId: key,
          senderUserId: m.sender_user_id,
          recruiterName: resolvedName,
          companyLogoUrl: compInfo?.logoUrl || null,
          subjectLabel: m.subject || txt.recruiterBadge,
          lastMessage: m.message_text,
          lastTime: formatMsgTime(m.created_at),
          lastTimestamp: ts,
          unreadCount: unreadInc
        });
      } else {
        if (ts >= existing.lastTimestamp) {
          existing.lastMessage = m.message_text;
          existing.lastTime = formatMsgTime(m.created_at);
          existing.lastTimestamp = ts;
          if (m.subject) existing.subjectLabel = m.subject;
        }
        if (compInfo?.name && compInfo.name.toLowerCase() !== 'company') {
          existing.recruiterName = compInfo.name;
        }
        if (compInfo?.logoUrl) {
          existing.companyLogoUrl = compInfo.logoUrl;
        }
        existing.unreadCount += unreadInc;
      }
    }

    if (grouped.size === 0 && messages.length > 0) {
      const last = messages[messages.length - 1];
      grouped.set('default', {
        threadId: 'default',
        senderUserId: '',
        recruiterName: txt.recruiterBadge,
        companyLogoUrl: null,
        subjectLabel: last.subject || txt.recruiterBadge,
        lastMessage: last.message_text,
        lastTime: formatMsgTime(last.created_at),
        lastTimestamp: new Date(last.created_at).getTime() || 0,
        unreadCount: 0
      });
    }

    const q = searchQuery.trim().toLowerCase();
    return Array.from(grouped.values())
      .filter((th) => {
        if (!q) return true;
        return (
          th.recruiterName.toLowerCase().includes(q) ||
          th.subjectLabel.toLowerCase().includes(q) ||
          th.lastMessage.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.lastTimestamp - a.lastTimestamp);
  })();

  const activeThread = threads.find((th) => th.threadId === selectedThreadKey) || threads[0] || null;

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !replyText.trim() || sending) return;

    setSending(true);
    setErrorMsg(null);
    const cleanText = replyText.trim();

    try {
      const { data, error } = await supabase
        .from('candidate_messages')
        .insert({
          candidate_user_id: userId,
          sender_user_id: userId,
          sender_role: 'candidate',
          sender_name: candidateName,
          subject: activeThread?.subjectLabel || null,
          message_text: cleanText,
          is_read: false
        })
        .select()
        .single();

      if (error) throw error;

      if (data) {
        setMessages((prev) => [
          ...prev,
          {
            id: String(data.id),
            candidate_user_id: String(data.candidate_user_id),
            sender_user_id: String(data.sender_user_id),
            sender_role: 'candidate',
            sender_name: data.sender_name || candidateName,
            subject: data.subject || activeThread?.subjectLabel || null,
            message_text: data.message_text || cleanText,
            is_read: Boolean(data.is_read),
            created_at: data.created_at || new Date().toISOString()
          }
        ]);
      }

      setReplyText('');
    } catch {
      setErrorMsg(txt.sendError);
    } finally {
      setSending(false);
    }
  };

  const canModify = (m: CandidateChatMsg) =>
    Boolean(userId && m.sender_role === 'candidate' && m.sender_user_id === userId);

  const handleContextMenu = (e: React.MouseEvent<HTMLDivElement>, m: CandidateChatMsg) => {
    if (!canModify(m)) return;
    e.preventDefault();
    e.stopPropagation();
    setSelectedMsgId(m.id);
    setContextMenu({ messageId: m.id, x: e.clientX, y: e.clientY });
  };

  const handleStartEdit = (m: CandidateChatMsg) => {
    setContextMenu(null);
    setSelectedMsgId(m.id);
    setEditingMsgId(m.id);
    setEditingText(m.message_text);
    setErrorMsg(null);
  };

  const handleSaveEdit = async (e: React.FormEvent, messageId: string) => {
    e.preventDefault();
    if (!userId || !editingText.trim() || savingEdit) return;
    setSavingEdit(true);
    setErrorMsg(null);
    const updated = editingText.trim();

    try {
      const { error } = await supabase
        .from('candidate_messages')
        .update({ message_text: updated })
        .eq('id', messageId)
        .eq('candidate_user_id', userId)
        .eq('sender_user_id', userId);

      if (error) throw error;

      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, message_text: updated, edited: true } : m))
      );
      setEditingMsgId(null);
      setEditingText('');
    } catch {
      setErrorMsg(txt.updateError);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (messageId: string) => {
    if (!userId) return;
    setContextMenu(null);
    setErrorMsg(null);

    try {
      const { error } = await supabase
        .from('candidate_messages')
        .delete()
        .eq('id', messageId)
        .eq('candidate_user_id', userId)
        .eq('sender_user_id', userId);

      if (error) throw error;

      setMessages((prev) => prev.filter((m) => m.id !== messageId));
      if (selectedMsgId === messageId) setSelectedMsgId(null);
      if (editingMsgId === messageId) {
        setEditingMsgId(null);
        setEditingText('');
      }
    } catch {
      setErrorMsg(txt.deleteError);
    }
  };

  const activeContextMessage = contextMenu
    ? messages.find((m) => m.id === contextMenu.messageId) || null
    : null;

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="space-y-6 animate-fadeIn">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gradient-to-r from-purple-950/40 via-indigo-950/20 to-transparent p-6 rounded-2xl border border-purple-500/20">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white flex items-center gap-2.5">
            <MessageSquare className="w-6 h-6 text-purple-400" />
            <span>{txt.title}</span>
          </h1>
          <p className="text-xs sm:text-sm text-gray-400 mt-1">{txt.subtitle}</p>
        </div>

        {userId && (
          <button
            type="button"
            onClick={() => loadMessages(userId)}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-purple-500/25 text-xs font-semibold text-purple-200 inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50 self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{txt.refreshBtn}</span>
          </button>
        )}
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-red-950/40 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="rounded-3xl bg-gradient-to-br from-[#140a24]/85 via-[#0d0718]/80 to-[#080410]/90 backdrop-blur-xl border border-purple-400/20 shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[540px]">
        <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-e border-purple-400/15 bg-white/[0.02] flex flex-col">
          <div className="p-4 border-b border-purple-400/15 space-y-3">
            <h2 className="text-base font-bold text-white">{txt.title}</h2>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute top-1/2 -translate-y-1/2 start-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={txt.searchPlaceholder}
                className="w-full bg-black/35 border border-purple-400/20 rounded-xl ps-9 pe-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-400/60"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-white/[0.05] max-h-[380px] lg:max-h-[480px]">
            {threads.length === 0 ? (
              <div className="p-6 text-center space-y-1.5">
                <p className="text-xs font-bold text-white">{txt.emptyThreadsTitle}</p>
                <p className="text-[11px] text-gray-400 leading-relaxed">{txt.emptyThreadsDesc}</p>
              </div>
            ) : (
              threads.map((th) => {
                const isActiveThread = activeThread?.threadId === th.threadId;
                return (
                  <button
                    key={th.threadId}
                    type="button"
                    onClick={() => setSelectedThreadKey(th.threadId)}
                    className={`w-full text-start px-4 py-3.5 transition flex items-center gap-3 cursor-pointer ${
                      isActiveThread
                        ? 'bg-purple-600/25 border-s-2 border-s-purple-400'
                        : 'hover:bg-white/[0.04]'
                    }`}
                  >
                    {th.companyLogoUrl ? (
                      <img
                        src={th.companyLogoUrl}
                        alt={th.recruiterName}
                        className="w-11 h-11 rounded-full object-contain bg-white/5 p-1 border border-purple-400/40 shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-indigo-950/80 border border-indigo-400/35 flex items-center justify-center text-indigo-200 shrink-0">
                        <Building2 className="w-5 h-5" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-white truncate">{th.recruiterName}</p>
                        <span className="text-[10px] text-gray-400 shrink-0">{th.lastTime}</span>
                      </div>
                      <p className="text-[10px] font-semibold text-purple-300 truncate">
                        {th.subjectLabel}
                      </p>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] text-gray-400 truncate">{th.lastMessage}</p>
                        {th.unreadCount > 0 && (
                          <span className="min-w-[18px] h-[18px] px-1.5 rounded-full bg-emerald-500 text-black text-[10px] font-extrabold flex items-center justify-center shrink-0">
                            {th.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <section className="lg:col-span-8 flex flex-col bg-white/[0.015]">
          {activeThread ? (
            <>
              <div className="px-5 py-3.5 border-b border-purple-400/15 bg-white/[0.03] flex items-center gap-3">
                {activeThread.companyLogoUrl ? (
                  <img
                    src={activeThread.companyLogoUrl}
                    alt={activeThread.recruiterName}
                    className="w-10 h-10 rounded-full object-contain bg-white/5 p-1 border border-purple-400/40 shrink-0"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-indigo-950/80 border border-indigo-400/35 flex items-center justify-center text-indigo-200 shrink-0">
                    <Building2 className="w-5 h-5" />
                  </div>
                )}
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-white truncate">
                    {activeThread.recruiterName}
                  </h3>
                  <p className="text-[11px] text-purple-300 truncate">
                    {activeThread.subjectLabel}
                  </p>
                </div>
              </div>

              <div className="flex-1 p-5 overflow-y-auto space-y-3.5 max-h-[390px] lg:max-h-[430px]">
                {messages.map((m) => {
                  const isRecruiter = m.sender_role === 'recruiter';
                  const modifiable = canModify(m);
                  const isEditing = editingMsgId === m.id;
                  const isSelected = selectedMsgId === m.id;

                  return (
                    <div
                      key={m.id}
                      onClick={() => setSelectedMsgId(m.id)}
                      onContextMenu={(e) => handleContextMenu(e, m)}
                      className={`flex flex-col max-w-[85%] sm:max-w-[75%] ${
                        isRecruiter ? 'me-auto items-start' : 'ms-auto items-end'
                      } ${modifiable ? 'cursor-context-menu' : ''}`}
                    >
                      <div
                        className={`w-full rounded-2xl px-4 py-3 text-xs border transition ${
                          isRecruiter
                            ? 'bg-white/[0.07] border-white/[0.12] text-gray-100'
                            : isSelected
                            ? 'bg-purple-600/45 border-purple-300/70 text-white'
                            : 'bg-gradient-to-br from-purple-600/35 to-indigo-600/30 border-purple-400/35 text-white'
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-1.5">
                          {isRecruiter &&
                            (activeThread.companyLogoUrl ? (
                              <img
                                src={activeThread.companyLogoUrl}
                                alt={activeThread.recruiterName}
                                className="w-5 h-5 rounded-full object-contain bg-white/10 p-0.5 border border-purple-400/30 shrink-0"
                              />
                            ) : (
                              <Building2 className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                            ))}
                          <span className="text-[10px] font-bold uppercase tracking-wider text-purple-200 truncate">
                            {isRecruiter
                              ? activeThread.recruiterName || m.sender_name || txt.recruiterBadge
                              : txt.youBadge}
                          </span>
                        </div>

                        {isEditing ? (
                          <form
                            onSubmit={(e) => handleSaveEdit(e, m.id)}
                            onClick={(e) => e.stopPropagation()}
                            className="space-y-2 pt-1"
                          >
                            <input
                              type="text"
                              value={editingText}
                              onChange={(e) => setEditingText(e.target.value)}
                              className="w-full bg-black/40 border border-purple-300/40 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none"
                              autoFocus
                            />
                            <div className="flex justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingMsgId(null);
                                  setEditingText('');
                                }}
                                className="px-2.5 py-1 rounded-lg bg-white/10 text-[11px] text-gray-200 inline-flex items-center gap-1 cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                                <span>{txt.cancelBtn}</span>
                              </button>
                              <button
                                type="submit"
                                disabled={savingEdit || !editingText.trim()}
                                className="px-2.5 py-1 rounded-lg bg-purple-500 text-[11px] font-semibold text-white inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                              >
                                <Check className="w-3 h-3" />
                                <span>{txt.saveEditBtn}</span>
                              </button>
                            </div>
                          </form>
                        ) : (
                          <p className="leading-relaxed whitespace-pre-line break-words">
                            {m.message_text}
                          </p>
                        )}

                        <div className="mt-1.5 flex items-center justify-end gap-1.5 text-[10px] text-gray-300/80">
                          {m.edited && <span className="italic">({txt.editedBadge})</span>}
                          <span>{formatMsgTime(m.created_at)}</span>
                          {!isRecruiter &&
                            (m.is_read ? (
                              <CheckCheck className="w-3.5 h-3.5 text-emerald-300" />
                            ) : (
                              <Check className="w-3.5 h-3.5 text-purple-200/70" />
                            ))}
                        </div>
                      </div>

                      {modifiable && !isEditing && (
                        <div className="mt-1 flex items-center gap-2 px-1">
                          <button
                            type="button"
                            onClick={() => handleStartEdit(m)}
                            className="text-[10px] text-gray-400 hover:text-purple-300 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Pencil className="w-2.5 h-2.5" />
                            <span>{txt.editOption}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(m.id)}
                            className="text-[10px] text-gray-400 hover:text-red-300 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-2.5 h-2.5" />
                            <span>{txt.deleteOption}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
                <div ref={endRef} />
              </div>

              <div className="p-4 border-t border-purple-400/15 bg-white/[0.025] space-y-2">
                {replyText.trim().length > 0 && (
                  <div className="flex justify-end">
                    <span className="text-[10px] text-purple-300 inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {txt.typingIndicator}
                    </span>
                  </div>
                )}

                <form onSubmit={handleSendReply} className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={txt.replyPlaceholder}
                    className="flex-1 bg-black/35 border border-purple-400/20 rounded-xl px-4 py-2.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-400/60"
                  />
                  <button
                    type="submit"
                    disabled={sending || !replyText.trim() || !userId}
                    className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs shadow-lg shadow-emerald-500/20 transition inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{sending ? txt.sendingBtn : txt.sendBtn}</span>
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-2">
              <MessageSquare className="w-8 h-8 text-purple-400/80" />
              <h3 className="text-sm font-bold text-white">{txt.selectThreadTitle}</h3>
              <p className="text-xs text-gray-400 max-w-md">{txt.selectThreadDesc}</p>
            </div>
          )}
        </section>
      </div>

      {contextMenu && activeContextMessage && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{ top: contextMenu.y, left: contextMenu.x }}
          className="fixed z-50 min-w-40 rounded-xl bg-[#140b24] border border-purple-500/40 shadow-2xl py-1.5 text-xs"
        >
          <button
            type="button"
            onClick={() => handleStartEdit(activeContextMessage)}
            className="w-full px-3.5 py-2 text-start text-purple-100 hover:bg-purple-600/25 flex items-center gap-2 cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5 text-purple-300" />
            <span>{txt.editOption}</span>
          </button>
          <button
            type="button"
            onClick={() => handleDelete(activeContextMessage.id)}
            className="w-full px-3.5 py-2 text-start text-red-300 hover:bg-red-950/50 flex items-center gap-2 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5 text-red-400" />
            <span>{txt.deleteOption}</span>
          </button>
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