'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import Link from 'next/link';
import {
  MessageSquare,
  Send,
  Search,
  UserPlus,
  Check,
  CheckCheck,
  Pencil,
  Trash2,
  X,
  Calendar,
  Sparkles,
  RefreshCw,
  AlertCircle,
  User,
  Clock
} from 'lucide-react';
import { useBusinessDashboardLang } from '../layout';
import { supabase } from '@/lib/business-supabase';

interface CandidateContact {
  userId: string;
  name: string;
  roleTitle: string;
  avatarUrl: string | null;
  lastMessage: string;
  lastTime: string;
  lastTimestamp: number;
  unreadCount: number;
  isDirectoryOnly?: boolean;
}

interface MessageRow {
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

const B2B_CHAT_TEXTS: Record<string, any> = {
  en: {
    title: 'Messages',
    subtitle: 'Dedicated recruitment messenger to chat with candidates in real time.',
    searchPlaceholder: 'Search candidate or role...',
    newChatBtn: 'New Chat',
    newChatTitle: 'Start a Conversation with a Candidate',
    selectCandidatePlaceholder: 'Choose a candidate...',
    subjectPlaceholder: 'Role / Topic (optional)...',
    startChatBtn: 'Open Chat',
    noContactsTitle: 'No candidate conversations yet',
    noContactsDesc: 'Click "New Chat" to message a candidate or wait for incoming messages.',
    selectConversationTitle: 'Select a candidate to start chatting',
    selectConversationDesc: 'Choose a candidate on the left panel to view message history and reply.',
    scheduleInterviewBtn: 'Schedule Interview',
    recruiterTag: 'Recruiter',
    candidateTag: 'Candidate',
    editedTag: 'Edited',
    typingIndicator: 'Drafting message...',
    quickTemplatesLabel: 'Quick recruiter templates',
    templateInterview: 'Interview invitation — let us know your availability this week.',
    templatePortfolio: 'Please share your updated CV or portfolio link for our review.',
    templateReceived: 'Thank you for your message. Our hiring team is reviewing your profile.',
    messagePlaceholder: 'Type a message to the candidate...',
    sendBtn: 'Send',
    sendingBtn: 'Sending...',
    refreshBtn: 'Refresh',
    editOption: 'Edit Message',
    deleteOption: 'Delete Message',
    saveEditBtn: 'Save',
    cancelBtn: 'Cancel',
    sendError: 'Could not send message. Check Supabase connection and table policies.',
    updateError: 'Could not update message in Supabase.',
    deleteError: 'Could not delete message from Supabase.',
    aiTipTitle: 'Recruitment Messaging Best Practice',
    aiTipText: 'Keep clear interview details, next steps, and role context inside each thread so candidates can respond effortlessly.'
  },
  pt: {
    title: 'Mensagens',
    subtitle: 'Painel exclusivo de recrutamento para conversar com candidatos em tempo real.',
    searchPlaceholder: 'Pesquisar candidato ou cargo...',
    newChatBtn: 'Nova Conversa',
    newChatTitle: 'Iniciar Conversa com um Candidato',
    selectCandidatePlaceholder: 'Seleciona um candidato...',
    subjectPlaceholder: 'Vaga / Assunto (opcional)...',
    startChatBtn: 'Abrir Conversa',
    noContactsTitle: 'Ainda sem conversas com candidatos',
    noContactsDesc: 'Clica em "Nova Conversa" para falar com um candidato ou aguarda novas mensagens.',
    selectConversationTitle: 'Seleciona um candidato para começar',
    selectConversationDesc: 'Escolhe um candidato na coluna esquerda para ver o histórico e responder.',
    scheduleInterviewBtn: 'Agendar Entrevista',
    recruiterTag: 'Recrutador',
    candidateTag: 'Candidato',
    editedTag: 'Editada',
    typingIndicator: 'A escrever mensagem...',
    quickTemplatesLabel: 'Respostas rápidas de recrutamento',
    templateInterview: 'Convite para entrevista — indica-nos a tua disponibilidade esta semana.',
    templatePortfolio: 'Partilha por favor o teu CV atualizado ou link de portfólio para análise.',
    templateReceived: 'Obrigado pela mensagem. A nossa equipa de recrutamento está a analisar o teu perfil.',
    messagePlaceholder: 'Escreve uma mensagem para o candidato...',
    sendBtn: 'Enviar',
    sendingBtn: 'A enviar...',
    refreshBtn: 'Atualizar',
    editOption: 'Editar Mensagem',
    deleteOption: 'Apagar Mensagem',
    saveEditBtn: 'Guardar',
    cancelBtn: 'Cancelar',
    sendError: 'Não foi possível enviar a mensagem. Verifica a ligação ou as políticas no Supabase.',
    updateError: 'Não foi possível atualizar a mensagem no Supabase.',
    deleteError: 'Não foi possível apagar a mensagem no Supabase.',
    aiTipTitle: 'Boas Práticas no Chat de Recrutamento',
    aiTipText: 'Mantém os próximos passos, horários de entrevista e contexto da vaga claros na conversa para respostas rápidas.'
  },
  es: {
    title: 'Mensajes',
    subtitle: 'Panel exclusivo de reclutamiento para chatear con candidatos en tiempo real.',
    searchPlaceholder: 'Buscar candidato o puesto...',
    newChatBtn: 'Nuevo Chat',
    newChatTitle: 'Iniciar Conversación con un Candidato',
    selectCandidatePlaceholder: 'Selecciona un candidato...',
    subjectPlaceholder: 'Puesto / Asunto (opcional)...',
    startChatBtn: 'Abrir Chat',
    noContactsTitle: 'Aún no hay chats con candidatos',
    noContactsDesc: 'Haz clic en "Nuevo Chat" para escribir a un candidato o espera mensajes entrantes.',
    selectConversationTitle: 'Selecciona un candidato para chatear',
    selectConversationDesc: 'Elige un candidato en el panel izquierdo para ver el historial y responder.',
    scheduleInterviewBtn: 'Programar Entrevista',
    recruiterTag: 'Reclutador',
    candidateTag: 'Candidato',
    editedTag: 'Editado',
    typingIndicator: 'Redactando mensaje...',
    quickTemplatesLabel: 'Plantillas rápidas de reclutamiento',
    templateInterview: 'Invitación a entrevista: indícanos tu disponibilidad esta semana.',
    templatePortfolio: 'Por favor comparte tu CV actualizado o enlace de portafolio para revisión.',
    templateReceived: 'Gracias por tu mensaje. Nuestro equipo de selección está revisando tu perfil.',
    messagePlaceholder: 'Escribe un mensaje para el candidato...',
    sendBtn: 'Enviar',
    sendingBtn: 'Enviando...',
    refreshBtn: 'Actualizar',
    editOption: 'Editar Mensaje',
    deleteOption: 'Eliminar Mensaje',
    saveEditBtn: 'Guardar',
    cancelBtn: 'Cancelar',
    sendError: 'No se pudo enviar el mensaje. Revisa la conexión o los permisos en Supabase.',
    updateError: 'No se pudo actualizar el mensaje en Supabase.',
    deleteError: 'No se pudo eliminar el mensaje en Supabase.',
    aiTipTitle: 'Buenas Prácticas en el Chat de Selección',
    aiTipText: 'Mantén claros los detalles de entrevista y los siguientes pasos dentro de cada conversación.'
  },
  fr: {
    title: 'Messages',
    subtitle: 'Espace dédié au recrutement pour échanger avec les candidats en temps réel.',
    searchPlaceholder: 'Rechercher candidat ou poste...',
    newChatBtn: 'Nouveau Chat',
    newChatTitle: 'Démarrer une Conversation avec un Candidat',
    selectCandidatePlaceholder: 'Choisir un candidat...',
    subjectPlaceholder: 'Poste / Sujet (optionnel)...',
    startChatBtn: 'Ouvrir le Chat',
    noContactsTitle: 'Aucune conversation avec un candidat',
    noContactsDesc: 'Cliquez sur "Nouveau Chat" pour contacter un candidat ou attendre un message.',
    selectConversationTitle: 'Sélectionnez un candidat pour discuter',
    selectConversationDesc: 'Choisissez un candidat à gauche pour consulter l’historique et répondre.',
    scheduleInterviewBtn: 'Planifier Entretien',
    recruiterTag: 'Recruteur',
    candidateTag: 'Candidat',
    editedTag: 'Modifié',
    typingIndicator: 'Rédaction en cours...',
    quickTemplatesLabel: 'Modèles rapides de recrutement',
    templateInterview: 'Invitation à un entretien : indiquez-nous vos disponibilités cette semaine.',
    templatePortfolio: 'Merci de partager votre CV à jour ou lien de portfolio pour étude.',
    templateReceived: 'Merci pour votre message. Notre équipe recrutement étudie votre profil.',
    messagePlaceholder: 'Écrivez un message au candidat...',
    sendBtn: 'Envoyer',
    sendingBtn: 'Envoi...',
    refreshBtn: 'Actualiser',
    editOption: 'Modifier le Message',
    deleteOption: 'Supprimer le Message',
    saveEditBtn: 'Enregistrer',
    cancelBtn: 'Annuler',
    sendError: 'Impossible d’envoyer le message. Vérifiez Supabase et les droits d’accès.',
    updateError: 'Impossible de modifier le message dans Supabase.',
    deleteError: 'Impossible de supprimer le message dans Supabase.',
    aiTipTitle: 'Bonnes Pratiques du Chat Recrutement',
    aiTipText: 'Précisez clairement le poste, les créneaux d’entretien et les prochaines étapes dans chaque fil.'
  },
  de: {
    title: 'Nachrichten',
    subtitle: 'Eigener Recruiting-Messenger für Echtzeit-Chats mit Kandidaten.',
    searchPlaceholder: 'Kandidat oder Position suchen...',
    newChatBtn: 'Neuer Chat',
    newChatTitle: 'Unterhaltung mit einem Kandidaten starten',
    selectCandidatePlaceholder: 'Kandidaten auswählen...',
    subjectPlaceholder: 'Position / Thema (optional)...',
    startChatBtn: 'Chat Öffnen',
    noContactsTitle: 'Noch keine Kandidaten-Chats',
    noContactsDesc: 'Klicken Sie auf "Neuer Chat", um einen Kandidaten anzuschreiben.',
    selectConversationTitle: 'Wählen Sie einen Kandidaten zum Chatten',
    selectConversationDesc: 'Wählen Sie links einen Kandidaten aus, um Verlauf und Antworten zu sehen.',
    scheduleInterviewBtn: 'Interview Planen',
    recruiterTag: 'Recruiter',
    candidateTag: 'Kandidat',
    editedTag: 'Bearbeitet',
    typingIndicator: 'Nachricht wird verfasst...',
    quickTemplatesLabel: 'Schnellvorlagen für Recruiting',
    templateInterview: 'Einladung zum Interview – nennen Sie uns gerne Ihre Verfügbarkeit diese Woche.',
    templatePortfolio: 'Bitte teilen Sie Ihren aktuellen Lebenslauf oder Portfolio-Link zur Prüfung.',
    templateReceived: 'Vielen Dank für Ihre Nachricht. Unser Recruiting-Team prüft Ihr Profil.',
    messagePlaceholder: 'Nachricht an den Kandidaten schreiben...',
    sendBtn: 'Senden',
    sendingBtn: 'Wird gesendet...',
    refreshBtn: 'Aktualisieren',
    editOption: 'Nachricht bearbeiten',
    deleteOption: 'Nachricht löschen',
    saveEditBtn: 'Speichern',
    cancelBtn: 'Abbrechen',
    sendError: 'Nachricht konnte nicht gesendet werden. Supabase-Rechte prüfen.',
    updateError: 'Nachricht konnte in Supabase nicht aktualisiert werden.',
    deleteError: 'Nachricht konnte in Supabase nicht gelöscht werden.',
    aiTipTitle: 'Best Practices im Recruiting-Chat',
    aiTipText: 'Halten Sie Rollenbezug, Interview-Details und nächste Schritte pro Gespräch klar fest.'
  },
  ar: {
    title: 'الرسائل',
    subtitle: 'لوحة مراسلة مخصصة للتوظيف للتواصل مع المرشحين في الوقت الفعلي.',
    searchPlaceholder: 'ابحث عن مرشح أو دور وظيفي...',
    newChatBtn: 'محادثة جديدة',
    newChatTitle: 'بدء محادثة مع مرشح',
    selectCandidatePlaceholder: 'اختر مرشحاً...',
    subjectPlaceholder: 'الوظيفة / الموضوع (اختياري)...',
    startChatBtn: 'فتح المحادثة',
    noContactsTitle: 'لا توجد محادثات مع مرشحين بعد',
    noContactsDesc: 'اضغط على "محادثة جديدة" لمراسلة مرشح أو انتظر الرسائل الواردة.',
    selectConversationTitle: 'اختر مرشحاً لبدء المحادثة',
    selectConversationDesc: 'اختر مرشحاً من القائمة اليسرى لعرض السجل والرد.',
    scheduleInterviewBtn: 'جدولة مقابلة',
    recruiterTag: 'مسؤول توظيف',
    candidateTag: 'مرشح',
    editedTag: 'معدّلة',
    typingIndicator: 'جاري كتابة الرسالة...',
    quickTemplatesLabel: 'قوالب سريعة للتوظيف',
    templateInterview: 'دعوة لمقابلة عمل — يرجى تزويدنا بأوقات توفرك هذا الأسبوع.',
    templatePortfolio: 'يرجى مشاركة سيرتك الذاتية المحدثة أو رابط أعمالك للمراجعة.',
    templateReceived: 'شكراً لرسالتك. يقوم فريق التوظيف بمراجعة ملفك الشخصي حالياً.',
    messagePlaceholder: 'اكتب رسالة للمرشح...',
    sendBtn: 'إرسال',
    sendingBtn: 'جاري الإرسال...',
    refreshBtn: 'تحديث',
    editOption: 'تعديل الرسالة',
    deleteOption: 'حذف الرسالة',
    saveEditBtn: 'حفظ',
    cancelBtn: 'إلغاء',
    sendError: 'تعذر إرسال الرسالة. تحقق من اتصال Supabase أو الصلاحيات.',
    updateError: 'تعذر تحديث الرسالة في Supabase.',
    deleteError: 'تعذر حذف الرسالة من Supabase.',
    aiTipTitle: 'أفضل ممارسات مراسلة المرشحين',
    aiTipText: 'اجعل تفاصيل المقابلة والخطوات التالية واضحة داخل كل محادثة لتسريع التفاعل.'
  }
};

function formatTimeShort(iso?: string | null): string {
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

export default function BusinessMessagesPage() {
  const { lang, companyName, refreshUnreadMessages } = useBusinessDashboardLang();
  const txt = B2B_CHAT_TEXTS[lang] || B2B_CHAT_TEXTS['en'];
  const isRtl = lang === 'ar';

  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [recruiterLabel, setRecruiterLabel] = useState<string>('Recruiter');
  const [allMessages, setAllMessages] = useState<MessageRow[]>([]);
  const [directoryCandidates, setDirectoryCandidates] = useState<
    { userId: string; name: string; roleTitle: string; avatarUrl: string | null }[]
  >([]);
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [draftText, setDraftText] = useState('');
  const [subjectText, setSubjectText] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [newChatOpen, setNewChatOpen] = useState(false);
  const [newChatCandidateId, setNewChatCandidateId] = useState('');
  const [newChatSubject, setNewChatSubject] = useState('');

  const [selectedMsgId, setSelectedMsgId] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const threadEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const closeMenu = () => setContextMenu(null);
    window.addEventListener('click', closeMenu);
    return () => window.removeEventListener('click', closeMenu);
  }, []);

  useEffect(() => {
    if (companyName) {
      setRecruiterLabel(`${companyName} (${txt.recruiterTag})`);
    }
  }, [companyName, txt.recruiterTag]);

  const loadChatWorkspace = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    try {
      const { data: authData } = await supabase.auth.getUser();
      const uid = authData?.user?.id || null;
      setCurrentUserId(uid);

      const resolvedRecruiter =
        companyName ||
        authData?.user?.user_metadata?.full_name ||
        authData?.user?.email?.split('@')[0] ||
        txt.recruiterTag;
      setRecruiterLabel(resolvedRecruiter);

      const [msgsRes, profilesRes, appsRes] = await Promise.all([
        supabase
          .from('candidate_messages')
          .select('*')
          .order('created_at', { ascending: true }),
        supabase
          .from('individual_profiles')
          .select('user_id, full_name, headline, target_role, avatar_url')
          .limit(200),
        supabase
          .from('job_applications')
          .select('candidate_id, job_title')
          .order('created_at', { ascending: false })
          .limit(200)
      ]);

      const roleByCandidate = new Map<string, string>();
      if (Array.isArray(appsRes.data)) {
        for (const a of appsRes.data as any[]) {
          if (a.candidate_id && a.job_title && !roleByCandidate.has(String(a.candidate_id))) {
            roleByCandidate.set(String(a.candidate_id), String(a.job_title));
          }
        }
      }

      const dirList: { userId: string; name: string; roleTitle: string; avatarUrl: string | null }[] = [];
      if (Array.isArray(profilesRes.data)) {
        for (const p of profilesRes.data as any[]) {
          const cid = String(p.user_id || p.id || '');
          if (!cid) continue;
          const rTitle =
            roleByCandidate.get(cid) ||
            p.target_role ||
            p.headline ||
            txt.candidateTag;
          dirList.push({
            userId: cid,
            name: p.full_name || txt.candidateTag,
            roleTitle: rTitle,
            avatarUrl: p.avatar_url || null
          });
        }
      }
      setDirectoryCandidates(dirList);

      if (Array.isArray(msgsRes.data)) {
        const mapped: MessageRow[] = msgsRes.data.map((m: any) => ({
          id: String(m.id),
          candidate_user_id: String(m.candidate_user_id),
          sender_user_id: String(m.sender_user_id),
          sender_role: m.sender_role === 'candidate' ? 'candidate' : 'recruiter',
          sender_name:
            m.sender_name ||
            (m.sender_role === 'candidate' ? txt.candidateTag : resolvedRecruiter),
          subject: m.subject || null,
          message_text: m.message_text || '',
          is_read: Boolean(m.is_read),
          created_at: m.created_at || new Date().toISOString()
        }));
        setAllMessages(mapped);

        if (!selectedCandidateId && mapped.length > 0) {
          const latest = mapped[mapped.length - 1];
          setSelectedCandidateId(latest.candidate_user_id);
        }
      }
    } catch {
      // Mantém estado atual
    } finally {
      setLoading(false);
    }
  }, [companyName, selectedCandidateId, txt.candidateTag, txt.recruiterTag]);

  useEffect(() => {
    loadChatWorkspace();
  }, [loadChatWorkspace]);

  useEffect(() => {
    if (!supabase) return;
    const channel = supabase
      .channel('business-candidate-messages-rt')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'candidate_messages' },
        () => {
          loadChatWorkspace();
        }
      )
      .subscribe();

    return () => {
      supabase?.removeChannel(channel);
    };
  }, [loadChatWorkspace]);

  const markCandidateMessagesRead = useCallback(
    async (candidateUserId: string) => {
      if (!supabase || !candidateUserId) return;
      const unreadFromCandidate = allMessages.filter(
        (m) => m.candidate_user_id === candidateUserId && m.sender_role === 'candidate' && !m.is_read
      );
      if (unreadFromCandidate.length === 0) return;

      setAllMessages((prev) =>
        prev.map((m) =>
          m.candidate_user_id === candidateUserId && m.sender_role === 'candidate'
            ? { ...m, is_read: true }
            : m
        )
      );

      await supabase
        .from('candidate_messages')
        .update({ is_read: true })
        .eq('candidate_user_id', candidateUserId)
        .eq('sender_role', 'candidate')
        .eq('is_read', false);

      await refreshUnreadMessages();
    },
    [allMessages, refreshUnreadMessages]
  );

  useEffect(() => {
    if (selectedCandidateId) {
      markCandidateMessagesRead(selectedCandidateId);
    }
  }, [selectedCandidateId, markCandidateMessagesRead]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [allMessages, selectedCandidateId]);

  const contacts: CandidateContact[] = (() => {
    const dirMap = new Map(directoryCandidates.map((c) => [c.userId, c]));
    const grouped = new Map<string, CandidateContact>();

    for (const m of allMessages) {
      const cid = m.candidate_user_id;
      const dirInfo = dirMap.get(cid);
      const ts = new Date(m.created_at).getTime() || 0;
      const prev = grouped.get(cid);

      const candidateName =
        dirInfo?.name ||
        (m.sender_role === 'candidate' && m.sender_name ? m.sender_name : txt.candidateTag);

      const unreadIncrement = m.sender_role === 'candidate' && !m.is_read ? 1 : 0;

      if (!prev) {
        grouped.set(cid, {
          userId: cid,
          name: candidateName,
          roleTitle: m.subject || dirInfo?.roleTitle || txt.candidateTag,
          avatarUrl: dirInfo?.avatarUrl || null,
          lastMessage: m.message_text,
          lastTime: formatTimeShort(m.created_at),
          lastTimestamp: ts,
          unreadCount: unreadIncrement
        });
      } else {
        if (ts >= prev.lastTimestamp) {
          prev.lastMessage = m.message_text;
          prev.lastTime = formatTimeShort(m.created_at);
          prev.lastTimestamp = ts;
          if (m.subject) prev.roleTitle = m.subject;
        }
        if (dirInfo?.name) prev.name = dirInfo.name;
        if (dirInfo?.avatarUrl) prev.avatarUrl = dirInfo.avatarUrl;
        prev.unreadCount += unreadIncrement;
      }
    }

    if (selectedCandidateId && !grouped.has(selectedCandidateId)) {
      const dirInfo = dirMap.get(selectedCandidateId);
      grouped.set(selectedCandidateId, {
        userId: selectedCandidateId,
        name: dirInfo?.name || txt.candidateTag,
        roleTitle: newChatSubject.trim() || dirInfo?.roleTitle || txt.candidateTag,
        avatarUrl: dirInfo?.avatarUrl || null,
        lastMessage: '',
        lastTime: '',
        lastTimestamp: Date.now(),
        unreadCount: 0,
        isDirectoryOnly: true
      });
    }

    const q = searchQuery.trim().toLowerCase();
    return Array.from(grouped.values())
      .filter((c) => {
        if (!q) return true;
        return (
          c.name.toLowerCase().includes(q) ||
          c.roleTitle.toLowerCase().includes(q) ||
          c.lastMessage.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.lastTimestamp - a.lastTimestamp);
  })();

  const activeContact = contacts.find((c) => c.userId === selectedCandidateId) || null;
  const threadMessages = selectedCandidateId
    ? allMessages.filter((m) => m.candidate_user_id === selectedCandidateId)
    : [];

  const handleStartNewChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChatCandidateId) return;
    setSelectedCandidateId(newChatCandidateId);
    if (newChatSubject.trim()) {
      setSubjectText(newChatSubject.trim());
    }
    setNewChatOpen(false);
    setNewChatCandidateId('');
    setNewChatSubject('');
    setErrorMsg(null);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !currentUserId || !selectedCandidateId || !draftText.trim() || sending) return;

    setSending(true);
    setErrorMsg(null);
    const cleanText = draftText.trim();
    const cleanSubject = subjectText.trim() || null;

    try {
      const { data, error } = await supabase
        .from('candidate_messages')
        .insert({
          candidate_user_id: selectedCandidateId,
          sender_user_id: currentUserId,
          sender_role: 'recruiter',
          sender_name: recruiterLabel,
          subject: cleanSubject,
          message_text: cleanText,
          is_read: false
        })
        .select()
        .single();

      if (error) throw error;

      if (data) {
        setAllMessages((prev) => [
          ...prev,
          {
            id: String(data.id),
            candidate_user_id: String(data.candidate_user_id),
            sender_user_id: String(data.sender_user_id),
            sender_role: 'recruiter',
            sender_name: data.sender_name || recruiterLabel,
            subject: data.subject || cleanSubject,
            message_text: data.message_text || cleanText,
            is_read: Boolean(data.is_read),
            created_at: data.created_at || new Date().toISOString()
          }
        ]);
      }

      await supabase.from('notifications').insert({
        user_id: selectedCandidateId,
        title: cleanSubject ? `${recruiterLabel} • ${cleanSubject}` : recruiterLabel,
        message: cleanText,
        type: 'message',
        is_read: false
      });

      setDraftText('');
    } catch {
      setErrorMsg(txt.sendError);
    } finally {
      setSending(false);
    }
  };

  const canModify = (m: MessageRow) =>
    Boolean(currentUserId && m.sender_role === 'recruiter' && m.sender_user_id === currentUserId);

  const handleContextMenu = (e: React.MouseEvent<HTMLDivElement>, m: MessageRow) => {
    if (!canModify(m)) return;
    e.preventDefault();
    e.stopPropagation();
    setSelectedMsgId(m.id);
    setContextMenu({ messageId: m.id, x: e.clientX, y: e.clientY });
  };

  const handleStartEdit = (m: MessageRow) => {
    setContextMenu(null);
    setSelectedMsgId(m.id);
    setEditingMsgId(m.id);
    setEditingText(m.message_text);
    setErrorMsg(null);
  };

  const handleSaveEdit = async (e: React.FormEvent, messageId: string) => {
    e.preventDefault();
    if (!supabase || !currentUserId || !editingText.trim() || savingEdit) return;
    setSavingEdit(true);
    setErrorMsg(null);
    const updated = editingText.trim();

    try {
      const { error } = await supabase
        .from('candidate_messages')
        .update({ message_text: updated })
        .eq('id', messageId)
        .eq('sender_user_id', currentUserId);

      if (error) throw error;

      setAllMessages((prev) =>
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
    if (!supabase || !currentUserId) return;
    setContextMenu(null);
    setErrorMsg(null);

    try {
      const { error } = await supabase
        .from('candidate_messages')
        .delete()
        .eq('id', messageId)
        .eq('sender_user_id', currentUserId);

      if (error) throw error;

      setAllMessages((prev) => prev.filter((m) => m.id !== messageId));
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
    ? allMessages.find((m) => m.id === contextMenu.messageId) || null
    : null;

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="space-y-6 flex-1 flex flex-col min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white flex items-center gap-2.5">
            <MessageSquare className="w-6 h-6 text-purple-400" />
            <span>{txt.title}</span>
          </h1>
          <p className="text-xs sm:text-sm text-gray-400 mt-1">{txt.subtitle}</p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={loadChatWorkspace}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.09] border border-purple-500/25 text-xs font-semibold text-purple-200 flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{txt.refreshBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => setNewChatOpen(true)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:opacity-95 text-white text-xs font-semibold shadow-lg shadow-purple-600/25 flex items-center gap-1.5 transition cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>{txt.newChatBtn}</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-red-950/50 border border-red-500/35 text-red-200 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Janela principal dividida: lista de candidatos à esquerda + campo de chat amplo à direita */}
      <div className="rounded-3xl bg-gradient-to-br from-[#140a24]/85 via-[#0d0718]/80 to-[#080410]/90 backdrop-blur-xl border border-purple-400/20 shadow-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[580px] flex-1">
        {/* Coluna esquerda: Candidatos */}
        <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-e border-purple-400/15 bg-white/[0.02] flex flex-col min-w-0">
          <div className="p-4 border-b border-purple-400/15 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white">{txt.title}</h2>
              <span className="text-[11px] font-semibold text-purple-300 px-2 py-0.5 rounded-full bg-purple-950/70 border border-purple-500/25">
                {contacts.length}
              </span>
            </div>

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

          <div className="flex-1 overflow-y-auto divide-y divide-white/[0.05] max-h-[420px] lg:max-h-[520px]">
            {contacts.length === 0 ? (
              <div className="p-6 text-center space-y-2">
                <p className="text-xs font-bold text-white">{txt.noContactsTitle}</p>
                <p className="text-[11px] text-gray-400 leading-relaxed">{txt.noContactsDesc}</p>
              </div>
            ) : (
              contacts.map((c) => {
                const isSelected = c.userId === selectedCandidateId;
                return (
                  <button
                    key={c.userId}
                    type="button"
                    onClick={() => setSelectedCandidateId(c.userId)}
                    className={`w-full text-start px-4 py-3.5 transition flex items-center gap-3 cursor-pointer ${
                      isSelected
                        ? 'bg-purple-600/25 border-s-2 border-s-purple-400'
                        : 'hover:bg-white/[0.04]'
                    }`}
                  >
                    {c.avatarUrl ? (
                      <img
                        src={c.avatarUrl}
                        alt={c.name}
                        className="w-11 h-11 rounded-full object-cover border border-purple-400/40 shrink-0"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-purple-950/80 border border-purple-400/30 flex items-center justify-center text-purple-200 shrink-0">
                        <User className="w-5 h-5" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-white truncate">{c.name}</p>
                        <span className="text-[10px] text-gray-400 shrink-0">{c.lastTime}</span>
                      </div>
                      <p className="text-[10px] font-semibold text-purple-300 truncate">
                        {c.roleTitle}
                      </p>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] text-gray-400 truncate">
                          {c.lastMessage || c.roleTitle}
                        </p>
                        {c.unreadCount > 0 && (
                          <span className="min-w-[18px] h-[18px] px-1.5 rounded-full bg-emerald-500 text-black text-[10px] font-extrabold flex items-center justify-center shrink-0">
                            {c.unreadCount}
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

        {/* Área direita: Campo de mensagem e histórico */}
        <section className="lg:col-span-8 flex flex-col bg-white/[0.015] min-w-0">
          {activeContact ? (
            <>
              {/* Cabeçalho do candidato */}
              <div className="px-5 py-3.5 border-b border-purple-400/15 bg-white/[0.03] flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-3 min-w-0">
                  {activeContact.avatarUrl ? (
                    <img
                      src={activeContact.avatarUrl}
                      alt={activeContact.name}
                      className="w-10 h-10 rounded-full object-cover border border-purple-400/40 shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-purple-950/80 border border-purple-400/30 flex items-center justify-center text-purple-200 shrink-0">
                      <User className="w-5 h-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-white truncate">{activeContact.name}</h3>
                    <p className="text-[11px] text-purple-300 truncate">{activeContact.roleTitle}</p>
                  </div>
                </div>

                <Link
                  href="/dashboard/business/interviews"
                  className="px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-purple-400/25 text-xs font-semibold text-purple-200 inline-flex items-center gap-1.5 transition shrink-0"
                >
                  <Calendar className="w-3.5 h-3.5 text-purple-300" />
                  <span>{txt.scheduleInterviewBtn}</span>
                </Link>
              </div>

              {/* Mensagens */}
              <div className="flex-1 p-5 overflow-y-auto space-y-3.5 max-h-[370px] lg:max-h-[410px]">
                {threadMessages.map((m) => {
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
                        isRecruiter ? 'ms-auto items-end' : 'me-auto items-start'
                      } ${modifiable ? 'cursor-context-menu' : ''}`}
                    >
                      <div
                        className={`w-full rounded-2xl px-4 py-3 text-xs border transition ${
                          isRecruiter
                            ? isSelected
                              ? 'bg-purple-600/45 border-purple-300/70 text-white'
                              : 'bg-gradient-to-br from-purple-600/35 to-indigo-600/30 border-purple-400/35 text-white'
                            : 'bg-white/[0.07] border-white/[0.12] text-gray-100'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3 mb-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-purple-200">
                            {isRecruiter ? txt.recruiterTag : activeContact.name}
                          </span>
                          {m.subject && (
                            <span className="text-[10px] text-purple-200/80 truncate">
                              {m.subject}
                            </span>
                          )}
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
                          {m.edited && <span className="italic">({txt.editedTag})</span>}
                          <span>{formatTimeShort(m.created_at)}</span>
                          {isRecruiter &&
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
                <div ref={threadEndRef} />
              </div>

              {/* Modelos rápidos e campo de envio */}
              <div className="p-4 border-t border-purple-400/15 bg-white/[0.025] space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-semibold text-gray-400">
                      {txt.quickTemplatesLabel}:
                    </span>
                    <button
                      type="button"
                      onClick={() => setDraftText(txt.templateInterview)}
                      className="px-2.5 py-1 rounded-lg bg-purple-950/60 hover:bg-purple-900/60 border border-purple-500/25 text-[10px] text-purple-200 transition cursor-pointer"
                    >
                      {txt.scheduleInterviewBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDraftText(txt.templatePortfolio)}
                      className="px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-[10px] text-gray-200 transition cursor-pointer"
                    >
                      CV / Portfolio
                    </button>
                    <button
                      type="button"
                      onClick={() => setDraftText(txt.templateReceived)}
                      className="px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-[10px] text-gray-200 transition cursor-pointer"
                    >
                      {txt.sendBtn}
                    </button>
                  </div>

                  {draftText.trim().length > 0 && (
                    <span className="text-[10px] text-purple-300 inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {txt.typingIndicator}
                    </span>
                  )}
                </div>

                <form onSubmit={handleSendMessage} className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    value={subjectText}
                    onChange={(e) => setSubjectText(e.target.value)}
                    placeholder={txt.subjectPlaceholder}
                    className="sm:w-44 bg-black/35 border border-purple-400/20 rounded-xl px-3 py-2.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-400/60"
                  />
                  <input
                    type="text"
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                    placeholder={txt.messagePlaceholder}
                    className="flex-1 bg-black/35 border border-purple-400/20 rounded-xl px-4 py-2.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-400/60"
                  />
                  <button
                    type="submit"
                    disabled={sending || !draftText.trim() || !currentUserId}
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
              <h3 className="text-sm font-bold text-white">{txt.selectConversationTitle}</h3>
              <p className="text-xs text-gray-400 max-w-md">{txt.selectConversationDesc}</p>
            </div>
          )}
        </section>
      </div>

      {/* Modal para iniciar nova conversa com candidato */}
      {newChatOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleStartNewChat}
            className="w-full max-w-md rounded-2xl bg-[#0d0718] border border-purple-500/35 p-6 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white">{txt.newChatTitle}</h2>
              <button
                type="button"
                onClick={() => setNewChatOpen(false)}
                className="p-1 text-gray-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-gray-300 font-semibold block">
                {txt.selectCandidatePlaceholder}
              </label>
              <select
                value={newChatCandidateId}
                onChange={(e) => setNewChatCandidateId(e.target.value)}
                required
                className="w-full bg-black/45 border border-purple-500/25 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-purple-400"
              >
                <option value="" className="bg-[#0d0718]">
                  {txt.selectCandidatePlaceholder}
                </option>
                {directoryCandidates.map((cand) => (
                  <option key={cand.userId} value={cand.userId} className="bg-[#0d0718]">
                    {cand.name} — {cand.roleTitle}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-gray-300 font-semibold block">{txt.subjectPlaceholder}</label>
              <input
                type="text"
                value={newChatSubject}
                onChange={(e) => setNewChatSubject(e.target.value)}
                placeholder={txt.subjectPlaceholder}
                className="w-full bg-black/45 border border-purple-500/25 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-400"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setNewChatOpen(false)}
                className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 font-semibold cursor-pointer"
              >
                {txt.cancelBtn}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-semibold cursor-pointer"
              >
                {txt.startChatBtn}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Menu de contexto */}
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

      <div className="p-5 rounded-2xl bg-[#0c0716] border border-purple-900/40 flex items-start gap-3.5">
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