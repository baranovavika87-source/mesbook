import React, { useState, useRef, useEffect } from 'react';
import { useRoute, useLocation } from 'wouter';
import {
  Trash2,
  Loader2,
  Check,
  X,
  Paperclip,
  Camera,
  ChevronRight,
  ChevronDown,
  MessageCircle,
  Reply,
  Mic,
  RefreshCw,
  ArrowUp,
  Forward,
  Clock,
  File as FileIcon
} from 'lucide-react';
import { io } from 'socket.io-client';
import { saveSecureData, loadSecureData } from '../cryptoDB';
import { translations } from '../components/chat/chatTranslations';
import {
  NL,
  DOUBLE_NL,
  getUserId,
  uploadWithProgress,
  formatSecTimer,
  declOfNum,
  formatLastSeen,
  isMsgRead,
  formatMsTime,
  stripQuotedPrefix,
  parseContent
} from '../components/chat/chatUtils';
import { VoicePlayer } from '../components/chat/VoicePlayer';
import { ChatHeader } from '../components/chat/ChatHeader';
import { PinnedBar } from '../components/chat/PinnedBar';
import { ChatModals } from '../components/chat/ChatModals';
import { ChatProfileModal } from '../components/chat/ChatProfileModal';
import { ChatCommentsModal } from '../components/chat/ChatCommentsModal';

let socket: any = null;

export default function ChatPage() {
  const [, params] = useRoute('/chat/:chatId');
  const [, setLocation] = useLocation();
  const chatId = params?.chatId;
  const numericChatId = Number(chatId);
  const isGroupOrChannel = numericChatId >= 100000000;
  const isSavedChat = chatId === 'saved';
  const currentUserId = getUserId();
  const currentUser = (() => { try { return JSON.parse(localStorage.getItem('mesbook_user') || '{}'); } catch (e) { return {}; } })();

  const [lang] = useState<'ru' | 'en'>((localStorage.getItem('mesbook_lang') as 'ru' | 'en') || 'ru');
  const t = translations[lang] || translations.ru;

  const [textSize, setTextSize] = useState(16);
  const [wallpaper, setWallpaper] = useState('');
  const [profileTab, setProfileTab] = useState<'members' | 'media' | 'files' | 'links'>(isGroupOrChannel && !isSavedChat ? 'members' : 'media');
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);

  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [mediaPreviews, setMediaPreviews] = useState<string[]>([]);
  const [currentPreviewIndex, setCurrentPreviewIndex] = useState(0);
  const [mediaCaption, setMediaCaption] = useState('');
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);

  const [isChatMenuOpen, setIsChatMenuOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [showFileQuickBtn, setShowFileQuickBtn] = useState(false);

  const [isChatSearchOpen, setIsChatSearchOpen] = useState(false);
  const [chatSearchQuery, setChatSearchQuery] = useState('');
  const [chatSearchIdx, setChatSearchIdx] = useState(0);
  const [isDateModalOpen, setIsDateModalOpen] = useState(false);
  const [searchDateVal, setSearchDateVal] = useState('');
  const [isWallpaperModalOpen, setIsWallpaperModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteForBoth, setDeleteForBoth] = useState(true);
  const wallpaperInputRef = useRef<HTMLInputElement>(null);

  const [uploadProgressMap, setUploadProgressMap] = useState<Record<number, number>>({});
  const uploadAbortMap = useRef<Record<number, () => void>>({});

  const [highlightedMsgId, setHighlightedMsgId] = useState<number | null>(null);
  const highlightTimerRef = useRef<NodeJS.Timeout | null>(null);
  const deletedIdsRef = useRef<Set<string>>(new Set());
  const hasLoadedMessagesRef = useRef(false);

  const [isBlocked, setIsBlocked] = useState<boolean>(() => {
    return localStorage.getItem(`mesbook_blocked_${currentUserId}_${chatId}`) === '1';
  });

  const toggleBlockUser = () => {
    const next = !isBlocked;
    setIsBlocked(next);
    if (next) localStorage.setItem(`mesbook_blocked_${currentUserId}_${chatId}`, '1');
    else localStorage.removeItem(`mesbook_blocked_${currentUserId}_${chatId}`);
  };

  const wallpaperStorageKey = `mesbook_wallpaper_${currentUserId}_${chatId}`;

  useEffect(() => {
    const savedSize = Number(localStorage.getItem('mesbook_text_size')) || 16;
    const savedWallpaper = localStorage.getItem(wallpaperStorageKey) || '';
    const savedTheme = localStorage.getItem('mesbook_theme') || localStorage.getItem('theme') || 'auto';
    setTextSize(savedSize);
    setWallpaper(savedWallpaper);
    if (savedTheme === 'dark' || (savedTheme === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNowTick(Date.now()), 5000);
    return () => clearInterval(timer);
  }, []);

  const outboxKey = `mesbook_outbox_${currentUserId}_${chatId}`;
  const cacheKey = isSavedChat ? `mesbook_saved_messages_${currentUserId}` : `mesbook_messages_cache_${currentUserId}_${chatId}`;
  const pinnedStorageKey = `mesbook_pinned_${currentUserId}_${chatId}`;

  const [messages, setMessages] = useState<any[]>(() => {
    if (isSavedChat) {
      try { return JSON.parse(localStorage.getItem(`mesbook_saved_messages_${currentUserId}`) || '[]').map((m: any) => ({ ...m, isSending: false })); } catch (e) { return []; }
    }
    return [];
  });

  const isFlushingRef = useRef(false);

  const syncSavedMessages = (updatedMsgs: any[]) => {
    const clean = updatedMsgs.map(m => ({ ...m, isSending: false }));
    setMessages(clean);
    try { localStorage.setItem(`mesbook_saved_messages_${currentUserId}`, JSON.stringify(clean)); } catch (e) {}
    saveSecureData(`mesbook_saved_messages_${currentUserId}`, clean);
  };

  useEffect(() => {
    hasLoadedMessagesRef.current = false;
    deletedIdsRef.current.clear();
    const fetchLocalEncryptedMessages = async () => {
      if (isSavedChat) {
        let localArr: any[] = [];
        try { localArr = JSON.parse(localStorage.getItem(cacheKey) || '[]'); } catch (e) {}
        const cryptoArr = await loadSecureData(cacheKey);
        if (Array.isArray(cryptoArr) && cryptoArr.length > localArr.length) {
          syncSavedMessages(cryptoArr);
        } else if (localArr.length > 0) {
          saveSecureData(cacheKey, localArr);
          setMessages(localArr.map((m: any) => ({ ...m, isSending: false })));
        }
        hasLoadedMessagesRef.current = true;
        return;
      }
      const decryptedData = await loadSecureData(cacheKey);
      const outboxData = (await loadSecureData(outboxKey)) || [];
      const baseMsgs = Array.isArray(decryptedData) ? decryptedData.map((m: any) => ({ ...m, isSending: false })) : [];
      const pendingMsgs = Array.isArray(outboxData) ? outboxData.map((m: any) => ({ ...m, isSending: true })) : [];
      if (baseMsgs.length > 0 || pendingMsgs.length > 0) {
        setMessages((prev) => prev.length === 0 ? [...baseMsgs, ...pendingMsgs] : prev);
      }
      hasLoadedMessagesRef.current = true;
    };
    fetchLocalEncryptedMessages();
  }, [chatId, currentUserId, isSavedChat]);

  useEffect(() => {
    if (!isSavedChat && hasLoadedMessagesRef.current) {
      const confirmedMsgs = messages.filter(m => !m.isSending);
      saveSecureData(cacheKey, confirmedMsgs);
    }
  }, [messages, chatId, currentUserId, isSavedChat]);

  const flushOutbox = async () => {
    if (isSavedChat || isFlushingRef.current || !navigator.onLine) return;
    isFlushingRef.current = true;
    try {
      const queue: any[] = (await loadSecureData(outboxKey)) || [];
      if (queue.length === 0) { isFlushingRef.current = false; return; }
      const remaining: any[] = [];
      for (const item of queue) {
        try {
          const res = await fetch('/api/chats/' + chatId + '/messages', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + currentUserId },
            body: JSON.stringify({ content: item.content })
          });
          if (!res.ok) remaining.push(item);
        } catch (err) {
          remaining.push(item);
        }
      }
      await saveSecureData(outboxKey, remaining);
      if (remaining.length < queue.length) await loadData();
    } catch (e) {}
    isFlushingRef.current = false;
  };

  useEffect(() => {
    const onOnline = () => flushOutbox();
    window.addEventListener('online', onOnline);
    flushOutbox();
    return () => window.removeEventListener('online', onOnline);
  }, [chatId, currentUserId]);

  const [content, setContent] = useState('');
  const [showProfile, setShowProfile] = useState(false);
  const [replyingTo, setReplyingTo] = useState<any>(null);
  const [editingMsg, setEditingMsg] = useState<any>(null);
  const [isUploading] = useState(false);

  const [lightboxData, setLightboxData] = useState<{ urls: string[], index: number } | null>(null);
  const [zoomScale, setZoomScale] = useState(1);
  const [zoomPos, setZoomPos] = useState({ x: 0, y: 0 });

  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartScaleRef = useRef<number>(1);
  const panStartRef = useRef<{ x: number, y: number, origX: number, origY: number } | null>(null);
  const lastTapPhotoRef = useRef<number>(0);
  const swipeStartRef = useRef<number | null>(null);

  const openLightbox = (url: string) => {
    const allMedia = messages.reduce((acc: string[], msg: any) => {
      const { mediaUrls } = parseContent(msg.content);
      if (mediaUrls && mediaUrls.length > 0) acc.push(...mediaUrls);
      return acc;
    }, []).reverse();

    let idx = allMedia.indexOf(url);
    if (idx === -1) {
      allMedia.push(url);
      idx = allMedia.length - 1;
    }

    setZoomScale(1);
    setZoomPos({ x: 0, y: 0 });
    setLightboxData({ urls: allMedia, index: idx });
    setContextMenu(null);
  };

  const openAvatarLightbox = (url: string) => {
    if (!url) return;
    setZoomScale(1);
    setZoomPos({ x: 0, y: 0 });
    setLightboxData({ urls: [url], index: 0 });
    setContextMenu(null);
  };

  const handleLightboxTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartDistRef.current = Math.hypot(dx, dy);
      pinchStartScaleRef.current = zoomScale;
    } else if (e.touches.length === 1) {
      const now = Date.now();
      if (now - lastTapPhotoRef.current < 280) {
        if (zoomScale > 1) { setZoomScale(1); setZoomPos({ x: 0, y: 0 }); }
        else setZoomScale(2.5);
        lastTapPhotoRef.current = 0;
        return;
      }
      lastTapPhotoRef.current = now;
      if (zoomScale > 1) {
        panStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, origX: zoomPos.x, origY: zoomPos.y };
      } else {
        swipeStartRef.current = e.touches[0].clientX;
      }
    }
  };

  const handleLightboxTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchStartDistRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const newScale = Math.min(4, Math.max(1, pinchStartScaleRef.current * (dist / pinchStartDistRef.current)));
      setZoomScale(newScale);
      if (newScale === 1) setZoomPos({ x: 0, y: 0 });
    } else if (e.touches.length === 1) {
      if (zoomScale > 1 && panStartRef.current) {
        const dx = e.touches[0].clientX - panStartRef.current.x;
        const dy = e.touches[0].clientY - panStartRef.current.y;
        setZoomPos({ x: panStartRef.current.origX + dx, y: panStartRef.current.origY + dy });
      }
    }
  };

  const handleLightboxTouchEnd = (e: React.TouchEvent) => {
    if (e.changedTouches.length === 1 && zoomScale === 1 && swipeStartRef.current !== null && lightboxData) {
      const diff = swipeStartRef.current - e.changedTouches[0].clientX;
      if (diff > 50 && lightboxData.index < lightboxData.urls.length - 1) {
        setLightboxData({ ...lightboxData, index: lightboxData.index + 1 });
      } else if (diff < -50 && lightboxData.index > 0) {
        setLightboxData({ ...lightboxData, index: lightboxData.index - 1 });
      }
    }
    pinchStartDistRef.current = null;
    panStartRef.current = null;
    swipeStartRef.current = null;
    if (zoomScale < 1.05) { setZoomScale(1); setZoomPos({ x: 0, y: 0 }); }
  };

  const [swipeState, setSwipeState] = useState<{ id: number | null, offset: number }>({ id: null, offset: 0 });
  const swipeTouchRef = useRef<{ id: number, x: number, y: number, item: any, locked: 'h' | 'v' | null, vibrated: boolean } | null>(null);

  const handleMsgSwipeStart = (e: React.TouchEvent, msg: any) => {
    if (e.touches.length !== 1) return;
    swipeTouchRef.current = { id: msg.id, x: e.touches[0].clientX, y: e.touches[0].clientY, item: msg, locked: null, vibrated: false };
  };

  const handleMsgSwipeMove = (e: React.TouchEvent) => {
    const st = swipeTouchRef.current;
    if (!st || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - st.x;
    const dy = e.touches[0].clientY - st.y;
    if (!st.locked) {
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) st.locked = 'h';
      else if (Math.abs(dy) > 8) st.locked = 'v';
    }
    if (st.locked === 'h' && dx < 0) {
      const offset = Math.max(-78, dx * 0.55);
      if (offset <= -52 && !st.vibrated) {
        st.vibrated = true;
        if (window.navigator?.vibrate) window.navigator.vibrate(20);
      } else if (offset > -52 && st.vibrated) {
        st.vibrated = false;
      }
      setSwipeState({ id: st.id, offset });
    }
  };

  const handleMsgSwipeEnd = () => {
    const st = swipeTouchRef.current;
    if (st && swipeState.id === st.id && swipeState.offset <= -52) {
      if (!isChannel) {
        setReplyingTo(st.item);
        setTimeout(() => inputRef.current?.focus(), 50);
      } else {
        setActiveThread(st.item);
        loadComments(st.item.chatId || chatId, st.item.id);
      }
    }
    swipeTouchRef.current = null;
    if (swipeState.id !== null) setSwipeState({ id: null, offset: 0 });
  };

  const [contextMenu, setContextMenu] = useState<{ id: number, x: number, y: number, type: 'message' | 'comment', item: any } | null>(null);

  const [activeThread, setActiveThread] = useState<any>(null);
  const [threadComments, setThreadComments] = useState<any[]>([]);
  const [commentContent, setCommentContent] = useState('');
  const [isCommentUploading, setIsCommentUploading] = useState(false);
  const [commentReplyingTo, setCommentReplyingTo] = useState<any>(null);

  const [pinnedMessages, setPinnedMessages] = useState<any[]>(() => {
    try {
      const savedPins = localStorage.getItem(`mesbook_pinned_${currentUserId}_${chatId}`);
      return savedPins ? JSON.parse(savedPins) : [];
    } catch (e) { return []; }
  });
  const [activePinnedIndex, setActivePinnedIndex] = useState(0);

  const persistPinnedMessages = (pins: any[]) => {
    setPinnedMessages(pins);
    try { localStorage.setItem(pinnedStorageKey, JSON.stringify(pins)); } catch (e) {}
    saveSecureData(pinnedStorageKey, pins);
  };

  useEffect(() => {
    const loadSavedPins = async () => {
      try {
        const localPins = JSON.parse(localStorage.getItem(pinnedStorageKey) || '[]');
        if (localPins.length > 0) {
          setPinnedMessages(localPins);
          return;
        }
      } catch (e) {}
      const cryptoPins = await loadSecureData(pinnedStorageKey);
      if (Array.isArray(cryptoPins) && cryptoPins.length > 0) {
        setPinnedMessages(cryptoPins);
        try { localStorage.setItem(pinnedStorageKey, JSON.stringify(cryptoPins)); } catch (e) {}
      }
    };
    loadSavedPins();
  }, [chatId, currentUserId]);

  const [forwardingMsg, setForwardingMsg] = useState<any>(null);
  const [chatListForForward, setChatListForForward] = useState<any[]>([]);

  const [isLoadingRole, setIsLoadingRole] = useState(true);
  const [isMember, setIsMember] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isMuted, setIsMuted] = useState<boolean>(() => {
    return localStorage.getItem(`mesbook_muted_${currentUserId}_${chatId}`) === '1';
  });

  const toggleMuteChat = () => {
    const next = !isMuted;
    setIsMuted(next);
    if (next) localStorage.setItem(`mesbook_muted_${currentUserId}_${chatId}`, '1');
    else localStorage.removeItem(`mesbook_muted_${currentUserId}_${chatId}`);
  };

  const [membersCount, setMembersCount] = useState<number | null>(null);
  const [onlineCount, setOnlineCount] = useState<number | null>(null);
  const [chatMembers, setChatMembers] = useState<any[]>([]);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const lastTypingTime = useRef(0);

  const [isEditingChat, setIsEditingChat] = useState(false);
  const [editChatName, setEditChatName] = useState('');
  const [editChatDesc, setEditChatDesc] = useState('');
  const [editChatAvatar, setEditChatAvatar] = useState('');
  const [isSavingChat, setIsSavingChat] = useState(false);

  const [recordMode, setRecordMode] = useState<'voice' | 'video'>('voice');
  const [isAnimatingIcon, setIsAnimatingIcon] = useState(false);
  const [recordingType, setRecordingType] = useState<'voice' | 'video' | null>(null);
  const [recordingMs, setRecordingMs] = useState(0);

  const cameraModeRef = useRef<'user' | 'environment'>('user');
  const hiddenVideoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawFrameRef = useRef<number>();

  const [expandedVideoMsgId, setExpandedVideoMsgId] = useState<number | null>(null);
  const [, setUploadingMsgId] = useState<number | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const requestRef = useRef<number>();
  const startTimeRef = useRef<number>(0);
  const holdTimerRef = useRef<NodeJS.Timeout | null>(null);

  const editAvatarRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const docInputRef = useRef<HTMLInputElement>(null);
  const commentFileInputRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const commentsScrollRef = useRef<HTMLDivElement>(null);

  const pressTimer = useRef<NodeJS.Timeout | null>(null);

  const [chatInfo] = useState<any>(() => {
    if (isSavedChat) return { participant: { displayName: t.saved, isSaved: true } };
    try {
      const savedChats = JSON.parse(localStorage.getItem('mesbook_chats_' + currentUserId) || '[]');
      return savedChats.find((c: any) => String(c.id) === String(chatId) || String(c.participant?.id) === String(chatId)) || null;
    } catch (e) { return null; }
  });

  const savedName = typeof window !== 'undefined' ? sessionStorage.getItem('chat_name_' + chatId) : null;
  const displayName = isSavedChat ? t.saved : (chatInfo?.participant?.displayName || chatInfo?.name || savedName || t.companion);
  const isChannel = Boolean(chatInfo?.participant?.isChannel);
  const isGroup = Boolean(chatInfo?.participant?.isGroup && !isChannel);

  useEffect(() => {
    setProfileTab(isGroup && !isChannel ? 'members' : 'media');
  }, [isGroup, isChannel, showProfile]);

  const handleScrollToMsg = (msgId: number) => {
    const el = document.getElementById(`msg-${msgId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
      setHighlightedMsgId(null);
      requestAnimationFrame(() => {
        setHighlightedMsgId(msgId);
        highlightTimerRef.current = setTimeout(() => {
          setHighlightedMsgId(null);
        }, 1800);
      });
    }
  };

  const handleMessagesScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollToBottom(distanceFromBottom > 180);
  };

  const scrollToBottomSmooth = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    const sendPing = async () => { try { await fetch('/api/ping', { method: 'POST', headers: { 'Authorization': 'Bearer ' + currentUserId } }); } catch (e) {} };
    sendPing();
    const interval = setInterval(sendPing, 10000);
    return () => clearInterval(interval);
  }, [currentUserId]);

  useEffect(() => {
    if (!socket) socket = io(window.location.origin, { path: '/socket.io' });
    if (!isSavedChat) {
      socket.emit('join', String(chatId));
      const handleUpdate = (data?: any) => {
        const idToCheck = typeof data === 'object' && data !== null ? (data.chatId || data.id) : data;
        if (!idToCheck || String(idToCheck) === String(chatId) || Number(idToCheck) === Number(chatId)) loadData();
      };
      const handleTyping = (data: any) => {
        if (Number(data.chatId) === Number(chatId) && data.name !== chatInfo?.participant?.displayName) {
          setTypingUsers(prev => prev.includes(data.name) ? prev : [...prev, data.name]);
          setTimeout(() => setTypingUsers(prev => prev.filter(n => n !== data.name)), 3000);
        }
      };
      const handleReconnect = () => flushOutbox();
      socket.on('connect', handleReconnect);
      socket.on('chat_update', handleUpdate);
      socket.on('message_read', handleUpdate);
      socket.on('messages_read', handleUpdate);
      socket.on('message', handleUpdate);
      socket.on('typing', handleTyping);
      return () => {
        socket.off('connect', handleReconnect);
        socket.off('chat_update', handleUpdate);
        socket.off('message_read', handleUpdate);
        socket.off('messages_read', handleUpdate);
        socket.off('message', handleUpdate);
        socket.off('typing', handleTyping);
      };
    }
  }, [chatId]);

  const loadComments = async (targetChatId: any, messageId: number) => {
    try {
      const commRes = await fetch(`/api/chats/${targetChatId}/messages/${messageId}/comments`, { headers: { 'Authorization': 'Bearer ' + currentUserId } });
      if (commRes.ok) {
        const commData = await commRes.json();
        setThreadComments(
          Array.isArray(commData)
            ? commData.filter((c: any) => !deletedIdsRef.current.has(String(c.id)))
            : []
        );
      }
    } catch (e) {}
  };

  const loadData = async () => {
    if (isSavedChat) {
      try {
        const localSaved = JSON.parse(localStorage.getItem(`mesbook_saved_messages_${currentUserId}`) || '[]');
        setMessages(localSaved.map((m: any) => ({ ...m, isSending: false })));
      } catch (e) {}
      hasLoadedMessagesRef.current = true;
      setIsLoadingRole(false);
      return;
    }
    if (isGroupOrChannel) {
      try {
        const roleRes = await fetch(`/api/chats/${chatId}/is_member`, { headers: { 'Authorization': 'Bearer ' + currentUserId } });
        if (roleRes.ok) {
          const roleData = await roleRes.json();
          setIsMember(roleData.isMember);
          setIsAdmin(roleData.role === 'admin');
          setMembersCount(roleData.membersCount || 1);
          setOnlineCount(roleData.onlineCount || 1);
        }
        const membersRes = await fetch(`/api/chats/${chatId}/members`, { headers: { 'Authorization': 'Bearer ' + currentUserId } });
        if (membersRes.ok) setChatMembers(await membersRes.json());
      } catch (e) {}
    }
    setIsLoadingRole(false);
    try { await fetch('/api/chats/' + chatId + '/read', { method: 'POST', headers: { 'Authorization': 'Bearer ' + currentUserId } }); } catch (e) {}
    try {
      const msgRes = await fetch('/api/chats/' + chatId + '/messages', { headers: { 'Authorization': 'Bearer ' + currentUserId } });
      if (msgRes.ok) {
        const data = await msgRes.json();
        const serverMsgs = (Array.isArray(data.messages) ? data.messages : []).filter(
          (m: any) => !deletedIdsRef.current.has(String(m.id))
        );
        const pendingOutbox = ((await loadSecureData(outboxKey)) || []).filter(
          (m: any) => !deletedIdsRef.current.has(String(m.id))
        );
        hasLoadedMessagesRef.current = true;
        setMessages([...serverMsgs, ...pendingOutbox.map((m: any) => ({ ...m, isSending: true }))]);

        let savedPins: any[] = [];
        try { savedPins = JSON.parse(localStorage.getItem(pinnedStorageKey) || '[]'); } catch (e) {}
        if (data.pinnedMessage && !deletedIdsRef.current.has(String(data.pinnedMessage.id))) {
          const exists = savedPins.some(p => p.id === data.pinnedMessage.id);
          if (!exists) savedPins = [...savedPins, data.pinnedMessage];
        }
        const serverIds = new Set(serverMsgs.map((m: any) => m.id));
        if (savedPins.length > 0) {
          savedPins = savedPins.filter(p => serverIds.has(p.id)).map(p => serverMsgs.find((m: any) => m.id === p.id) || p);
        }
        persistPinnedMessages(savedPins);
      }
    } catch (e) {}
    if (activeThread) loadComments(activeThread.chatId || chatId, activeThread.id);
  };

  useEffect(() => { loadData(); }, [chatId, activeThread]);

  const forceScrollToBottom = () => {
    setTimeout(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        setShowScrollToBottom(false);
      }
    }, 10);
  };
  useEffect(() => { forceScrollToBottom(); }, [messages.length]);

  useEffect(() => {
    if (commentsScrollRef.current && threadComments.length > 0) {
      commentsScrollRef.current.scrollTop = commentsScrollRef.current.scrollHeight;
    }
  }, [threadComments]);

  const animateTimer = () => {
    setRecordingMs(Date.now() - startTimeRef.current);
    requestRef.current = requestAnimationFrame(animateTimer);
  };

  const cancelMediaUpload = (tempId: number) => {
    if (uploadAbortMap.current[tempId]) {
      uploadAbortMap.current[tempId]();
      delete uploadAbortMap.current[tempId];
    }
    setMessages((prev: any) => prev.filter((m: any) => m.id !== tempId));
  };

  const startRecording = async (type: 'voice' | 'video', mode: 'user' | 'environment' = 'user') => {
    try {
      setRecordingType(type);
      if (type === 'voice') {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        let options: any = {};
        if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) options = { mimeType: 'audio/webm;codecs=opus' };
        else if (MediaRecorder.isTypeSupported('audio/mp4')) options = { mimeType: 'audio/mp4' };

        const recorder = new MediaRecorder(stream, options);
        chunksRef.current = [];
        recorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
        recorder.onstop = async () => {
          const realDuration = Math.max(1, (Date.now() - startTimeRef.current) / 1000);
          const mimeType = recorder.mimeType || 'audio/webm';
          const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
          const blob = new Blob(chunksRef.current, { type: mimeType });
          const localBlobUrl = URL.createObjectURL(blob);
          stream.getTracks().forEach(tr => tr.stop());

          const tempId = Date.now();
          setUploadingMsgId(tempId);
          setUploadProgressMap(prev => ({ ...prev, [tempId]: 10 }));
          setMessages((prev: any) => [
            ...prev,
            { id: tempId, content: `[VOICE] ${localBlobUrl} D:${realDuration.toFixed(1)}`, isSending: true, isUploadingMedia: true, senderId: currentUserId, createdAt: new Date().toISOString(), read: false }
          ]);
          forceScrollToBottom();

          const formData = new FormData();
          formData.append('file', blob, `voice.${ext}`);
          formData.append('upload_preset', 'mesogram-cloud');
          formData.append('resource_type', 'auto');
          try {
            const data = await uploadWithProgress(
              formData,
              'auto',
              (pct) => setUploadProgressMap(prev => ({ ...prev, [tempId]: pct })),
              (abortFn) => { uploadAbortMap.current[tempId] = abortFn; }
            );
            if (data?.secure_url) {
              setMessages((prev: any) => prev.filter((m: any) => m.id !== tempId));
              sendDirectMessage(`[VOICE] ${data.secure_url} D:${realDuration.toFixed(1)}`);
            }
          } catch (e) {
            setMessages((prev: any) => prev.filter((m: any) => m.id !== tempId));
          }
          delete uploadAbortMap.current[tempId];
          setUploadingMsgId(null);
        };
        recorder.start();
        mediaRecorderRef.current = recorder;
        startTimeRef.current = Date.now();
        requestRef.current = requestAnimationFrame(animateTimer);
      } else {
        cameraModeRef.current = mode;
        const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const videoStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: mode } });
        setTimeout(() => {
          if (!hiddenVideoRef.current || !canvasRef.current) return;
          hiddenVideoRef.current.srcObject = videoStream;
          hiddenVideoRef.current.muted = true;
          hiddenVideoRef.current.play().catch(() => {});
          const ctx = canvasRef.current.getContext('2d');
          const drawFrame = () => {
            if (ctx && hiddenVideoRef.current && hiddenVideoRef.current.readyState >= 2) {
              const video = hiddenVideoRef.current;
              const size = Math.min(video.videoWidth, video.videoHeight);
              const x = (video.videoWidth - size) / 2;
              const y = (video.videoHeight - size) / 2;
              ctx.save();
              ctx.clearRect(0, 0, 240, 240);
              if (cameraModeRef.current === 'user') { ctx.translate(240, 0); ctx.scale(-1, 1); }
              ctx.drawImage(video, x, y, size, size, 0, 0, 240, 240);
              ctx.restore();
            }
            drawFrameRef.current = requestAnimationFrame(drawFrame);
          };
          drawFrame();
          let canvasStream;
          try { canvasStream = (canvasRef.current as any).captureStream(30); } catch (e) { canvasStream = videoStream; }
          const combinedStream = new MediaStream([canvasStream.getVideoTracks()[0], audioStream.getAudioTracks()[0]]);
          let options: any = {};
          if (MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')) options = { mimeType: 'video/webm;codecs=vp8,opus' };
          else if (MediaRecorder.isTypeSupported('video/mp4')) options = { mimeType: 'video/mp4' };

          const recorder = new MediaRecorder(combinedStream, options);
          chunksRef.current = [];
          recorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
          recorder.onstop = async () => {
            const realDuration = Math.max(1, (Date.now() - startTimeRef.current) / 1000);
            const mimeType = recorder.mimeType || 'video/webm';
            const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
            const blob = new Blob(chunksRef.current, { type: mimeType });
            const localBlobUrl = URL.createObjectURL(blob);
            audioStream.getTracks().forEach(tr => tr.stop());
            videoStream.getTracks().forEach(tr => tr.stop());
            const currentVidStream = hiddenVideoRef.current?.srcObject as MediaStream;
            currentVidStream?.getTracks().forEach(tr => tr.stop());
            if (drawFrameRef.current) cancelAnimationFrame(drawFrameRef.current);

            const tempId = Date.now();
            setUploadingMsgId(tempId);
            setUploadProgressMap(prev => ({ ...prev, [tempId]: 10 }));
            setMessages((prev: any) => [
              ...prev,
              { id: tempId, content: `[VIDEO_NOTE] ${localBlobUrl} D:${realDuration.toFixed(1)}`, isSending: true, isUploadingMedia: true, senderId: currentUserId, createdAt: new Date().toISOString(), read: false }
            ]);
            forceScrollToBottom();

            const formData = new FormData();
            formData.append('file', blob, `video.${ext}`);
            formData.append('upload_preset', 'mesogram-cloud');
            formData.append('resource_type', 'video');
            try {
              const data = await uploadWithProgress(
                formData,
                'video',
                (pct) => setUploadProgressMap(prev => ({ ...prev, [tempId]: pct })),
                (abortFn) => { uploadAbortMap.current[tempId] = abortFn; }
              );
              if (data?.secure_url) {
                setMessages((prev: any) => prev.filter((m: any) => m.id !== tempId));
                sendDirectMessage(`[VIDEO_NOTE] ${data.secure_url} D:${realDuration.toFixed(1)}`);
              }
            } catch (e) {
              setMessages((prev: any) => prev.filter((m: any) => m.id !== tempId));
            }
            delete uploadAbortMap.current[tempId];
            setUploadingMsgId(null);
          };
          recorder.start();
          mediaRecorderRef.current = recorder;
          startTimeRef.current = Date.now();
          requestRef.current = requestAnimationFrame(animateTimer);
        }, 100);
      }
    } catch (e) {
      alert('Необходим доступ к микрофону и/или камере');
      setRecordingType(null);
    }
  };

  const stopRecording = (cancel: boolean = false) => {
    if (requestRef.current) cancelAnimationFrame(requestRef.current);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      if (cancel) {
        mediaRecorderRef.current.onstop = () => {
          mediaRecorderRef.current?.stream.getTracks().forEach(tr => tr.stop());
          const currentVidStream = hiddenVideoRef.current?.srcObject as MediaStream;
          currentVidStream?.getTracks().forEach(tr => tr.stop());
        };
      }
      mediaRecorderRef.current.stop();
    } else if (cancel && mediaRecorderRef.current?.stream) {
      mediaRecorderRef.current.stream.getTracks().forEach(tr => tr.stop());
    }
    setRecordingType(null);
  };

  const toggleCamera = async (e?: React.MouseEvent | React.TouchEvent) => {
    if (e) e.stopPropagation();
    const newMode = cameraModeRef.current === 'user' ? 'environment' : 'user';
    try {
      const currentVidStream = hiddenVideoRef.current?.srcObject as MediaStream;
      if (currentVidStream) {
        currentVidStream.getVideoTracks().forEach(tr => tr.stop());
      }
      let newStream: MediaStream;
      try {
        newStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { exact: newMode } } });
      } catch {
        newStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: newMode } });
      }
      cameraModeRef.current = newMode;
      if (hiddenVideoRef.current) {
        hiddenVideoRef.current.srcObject = newStream;
        hiddenVideoRef.current.muted = true;
        await hiddenVideoRef.current.play().catch(() => {});
      }
    } catch (err) {}
  };

  const handleRecordTouchStart = (e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault();
    holdTimerRef.current = setTimeout(() => { startRecording(recordMode, cameraModeRef.current); holdTimerRef.current = null; }, 300);
  };

  const handleRecordTouchEnd = (e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault();
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
      setIsAnimatingIcon(true);
      setTimeout(() => { setRecordMode(p => p === 'voice' ? 'video' : 'voice'); setIsAnimatingIcon(false); }, 150);
    }
  };

  const sendDirectMessage = async (msgContent: string) => {
    const tempMsg = { id: Date.now() + Math.floor(Math.random() * 1000), content: msgContent, isSending: true, senderId: currentUserId, senderName: currentUser?.displayName, createdAt: new Date().toISOString(), read: false };
    if (isSavedChat) {
      let currentSaved: any[] = [];
      try { currentSaved = JSON.parse(localStorage.getItem(`mesbook_saved_messages_${currentUserId}`) || '[]'); } catch (e) {}
      const updatedSaved = [...currentSaved, { ...tempMsg, isSending: false }];
      syncSavedMessages(updatedSaved);
      forceScrollToBottom();
      return;
    }

    setMessages((prev: any) => [...prev, tempMsg]);
    forceScrollToBottom();

    const currentOutbox = (await loadSecureData(outboxKey)) || [];
    await saveSecureData(outboxKey, [...currentOutbox, tempMsg]);

    try {
      const res = await fetch('/api/chats/' + chatId + '/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + currentUserId },
        body: JSON.stringify({ content: msgContent })
      });
      if (res.ok) {
        const latestOutbox = (await loadSecureData(outboxKey)) || [];
        await saveSecureData(outboxKey, latestOutbox.filter((m: any) => m.id !== tempMsg.id));
        loadData();
      }
    } catch (error) {}
  };

  const getAuthorNameForReply = (msg: any) => {
    if (!msg) return displayName;
    if (msg.senderName) return msg.senderName;
    if (String(msg.senderId) === String(currentUserId)) return currentUser?.displayName || (lang === 'ru' ? 'Вы' : 'You');
    return displayName;
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    if (editingMsg) {
      const newTextContent = content.trim();
      let finalEditedContent = newTextContent;
      if (editingMsg.content.startsWith('> ')) {
        const parts = editingMsg.content.split(DOUBLE_NL);
        finalEditedContent = `${parts[0]}${DOUBLE_NL}${newTextContent}`;
      }
      setContent('');
      const targetEditId = editingMsg.id;
      setEditingMsg(null);
      if (isSavedChat) {
        const updated = messages.map(m => m.id === targetEditId ? { ...m, content: finalEditedContent, isEdited: true } : m);
        syncSavedMessages(updated);
        return;
      }
      try { await fetch(`/api/chats/${chatId}/messages/${targetEditId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + currentUserId }, body: JSON.stringify({ content: finalEditedContent }) }); loadData(); } catch (e) {}
      return;
    }
    const tempContent = content.trim();
    const replySnippet = replyingTo ? (parseContent(replyingTo.content).text || t.photo).split(NL).join(' ') : '';
    const replyAuthor = replyingTo ? getAuthorNameForReply(replyingTo) : '';
    const finalContent = replyingTo ? `> ${replyAuthor}: ${replySnippet}${DOUBLE_NL}${tempContent}` : tempContent;
    setContent(''); setReplyingTo(null);
    sendDirectMessage(finalContent);
  };

  const handleSendComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentContent.trim() || !activeThread) return;
    const tempContent = commentContent.trim();
    const replyAuthor = commentReplyingTo ? (commentReplyingTo.senderName || t.companion) : '';
    const replySnippet = commentReplyingTo ? (parseContent(commentReplyingTo.content).text || t.photo).split(NL).join(' ') : '';
    const finalContent = commentReplyingTo ? `> ${replyAuthor}: ${replySnippet}${DOUBLE_NL}${tempContent}` : tempContent;
    setCommentContent(''); setCommentReplyingTo(null);
    try {
      const targetChatId = activeThread.chatId || chatId;
      await fetch(`/api/chats/${targetChatId}/messages`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + currentUserId }, body: JSON.stringify({ content: finalContent, parentId: activeThread.id }) });
      loadComments(targetChatId, activeThread.id);
    } catch (error) {}
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setSelectedFiles(prev => [...prev, ...files]);
    setMediaPreviews(prev => [...prev, ...files.map(file => URL.createObjectURL(file))]);
    if (selectedFiles.length === 0) setCurrentPreviewIndex(0);
    setShowFileQuickBtn(false);
  };

  const handleDocSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setShowFileQuickBtn(false);
    setSelectedFiles([]);
    setMediaPreviews([]);
    for (const file of files) {
      const sizeKb = Math.max(1, Math.round(file.size / 1024));
      const sizeStr = sizeKb >= 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`;
      const formData = new FormData();
      formData.append('file', file);
      formData.append('upload_preset', 'mesogram-cloud');
      try {
        const res = await fetch('https://api.cloudinary.com/v1_1/wrwmuyjl/auto/upload', { method: 'POST', body: formData });
        const data = await res.json();
        if (data.secure_url) {
          sendDirectMessage(`[FILE] ${data.secure_url}|${file.name.replace(/\|/g, '_')}|${sizeStr}`);
        }
      } catch (err) {}
    }
    if (docInputRef.current) docInputRef.current.value = '';
  };

  const removeSelectedFile = (idx: number) => {
    const newFiles = [...selectedFiles];
    newFiles.splice(idx, 1);
    const newPreviews = [...mediaPreviews];
    newPreviews.splice(idx, 1);
    setSelectedFiles(newFiles);
    setMediaPreviews(newPreviews);
    if (currentPreviewIndex >= newFiles.length) {
      setCurrentPreviewIndex(Math.max(0, newFiles.length - 1));
    }
  };

  const handlePreviewSwipe = (e: React.TouchEvent) => {
    if (mediaPreviews.length <= 1) return;
    const diff = swipeStartRef.current !== null ? swipeStartRef.current - e.changedTouches[0].clientX : 0;
    if (diff > 50 && currentPreviewIndex < mediaPreviews.length - 1) {
      setCurrentPreviewIndex(prev => prev + 1);
    } else if (diff < -50 && currentPreviewIndex > 0) {
      setCurrentPreviewIndex(prev => prev - 1);
    }
    swipeStartRef.current = null;
  };

  const handleConfirmMediaUpload = async () => {
    if (selectedFiles.length === 0) return;
    setIsUploadingMedia(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of selectedFiles) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('upload_preset', 'mesogram-cloud');
        const res = await fetch('https://api.cloudinary.com/v1_1/wrwmuyjl/auto/upload', { method: 'POST', body: formData });
        const data = await res.json();
        if (data.secure_url) uploadedUrls.push(data.secure_url);
      }
      if (uploadedUrls.length > 0) {
        let finalContent = uploadedUrls.map(url => `[MEDIA] ${url}`).join(NL);
        if (mediaCaption.trim()) finalContent += `${DOUBLE_NL}${mediaCaption.trim()}`;
        sendDirectMessage(finalContent);
      }
    } catch (err) {} finally {
      setIsUploadingMedia(false); setSelectedFiles([]); setMediaPreviews([]); setMediaCaption('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleCommentFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeThread) return;
    setIsCommentUploading(true);
    const formData = new FormData(); formData.append('file', file); formData.append('upload_preset', 'mesogram-cloud');
    try {
      const res = await fetch('https://api.cloudinary.com/v1_1/wrwmuyjl/auto/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (data.secure_url) {
        const targetChatId = activeThread.chatId || chatId;
        await fetch(`/api/chats/${targetChatId}/messages`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + currentUserId }, body: JSON.stringify({ content: `[MEDIA] ${data.secure_url}`, parentId: activeThread.id }) });
        loadComments(targetChatId, activeThread.id);
      }
    } catch (err: any) {} finally { setIsCommentUploading(false); if (commentFileInputRef.current) commentFileInputRef.current.value = ''; }
  };

  const togglePin = async (msg: any) => {
    setContextMenu(null);
    const isPinned = pinnedMessages.some(m => m.id === msg.id);
    let updatedPins: any[] = [];
    if (isPinned) {
      updatedPins = pinnedMessages.filter(m => m.id !== msg.id);
      if (activePinnedIndex >= updatedPins.length) setActivePinnedIndex(Math.max(0, updatedPins.length - 1));
    } else {
      updatedPins = [...pinnedMessages, msg];
      setActivePinnedIndex(updatedPins.length - 1);
    }
    persistPinnedMessages(updatedPins);
    if (!isSavedChat) {
      try {
        const lastPinId = updatedPins.length > 0 ? updatedPins[updatedPins.length - 1].id : null;
        await fetch(`/api/chats/${chatId}/pin`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + currentUserId }, body: JSON.stringify({ messageId: lastPinId }) });
      } catch (e) {}
    }
  };

  const openForwardModal = (msg: any) => {
    setContextMenu(null); setForwardingMsg(msg);
    try { setChatListForForward(JSON.parse(localStorage.getItem('mesbook_chats_' + currentUserId) || '[]')); } catch (e) {}
  };

  const handleForward = async (targetChatId: string) => {
    if (!forwardingMsg) return;
    const senderLabel = getAuthorNameForReply(forwardingMsg);
    const cleanBody = stripQuotedPrefix(forwardingMsg.content);
    const contentToForward = `> ${t.forwardedFrom} ${senderLabel}${DOUBLE_NL}${cleanBody}`;
    setForwardingMsg(null);
    if (targetChatId === 'saved') {
      let currentSaved: any[] = [];
      try { currentSaved = JSON.parse(localStorage.getItem(`mesbook_saved_messages_${currentUserId}`) || '[]'); } catch (e) {}
      const newSavedMsg = { id: Date.now(), content: contentToForward, isSending: false, senderId: currentUserId, senderName: currentUser?.displayName, createdAt: new Date().toISOString(), read: true };
      const updated = [...currentSaved, newSavedMsg];
      try { localStorage.setItem(`mesbook_saved_messages_${currentUserId}`, JSON.stringify(updated)); } catch (e) {}
      saveSecureData(`mesbook_saved_messages_${currentUserId}`, updated);
      if (isSavedChat) setMessages(updated);
      return;
    }
    try {
      await fetch(`/api/chats/${targetChatId}/messages`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + currentUserId }, body: JSON.stringify({ content: contentToForward }) });
      if (String(targetChatId) === String(chatId)) loadData();
    } catch (e) {}
  };

  const toggleAdmin = async (userId: string | number, currentRole: string) => {
    const newRole = currentRole === 'admin' ? 'member' : 'admin';
    setChatMembers(prev => prev.map(m => String(m.id) === String(userId) ? { ...m, role: newRole } : m));
    try {
      await fetch(`/api/chats/${chatId}/members/${userId}/role`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + currentUserId }, body: JSON.stringify({ role: newRole }) });
    } catch (e) {}
  };

  const toggleReaction = async (msgId: number, reaction: string, isComment = false) => {
    setContextMenu(null);
    const updateFn = (item: any) => {
      const newR = { ...(item.reactions || {}) };
      if (item.myReaction === reaction) {
        if (newR[reaction]) {
          newR[reaction].count = Math.max(0, (newR[reaction].count || 1) - 1);
          newR[reaction].users = (newR[reaction].users || []).filter((u: any) => String(u.id) !== String(currentUserId));
        }
        if (!newR[reaction] || newR[reaction].count === 0) delete newR[reaction];
        return { ...item, reactions: newR, myReaction: null };
      } else {
        if (item.myReaction && newR[item.myReaction]) {
          newR[item.myReaction].count = Math.max(0, (newR[item.myReaction].count || 1) - 1);
          newR[item.myReaction].users = (newR[item.myReaction].users || []).filter((u: any) => String(u.id) !== String(currentUserId));
          if (newR[item.myReaction].count === 0) delete newR[item.myReaction];
        }
        if (!newR[reaction]) newR[reaction] = { count: 0, users: [] };
        newR[reaction].count = (newR[reaction].count || 0) + 1;
        const userObj = { id: currentUserId, name: currentUser?.displayName || 'U', avatar: currentUser?.avatarUrl };
        newR[reaction].users = [userObj, ...(newR[reaction].users || []).filter((u: any) => String(u.id) !== String(currentUserId))];
        return { ...item, reactions: newR, myReaction: reaction };
      }
    };
    if (isComment) {
      setThreadComments(prev => prev.map(c => c.id === msgId ? updateFn(c) : c));
    } else if (isSavedChat) {
      const updated = messages.map(m => m.id === msgId ? updateFn(m) : m);
      syncSavedMessages(updated);
      return;
    } else {
      setMessages(prev => prev.map(m => m.id === msgId ? updateFn(m) : m));
    }
    try {
      const targetChatId = isComment && activeThread ? (activeThread.chatId || chatId) : chatId;
      await fetch(`/api/chats/${targetChatId}/messages/${msgId}/reaction`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + currentUserId }, body: JSON.stringify({ reaction }) });
    } catch (e) {}
  };

  const getReactionUsers = (msg: any, key: string, rData: any) => {
    const rawUsers = Array.isArray(rData) ? rData : (Array.isArray(rData?.users) ? rData.users : []);
    const count = typeof rData === 'number' ? rData : (rData?.count || rawUsers.length || 1);
    const resolved: { id: any; name: string; avatar?: string }[] = [];

    for (const u of rawUsers) {
      const uid = u?.id || u?.userId || u;
      let avatar = u?.avatar || u?.avatarUrl;
      let name = u?.name || u?.displayName || 'U';
      if (!avatar) {
        if (String(uid) === String(currentUserId)) {
          avatar = currentUser?.avatarUrl;
          name = currentUser?.displayName || name;
        } else if (!isGroupOrChannel && chatInfo?.participant) {
          avatar = chatInfo.participant.avatarUrl;
          name = chatInfo.participant.displayName || name;
        } else if (chatMembers.length > 0) {
          const found = chatMembers.find(m => String(m.id) === String(uid));
          if (found) { avatar = found.avatarUrl; name = found.displayName || name; }
        }
      }
      resolved.push({ id: uid, name, avatar });
    }

    if (msg.myReaction === key && !resolved.some(u => String(u.id) === String(currentUserId))) {
      resolved.unshift({ id: currentUserId, name: currentUser?.displayName || 'Я', avatar: currentUser?.avatarUrl });
    }

    if (resolved.length < count && !isGroupOrChannel && chatInfo?.participant) {
      if (!resolved.some(u => String(u.id) !== String(currentUserId))) {
        resolved.push({
          id: chatInfo.participant.id || 'companion',
          name: chatInfo.participant.displayName || displayName,
          avatar: chatInfo.participant.avatarUrl
        });
      }
    }

    if (resolved.length === 0) {
      if (msg.myReaction === key || isSavedChat) {
        resolved.push({ id: currentUserId, name: currentUser?.displayName || 'Я', avatar: currentUser?.avatarUrl });
      } else if (chatInfo?.participant) {
        resolved.push({ id: 'companion', name: chatInfo.participant.displayName || displayName, avatar: chatInfo.participant.avatarUrl });
      }
    }

    return { users: resolved.slice(0, 3), count };
  };

  const deleteMessage = async (msgId: number, isComment = false) => {
    const strId = String(msgId);
    deletedIdsRef.current.add(strId);

    if (isComment) {
      setThreadComments(prev => prev.filter(c => String(c.id) !== strId));
    } else {
      if (expandedVideoMsgId === msgId) setExpandedVideoMsgId(null);
      if (replyingTo && String(replyingTo.id) === strId) setReplyingTo(null);
      if (editingMsg && String(editingMsg.id) === strId) {
        setEditingMsg(null);
        setContent('');
      }

      if (pinnedMessages.some(p => String(p.id) === strId)) {
        const updatedPins = pinnedMessages.filter(p => String(p.id) !== strId);
        persistPinnedMessages(updatedPins);
      }

      if (isSavedChat) {
        setMessages(prev => {
          const updated = prev.filter(m => String(m.id) !== strId).map(m => ({ ...m, isSending: false }));
          try { localStorage.setItem(`mesbook_saved_messages_${currentUserId}`, JSON.stringify(updated)); } catch (e) {}
          saveSecureData(`mesbook_saved_messages_${currentUserId}`, updated);
          return updated;
        });
        return;
      }

      setMessages(prev => {
        const updated = prev.filter(m => String(m.id) !== strId);
        saveSecureData(cacheKey, updated.filter(m => !m.isSending));
        return updated;
      });

      try {
        const latestOutbox = (await loadSecureData(outboxKey)) || [];
        if (latestOutbox.some((m: any) => String(m.id) === strId)) {
          await saveSecureData(outboxKey, latestOutbox.filter((m: any) => String(m.id) !== strId));
          return;
        }
      } catch (e) {}
    }

    try {
      const targetChatId = isComment && activeThread ? (activeThread.chatId || chatId) : chatId;
      await fetch(`/api/chats/${targetChatId}/messages/${msgId}`, {
        method: 'DELETE',
        headers: { 'Authorization': 'Bearer ' + currentUserId }
      });
      if (isComment && activeThread) await loadComments(targetChatId, activeThread.id);
      else await loadData();
    } catch (e) {}
  };

  const openGlobalMenu = (e: React.MouseEvent | React.TouchEvent, item: any, type: 'message' | 'comment') => {
    e.stopPropagation();
    const clientX = 'touches' in e && e.touches.length > 0 ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const clientY = 'touches' in e && e.touches.length > 0 ? e.touches[0].clientY : (e as React.MouseEvent).clientY;
    setContextMenu({ id: item.id, x: clientX, y: clientY, type, item });
  };

  const handleTouchStartPhoto = (e: React.TouchEvent | React.MouseEvent, item: any, type: 'message' | 'comment') => {
    const clientX = 'touches' in e && e.touches.length > 0 ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const clientY = 'touches' in e && e.touches.length > 0 ? e.touches[0].clientY : (e as React.MouseEvent).clientY;
    if (pressTimer.current) clearTimeout(pressTimer.current);
    pressTimer.current = setTimeout(() => {
      if (window.navigator?.vibrate) window.navigator.vibrate(35);
      setContextMenu({ id: item.id, x: clientX, y: clientY, type, item });
    }, 450);
  };

  const clearPhotoTimer = () => { if (pressTimer.current) clearTimeout(pressTimer.current); };

  const joinChat = async () => {
    try { await fetch(`/api/chats/${chatId}/join`, { method: 'POST', headers: { 'Authorization': 'Bearer ' + currentUserId } }); setIsMember(true); loadData(); } catch (e) {}
  };

  const downloadImage = async (url: string) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const objectUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl; link.download = `mesogram_photo_${Date.now()}.jpg`;
      document.body.appendChild(link); link.click(); document.body.removeChild(link);
      window.URL.revokeObjectURL(objectUrl);
    } catch (e) { window.open(url, '_blank'); }
  };

  const startEditing = (msg: any) => {
    setEditingMsg(msg);
    setContent(msg.content.startsWith('> ') ? msg.content.split(DOUBLE_NL).slice(1).join(DOUBLE_NL) : msg.content);
    setReplyingTo(null);
    setTimeout(() => inputRef.current?.focus(), 10);
  };

  const handleEditChatClick = () => {
    setEditChatName(chatInfo?.participant?.displayName || '');
    setEditChatDesc(chatInfo?.participant?.description || chatInfo?.participant?.bio || '');
    setEditChatAvatar(chatInfo?.participant?.avatarUrl || '');
    setIsEditingChat(true);
  };

  const handleEditAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsSavingChat(true);
    const formData = new FormData(); formData.append('file', file); formData.append('upload_preset', 'mesogram-cloud');
    try {
      const res = await fetch('https://api.cloudinary.com/v1_1/wrwmuyjl/auto/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (data.secure_url) setEditChatAvatar(data.secure_url);
    } catch (err) {}
    setIsSavingChat(false);
  };

  const handleSaveChatSettings = async () => {
    setIsSavingChat(true);
    try {
      const res = await fetch(`/api/chats/${chatId}`, { method: 'PATCH', headers: { 'Authorization': 'Bearer ' + currentUserId, 'Content-Type': 'application/json' }, body: JSON.stringify({ name: editChatName, description: editChatDesc, avatarUrl: editChatAvatar }) });
      if (res.ok) { setIsEditingChat(false); loadData(); }
    } catch (e) {}
    setIsSavingChat(false);
  };

  const getPinnedPreviewText = (pinMsg: any) => {
    if (!pinMsg) return '';
    const parsed = parseContent(pinMsg.content);
    if (parsed.text) return parsed.text;
    if (parsed.fileData) return parsed.fileData.name;
    if (parsed.voiceUrl) return t.voiceMsg;
    if (parsed.videoNoteUrl) return t.videoMsg;
    if (parsed.hasMedia) return t.photo;
    return t.attachment;
  };

  const lastSeen = chatInfo?.participant?.lastSeen;
  const isOnline = lastSeen ? (nowTick - lastSeen < 30000) : false;
  let subtitleText = "";
  let subtitleColor = "text-[#86868b] dark:text-[#98989d]";

  if (typingUsers.length > 0) {
    subtitleText = typingUsers.length === 1 ? (isGroupOrChannel ? `${typingUsers[0]} ${t.isTyping}` : t.isTyping) : `${typingUsers.join(', ')} ${t.areTyping}`;
  } else if (!isSavedChat) {
    if (isGroupOrChannel) {
      if (membersCount === null) subtitleText = isChannel ? t.channel : t.group;
      else subtitleText = isChannel ? `${membersCount} ${declOfNum(membersCount, t.subs, lang)}` : `${membersCount} ${declOfNum(membersCount, t.members, lang)}, ${onlineCount || 1} ${t.onlineCount}`;
    } else {
      subtitleColor = isOnline ? 'text-[#1d1d1f] dark:text-[#f5f5f7] font-medium' : 'text-[#86868b] dark:text-[#98989d]';
      subtitleText = isOnline ? t.online : formatLastSeen(lastSeen, lang);
    }
  }

  const chatMedia = messages.reduce((acc: string[], msg: any) => {
    const { mediaUrls, videoNoteUrl } = parseContent(msg.content);
    if (mediaUrls && mediaUrls.length > 0) acc.push(...mediaUrls);
    if (videoNoteUrl && videoNoteUrl !== 'loading' && !videoNoteUrl.startsWith('blob:')) acc.push(videoNoteUrl);
    return acc;
  }, []).reverse();

  const chatFiles = messages.reduce((acc: { url: string; name: string; size: string; date: string }[], msg: any) => {
    const { fileData } = parseContent(msg.content);
    if (fileData) acc.push({ ...fileData, date: msg.createdAt });
    return acc;
  }, []).reverse();

  const chatLinks = messages.reduce((acc: string[], msg: any) => {
    const { text } = parseContent(msg.content);
    const matches = text ? text.match(/https?:\/\/[^\s]+/g) : null;
    if (matches) acc.push(...matches);
    return acc;
  }, []).reverse();

  const searchMatches = chatSearchQuery.trim()
    ? messages.filter(m => parseContent(m.content).text.toLowerCase().includes(chatSearchQuery.toLowerCase())).map(m => m.id)
    : [];

  const jumpToSearchMatch = (dir: 1 | -1) => {
    if (searchMatches.length === 0) return;
    const nextIdx = (chatSearchIdx + dir + searchMatches.length) % searchMatches.length;
    setChatSearchIdx(nextIdx);
    handleScrollToMsg(searchMatches[nextIdx]);
  };

  const handleApplyWallpaper = (val: string) => {
    setWallpaper(val);
    if (val) localStorage.setItem(wallpaperStorageKey, val);
    else localStorage.removeItem(wallpaperStorageKey);
    setIsWallpaperModalOpen(false);
  };

  const handleCustomWallpaperFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') handleApplyWallpaper(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const confirmDeleteChatAction = async () => {
    setIsDeleteModalOpen(false);
    if (isSavedChat) {
      syncSavedMessages([]);
      setLocation('/');
      return;
    }
    try {
      await fetch(`/api/chats/${chatId}/${isGroupOrChannel ? 'leave' : 'delete'}`, {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + currentUserId, 'Content-Type': 'application/json' },
        body: JSON.stringify({ deleteForBoth })
      });
    } catch (e) {}
    const savedChats = JSON.parse(localStorage.getItem('mesbook_chats_' + currentUserId) || '[]').filter((c: any) => String(c.id) !== String(chatId));
    localStorage.setItem('mesbook_chats_' + currentUserId, JSON.stringify(savedChats));
    saveSecureData('mesbook_chats_' + currentUserId, savedChats);
    setLocation('/');
  };

  const findQuotedMessage = (currentMsgId: number, rawQuote: string) => {
    const targetText = rawQuote.trim().toLowerCase();
    if (!targetText) return null;
    return messages.slice().reverse().find(m => {
      if (m.id === currentMsgId) return false;
      const norm = (parseContent(m.content).text || '').split(NL).join(' ').trim().toLowerCase();
      return norm.includes(targetText);
    });
  };

  const activeThreadContent = activeThread ? parseContent(activeThread.content) : null;
  const safePinIdx = pinnedMessages.length > 0 ? Math.min(activePinnedIndex, pinnedMessages.length - 1) : 0;
  const currentPinnedMsg = pinnedMessages[safePinIdx] || pinnedMessages[0];

  return (
    <div
      className={`flex flex-col h-[100dvh] transition-colors duration-300 relative font-sans overflow-hidden selection:bg-[#1d1d1f]/20 dark:selection:bg-[#f5f5f7]/20 animate-in slide-in-from-right-8 fade-in duration-300 ease-out ${!wallpaper ? 'bg-[#f5f5f7] dark:bg-[#161618]' : ''}`}
      style={wallpaper ? { background: wallpaper.startsWith('#') ? wallpaper : `url(${wallpaper}) center/cover fixed` } : {}}
      onClick={() => { setContextMenu(null); setIsChatMenuOpen(false); setIsProfileMenuOpen(false); setShowFileQuickBtn(false); }}
    >
      {/* ЗАПИСЬ ВИДЕОКРУЖОЧКА */}
      {recordingType === 'video' && (
        <div className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[240px] h-[240px] rounded-full overflow-hidden border-[3px] border-[#1d1d1f] dark:border-[#f5f5f7] shadow-2xl z-[100] animate-in zoom-in duration-200 bg-black">
          <video ref={hiddenVideoRef} playsInline muted autoPlay className="hidden" />
          <canvas ref={canvasRef} width={240} height={240} className="w-full h-full object-cover rounded-full" />
          <div className="absolute top-4 left-1/2 -translate-x-1/2 w-3 h-3 bg-[#1d1d1f] dark:bg-[#f5f5f7] rounded-full animate-pulse shadow-sm" />
        </div>
      )}

      {/* ШАПКА ЧАТА */}
      <ChatHeader
        t={t}
        messages={messages}
        isChatSearchOpen={isChatSearchOpen}
        setIsChatSearchOpen={setIsChatSearchOpen}
        chatSearchQuery={chatSearchQuery}
        setChatSearchQuery={setChatSearchQuery}
        chatSearchIdx={chatSearchIdx}
        setChatSearchIdx={setChatSearchIdx}
        searchMatches={searchMatches}
        jumpToSearchMatch={jumpToSearchMatch}
        handleScrollToMsg={handleScrollToMsg}
        isSavedChat={isSavedChat}
        isGroupOrChannel={isGroupOrChannel}
        isOnline={isOnline}
        isMuted={isMuted}
        chatInfo={chatInfo}
        displayName={displayName}
        subtitleText={subtitleText}
        subtitleColor={subtitleColor}
        setShowProfile={setShowProfile}
        isChatMenuOpen={isChatMenuOpen}
        setIsChatMenuOpen={setIsChatMenuOpen}
        setIsDateModalOpen={setIsDateModalOpen}
        setIsWallpaperModalOpen={setIsWallpaperModalOpen}
        setIsDeleteModalOpen={setIsDeleteModalOpen}
      />

      {/* ЗАКРЕПЛЁННЫЕ СООБЩЕНИЯ */}
      <PinnedBar
        t={t}
        pinnedMessages={pinnedMessages}
        currentPinnedMsg={currentPinnedMsg}
        safePinIdx={safePinIdx}
        isAdmin={isAdmin}
        isGroupOrChannel={isGroupOrChannel}
        handleScrollToMsg={handleScrollToMsg}
        setActivePinnedIndex={setActivePinnedIndex}
        getPinnedPreviewText={getPinnedPreviewText}
        togglePin={togglePin}
      />

      {/* ОСНОВНАЯ ЛЕНТА СООБЩЕНИЙ */}
      <main
        ref={scrollRef}
        onScroll={handleMessagesScroll}
        className="flex-1 overflow-y-auto p-4 pb-4 relative"
        onClick={() => { setContextMenu(null); setIsChatMenuOpen(false); setShowFileQuickBtn(false); }}
      >
        <div className="flex flex-col w-full max-w-full">
          {(() => {
            let lastDateStr = '';
            return messages.map((msg: any) => {
              const isMe = String(msg.senderId) === String(currentUserId);
              const { text, quotedText, replyAuthor, replyBody, forwardedFrom, mediaUrls, hasMedia, hasText, isVideo, voiceUrl, videoNoteUrl, fixedDuration, fileData } = parseContent(msg.content);

              const isVoiceLoading = voiceUrl === 'loading';
              const isVideoNoteLoading = videoNoteUrl === 'loading';
              const isOnlyVideoNote = videoNoteUrl && !hasText && !hasMedia && !voiceUrl && !fileData;

              const dateObj = new Date(msg.createdAt);
              const currentDateStr = isNaN(dateObj.getTime()) ? '' : dateObj.toLocaleDateString(lang === 'ru' ? 'ru-RU' : 'en-US', { day: 'numeric', month: 'long' });
              const showDate = currentDateStr !== '' && currentDateStr !== lastDateStr;
              if (showDate) lastDateStr = currentDateStr;

              const timeStr = msg.createdAt ? new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
              const mReactionsKeys = msg.reactions ? Object.keys(msg.reactions) : [];
              const hasReactions = mReactionsKeys.length > 0;
              const isSwiping = swipeState.id === msg.id;
              const currentSwipeOffset = isSwiping ? swipeState.offset : 0;
              const isHighlighted = highlightedMsgId === msg.id;

              return (
                <div
                  key={msg.id}
                  id={`msg-${msg.id}`}
                  className={`flex flex-col w-full mb-1.5 relative animate-in slide-in-from-bottom-2 fade-in duration-300 ease-out cursor-pointer ${isHighlighted ? 'z-30' : 'z-10'}`}
                  onClick={(e) => openGlobalMenu(e, msg, 'message')}
                  onContextMenu={(e) => { e.preventDefault(); openGlobalMenu(e, msg, 'message'); }}
                  onTouchStart={(e) => handleMsgSwipeStart(e, msg)}
                  onTouchMove={handleMsgSwipeMove}
                  onTouchEnd={handleMsgSwipeEnd}
                >
                  {showDate && (
                    <div className="flex justify-center w-full my-4 relative z-0" onClick={(e) => e.stopPropagation()}>
                      <span className="bg-black/30 text-white backdrop-blur-md text-[11px] font-bold px-3 py-1 rounded-full capitalize">{currentDateStr}</span>
                    </div>
                  )}

                  <div
                    className={`flex flex-col ${isOnlyVideoNote ? 'max-w-[92vw]' : 'max-w-[85%] sm:max-w-[420px]'} ${isChannel ? 'mr-auto' : (isMe ? 'ml-auto items-end' : 'mr-auto items-start')} relative transition-all duration-300`}
                    style={{
                      transform: `translate3d(${currentSwipeOffset}px, 0, 0)`,
                      transition: isSwiping ? 'none' : 'transform 0.25s cubic-bezier(0.2, 0.9, 0.2, 1)'
                    }}
                  >
                    {currentSwipeOffset < -10 && (
                      <div
                        className="absolute -right-10 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/15 dark:bg-white/15 backdrop-blur-md flex items-center justify-center text-[#1d1d1f] dark:text-[#f5f5f7]"
                        style={{ opacity: Math.min(1, Math.abs(currentSwipeOffset) / 50), transform: `translateY(-50%) scale(${Math.min(1.1, Math.abs(currentSwipeOffset) / 52)})` }}
                      >
                        <Reply size={16} />
                      </div>
                    )}

                    {!isChannel && isGroup && !isMe && msg.senderName && !isOnlyVideoNote && (
                      <span className="text-[13px] font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] ml-2 mb-1">{msg.senderName}</span>
                    )}

                    <div
                      className={isOnlyVideoNote
                        ? `relative flex flex-col cursor-pointer bg-transparent transition-all duration-300 ease-out rounded-full ${isHighlighted ? 'ring-[3px] ring-[#1d1d1f] dark:ring-white ring-offset-[4px] ring-offset-[#f5f5f7] dark:ring-offset-[#161618] shadow-[0_12px_34px_rgba(0,0,0,0.28)] dark:shadow-[0_12px_34px_rgba(255,255,255,0.24)] scale-[1.07]' : ''}`
                        : `shadow-sm relative flex flex-col min-w-[72px] ${hasMedia ? 'w-[75vw] max-w-[320px]' : 'w-fit max-w-full'} cursor-pointer overflow-hidden transition-all duration-300 ease-out ${isChannel ? 'bg-white dark:bg-[#222224] text-[#1d1d1f] dark:text-[#f5f5f7] rounded-[22px] rounded-tl-[6px] border border-black/5 dark:border-white/5' : (isMe ? 'bg-[#1d1d1f] dark:bg-[#f5f5f7] text-[#f5f5f7] dark:text-[#1d1d1f] rounded-[18px] rounded-tr-[4px]' : 'bg-white dark:bg-[#222224] text-[#1d1d1f] dark:text-[#f5f5f7] rounded-[18px] rounded-tl-[4px] border border-black/5 dark:border-white/5')} ${isHighlighted ? 'ring-[2.5px] ring-[#1d1d1f] dark:ring-white ring-offset-[3px] ring-offset-[#f5f5f7] dark:ring-offset-[#161618] shadow-[0_12px_34px_rgba(0,0,0,0.26)] dark:shadow-[0_12px_34px_rgba(255,255,255,0.22)] scale-[1.06]' : ''}`
                      }
                      onClick={(e) => openGlobalMenu(e, msg, 'message')}
                    >
                      {forwardedFrom && (
                        <div className={`px-3 pt-2 pb-0.5 flex items-center gap-1.5 text-[12px] font-semibold ${isMe && !isChannel ? 'text-white/80 dark:text-black/75' : 'text-[#86868b] dark:text-[#98989d]'}`}>
                          <Forward size={13} className="shrink-0" />
                          <span className="truncate">{t.forwardedFrom} {forwardedFrom}</span>
                        </div>
                      )}

                      {quotedText && !text && (
                        <div
                          className="px-2.5 pt-2 pb-1"
                          onClick={(e) => {
                            e.stopPropagation();
                            const found = findQuotedMessage(msg.id, replyBody || quotedText);
                            if (found) handleScrollToMsg(found.id);
                          }}
                        >
                          <div className={`px-2.5 py-1.5 rounded-[10px] border-l-[3px] flex flex-col cursor-pointer hover:opacity-80 transition-opacity ${isMe && !isChannel ? 'bg-white/15 dark:bg-black/10 border-white dark:border-[#1d1d1f]' : 'bg-black/[0.05] dark:bg-white/[0.08] border-[#1d1d1f] dark:border-[#f5f5f7]'}`}>
                            <span className="text-[12px] font-semibold leading-tight truncate">{replyAuthor || displayName}</span>
                            <span className="text-[12px] opacity-80 truncate leading-tight mt-0.5">{replyBody || quotedText}</span>
                          </div>
                        </div>
                      )}

                      {fileData && (
                        <a
                          href={fileData.url}
                          target="_blank"
                          rel="noreferrer"
                          onClick={e => e.stopPropagation()}
                          className="flex items-center gap-3 px-3.5 py-2.5 min-w-[220px]"
                        >
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${isMe && !isChannel ? 'bg-white text-[#1d1d1f] dark:bg-[#161618] dark:text-[#f5f5f7]' : 'bg-[#1d1d1f] text-[#f5f5f7] dark:bg-[#f5f5f7] dark:text-[#1d1d1f]'}`}>
                            <FileIcon size={18} />
                          </div>
                          <div className="flex flex-col flex-1 min-w-0">
                            <span className="text-[14px] font-semibold truncate">{fileData.name}</span>
                            <div className="flex items-center justify-between text-[11px] opacity-70 mt-0.5">
                              <span>{fileData.size}</span>
                              <span className="flex items-center gap-1 ml-2">
                                {timeStr}
                                {isMe && !isChannel && (msg.isSending ? <Clock size={10} strokeWidth={2.5} /> : <div className="flex -space-x-1"><Check size={11} strokeWidth={2.5} />{isMsgRead(msg, isSavedChat) ? <Check size={11} strokeWidth={2.5} /> : null}</div>)}
                              </span>
                            </div>
                          </div>
                        </a>
                      )}

                      {(videoNoteUrl || isVideoNoteLoading) && (() => {
                        const isUploadingThis = Boolean(msg.isUploadingMedia) || isVideoNoteLoading;
                        const isExpanded = expandedVideoMsgId === msg.id;
                        const prog = uploadProgressMap[msg.id] || 15;
                        const circ = 150.8;
                        const offset = circ - (circ * Math.min(100, Math.max(8, prog))) / 100;

                        return (
                          <div className={`${isOnlyVideoNote ? '' : 'p-1.5'} flex justify-center`}>
                            <div
                              className={`relative inline-block transition-all duration-300 ease-out cursor-pointer ${
                                isExpanded
                                  ? 'w-[min(325px,84vw)] h-[min(325px,84vw)] z-50'
                                  : 'w-[225px] h-[225px] z-10'
                              }`}
                              onClick={(e) => { e.stopPropagation(); setExpandedVideoMsgId(isExpanded ? null : msg.id); }}
                            >
                              <div className={`w-full h-full rounded-full overflow-hidden bg-black relative ${isExpanded ? 'shadow-2xl' : 'shadow-sm'}`}>
                                {videoNoteUrl && videoNoteUrl !== 'loading' && (
                                  <video src={videoNoteUrl} autoPlay loop muted playsInline className="w-full h-full rounded-full object-cover" />
                                )}

                                {isUploadingThis && (
                                  <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                                    <button
                                      onClick={(e) => { e.stopPropagation(); cancelMediaUpload(msg.id); }}
                                      className="w-14 h-14 rounded-full bg-black/55 backdrop-blur-xs flex items-center justify-center text-white relative active:scale-90 transition-transform"
                                    >
                                      <svg className="absolute inset-0 w-14 h-14 -rotate-90 pointer-events-none" viewBox="0 0 56 56">
                                        <circle cx="28" cy="28" r="24" fill="none" stroke="white" strokeWidth="2.5" className="opacity-20" />
                                        <circle
                                          cx="28" cy="28" r="24" fill="none" stroke="white" strokeWidth="2.5"
                                          strokeLinecap="round"
                                          strokeDasharray={circ}
                                          strokeDashoffset={offset}
                                          className="transition-all duration-200"
                                        />
                                      </svg>
                                      <X size={22} strokeWidth={2.5} className="relative z-10" />
                                    </button>
                                  </div>
                                )}
                              </div>

                              <div className="absolute bottom-1 left-1 z-20 bg-black/55 text-white px-2.5 py-0.5 rounded-full text-[11px] font-medium flex items-center gap-1 backdrop-blur-md pointer-events-none shadow-sm">
                                <span>{formatSecTimer(fixedDuration)}</span>
                                <span className="text-[14px] leading-none">•</span>
                              </div>

                              <div className="absolute bottom-1 right-1 z-20 bg-black/55 text-white px-2.5 py-0.5 rounded-full text-[11px] font-medium flex items-center gap-1 backdrop-blur-md pointer-events-none shadow-sm">
                                <span>{timeStr}</span>
                                {isMe && !isChannel && (
                                  (isUploadingThis || msg.isSending)
                                    ? <Clock size={11} strokeWidth={2.5} className="ml-0.5" />
                                    : <div className="flex -space-x-1 ml-0.5"><Check size={10} strokeWidth={3} />{isMsgRead(msg, isSavedChat) ? <Check size={10} strokeWidth={3} /> : null}</div>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })()}

                      {(voiceUrl || isVoiceLoading) && (
                        <div className={`${hasText ? 'pb-1' : ''}`}>
                          <VoicePlayer
                            url={voiceUrl}
                            isMe={isMe && !isChannel}
                            timeStr={timeStr}
                            readStatus={isMsgRead(msg, isSavedChat)}
                            isSaved={isSavedChat}
                            fixedDuration={fixedDuration}
                            isSending={msg.isSending}
                            isUploading={Boolean(msg.isUploadingMedia) || isVoiceLoading}
                            uploadProgress={uploadProgressMap[msg.id] || 15}
                            onCancel={() => cancelMediaUpload(msg.id)}
                          />
                        </div>
                      )}

                      {hasMedia && (
                        <div className={`relative w-full overflow-hidden ${mediaUrls.length > 1 ? 'grid gap-[1px] bg-black/10 dark:bg-white/10' : 'flex justify-center bg-transparent'} ${mediaUrls.length >= 5 ? 'grid-cols-3' : mediaUrls.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                          {mediaUrls.map((url: string, idx: number) => {
                            const isSingle = mediaUrls.length === 1;
                            const itemClass = isSingle ? 'relative w-full flex justify-center' : `relative bg-[#e5e5ea] dark:bg-[#333336] ${mediaUrls.length === 3 && idx === 0 ? 'col-span-2 aspect-[2/1]' : 'aspect-square'}`;
                            const imgClass = isSingle ? 'w-full h-auto max-h-[440px] object-cover block' : 'absolute inset-0 w-full h-full object-cover block';
                            return (
                              <div key={idx} className={itemClass}>
                                {isVideo || url.match(/\.(mp4|webm|mov)$/i) || url.includes('/video/upload/') ? (
                                  <video src={url} controls className={imgClass} onClick={(e) => e.stopPropagation()} />
                                ) : (
                                  <img
                                    src={url} loading="lazy" decoding="async" className={imgClass}
                                    style={{ WebkitTouchCallout: 'none', userSelect: 'none' }}
                                    onTouchStart={(e) => handleTouchStartPhoto(e, msg, 'message')}
                                    onMouseDown={(e) => handleTouchStartPhoto(e, msg, 'message')}
                                    onTouchEnd={clearPhotoTimer} onTouchMove={clearPhotoTimer} onMouseUp={clearPhotoTimer} onMouseLeave={clearPhotoTimer}
                                    onClick={(e) => { e.stopPropagation(); clearPhotoTimer(); openLightbox(url); }}
                                    onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); openGlobalMenu(e, msg, 'message'); }}
                                    onError={(e) => { e.currentTarget.src = 'https://placehold.co/300x400/1c1c1e/ffffff?text=Image+Not+Found'; }}
                                  />
                                )}
                              </div>
                            );
                          })}

                          {(!text && !voiceUrl && !videoNoteUrl && !hasReactions) && (
                            <div className="absolute bottom-1.5 right-1.5 bg-black/45 text-white px-2 py-0.5 rounded-full text-[10px] font-medium flex items-center gap-1 backdrop-blur-md pointer-events-none">
                              {timeStr}
                              {isMe && !isChannel && (msg.isSending ? <Clock size={11} strokeWidth={2.5} className="animate-pulse ml-0.5" /> : <div className="flex -space-x-1 ml-0.5"><Check size={11} strokeWidth={2.5} />{isMsgRead(msg, isSavedChat) ? <Check size={11} strokeWidth={2.5} /> : null}</div>)}
                            </div>
                          )}
                        </div>
                      )}

                      {text && (
                        <div className={`px-3 pt-2 ${hasReactions ? 'pb-1' : 'pb-2'}`}>
                          {quotedText && (
                            <div
                              className={`mb-1.5 px-2.5 py-1.5 rounded-[10px] border-l-[3px] flex flex-col cursor-pointer hover:opacity-80 transition-opacity ${isMe && !isChannel ? 'bg-white/15 dark:bg-black/10 border-white dark:border-[#1d1d1f]' : 'bg-black/[0.05] dark:bg-white/[0.08] border-[#1d1d1f] dark:border-[#f5f5f7]'}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                const found = findQuotedMessage(msg.id, replyBody || quotedText);
                                if (found) handleScrollToMsg(found.id);
                              }}
                            >
                              <span className="text-[12px] font-semibold leading-tight truncate">{replyAuthor || displayName}</span>
                              <span className="text-[12px] opacity-80 truncate leading-tight mt-0.5">{replyBody || quotedText}</span>
                            </div>
                          )}
                          <div className="leading-[1.35] break-words whitespace-pre-wrap" style={{ fontSize: `${textSize}px` }}>
                            {text}
                            {(!voiceUrl && !videoNoteUrl && !hasReactions) && (
                              <span className={`float-right inline-flex items-center gap-1 text-[10px] ml-3 mt-1.5 pointer-events-none select-none relative top-[2px] ${isMe && !isChannel ? 'opacity-65 text-current' : 'text-[#86868b] dark:text-[#98989d]'}`}>
                                {msg.isEdited && <span className="italic mr-0.5">{t.edited}</span>}
                                {timeStr}
                                {isMe && !isChannel && (msg.isSending ? <Clock size={11} strokeWidth={2.5} className="animate-pulse ml-0.5" /> : <div className="flex -space-x-1 ml-0.5"><Check size={12} strokeWidth={2.5} />{isMsgRead(msg, isSavedChat) ? <Check size={12} strokeWidth={2.5} /> : null}</div>)}
                              </span>
                            )}
                            <div className="clear-both"></div>
                          </div>
                        </div>
                      )}

                      {hasReactions && !isOnlyVideoNote && (
                        <div className="px-2.5 pt-1 pb-2 flex flex-wrap items-end gap-1.5">
                          {mReactionsKeys.map(key => {
                            const rData = msg.reactions[key];
                            const { users: rUsers, count } = getReactionUsers(msg, key, rData);
                            const isSelected = msg.myReaction === key;

                            return (
                              <button
                                key={key}
                                onClick={(e) => { e.stopPropagation(); toggleReaction(msg.id, key); }}
                                className={`flex items-center gap-1.5 h-[28px] pl-2.5 pr-1.5 rounded-full transition-all active:scale-90 ${
                                  isMe && !isChannel
                                    ? (isSelected ? 'bg-white/25 dark:bg-black/20 text-[#f5f5f7] dark:text-[#1d1d1f]' : 'bg-white/12 dark:bg-black/10 text-[#f5f5f7] dark:text-[#1d1d1f]')
                                    : (isSelected ? 'bg-[#1d1d1f]/15 dark:bg-white/20 text-[#1d1d1f] dark:text-[#f5f5f7]' : 'bg-black/[0.06] dark:bg-white/[0.08] text-[#1d1d1f] dark:text-[#f5f5f7]')
                                }`}
                              >
                                <span className="text-[14px] leading-none flex items-center justify-center">{key}</span>
                                {rUsers.length > 0 && count <= 3 ? (
                                  <div className="flex items-center -space-x-1.5">
                                    {rUsers.map((u, idx) => (
                                      <div key={idx} className="w-[20px] h-[20px] rounded-full overflow-hidden shrink-0 flex items-center justify-center bg-[#e5e5ea] dark:bg-[#333336] text-[9px] font-bold text-[#1d1d1f] dark:text-[#f5f5f7] ring-1 ring-black/10 dark:ring-white/10">
                                        {u.avatar && u.avatar.length > 5 ? <img src={u.avatar} className="w-full h-full object-cover" /> : (u.name || 'U').charAt(0).toUpperCase()}
                                      </div>
                                    ))}
                                  </div>
                                ) : (
                                  <span className="text-[12px] font-semibold leading-none pr-1">{count}</span>
                                )}
                              </button>
                            );
                          })}

                          {(!voiceUrl && !videoNoteUrl) && (
                            <span className={`ml-auto inline-flex items-center gap-1 text-[10px] pl-2 leading-none pb-0.5 pointer-events-none select-none ${isMe && !isChannel ? 'opacity-65 text-current' : 'text-[#86868b] dark:text-[#98989d]'}`}>
                              {msg.isEdited && <span className="italic mr-0.5">{t.edited}</span>}
                              {timeStr}
                              {isMe && !isChannel && (msg.isSending ? <Clock size={11} strokeWidth={2.5} className="animate-pulse ml-0.5" /> : <div className="flex -space-x-1 ml-0.5"><Check size={12} strokeWidth={2.5} />{isMsgRead(msg, isSavedChat) ? <Check size={12} strokeWidth={2.5} /> : null}</div>)}
                            </span>
                          )}
                        </div>
                      )}

                      {isChannel && (
                        <button onClick={(e) => { e.stopPropagation(); setActiveThread(msg); loadComments(msg.chatId || chatId, msg.id); }} className="w-full flex items-center justify-between px-3.5 py-2.5 border-t border-black/5 dark:border-white/5 bg-black/[0.02] dark:bg-white/[0.02] hover:bg-black/[0.04]">
                          <div className="flex gap-2 items-center">
                            <MessageCircle size={15} className="text-[#86868b] dark:text-[#98989d]" />
                            <span className="text-[12px] font-medium text-[#86868b] dark:text-[#98989d]">{(msg.commentsCount || 0) > 0 ? `${msg.commentsCount} ${declOfNum(msg.commentsCount || 0, t.commentsCount, lang)}` : t.comments}</span>
                          </div>
                          <ChevronRight size={15} className="text-[#86868b] dark:text-[#98989d]" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            });
          })()}
        </div>
      </main>

      {/* КНОПКА ПРОКРУТКИ В КОНЕЦ ПЕРЕПИСКИ */}
      {!activeThread && showScrollToBottom && (
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); scrollToBottomSmooth(); }}
          className="fixed right-4 bottom-[88px] z-30 w-[44px] h-[44px] rounded-full bg-white/90 dark:bg-[#222224]/90 backdrop-blur-xl border border-black/[0.08] dark:border-white/[0.1] shadow-[0_6px_22px_rgba(0,0,0,0.14)] dark:shadow-[0_6px_22px_rgba(0,0,0,0.45)] flex items-center justify-center text-[#1d1d1f] dark:text-[#f5f5f7] active:scale-90 transition-all animate-in fade-in zoom-in-90 duration-200"
          aria-label="В конец переписки"
        >
          <ChevronDown size={22} strokeWidth={2.3} />
        </button>
      )}

      {/* ПАНЕЛЬ ОТПРАВКИ СООБЩЕНИЯ */}
      {!activeThread && (
        <div className="bg-white/90 dark:bg-[#161618]/90 border-t border-black/5 dark:border-white/5 relative z-10 flex flex-col backdrop-blur-xl">
          {isBlocked ? (
            <div className="p-3 pb-6">
              <button onClick={toggleBlockUser} className="w-full py-3 bg-transparent text-[#ff3b30] font-semibold text-[16px] text-center active:bg-black/5 dark:active:bg-white/5 rounded-[12px] transition-colors">
                {t.unblock}
              </button>
            </div>
          ) : (
            <>
              {(replyingTo || editingMsg) && (
                <div className="flex items-center justify-between mb-1 mt-3 mx-4 px-4 py-2.5 bg-[#f5f5f7] dark:bg-[#222224] rounded-[14px] border-l-[3px] border-[#1d1d1f] dark:border-[#f5f5f7]">
                  <div className="flex flex-col mr-4 min-w-0">
                    <span className="text-[12px] font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] truncate">
                      {editingMsg ? t.editing : `${t.replyAction} ${getAuthorNameForReply(replyingTo)}`}
                    </span>
                    <span className="text-[13px] text-[#86868b] dark:text-[#98989d] truncate">
                      {editingMsg ? (parseContent(editingMsg.content).text || t.photo) : (parseContent(replyingTo.content).text || t.photo)}
                    </span>
                  </div>
                  <button type="button" onClick={() => { setReplyingTo(null); setEditingMsg(null); setContent(''); }} className="p-1.5 flex-shrink-0 text-[#86868b]"><X size={16} /></button>
                </div>
              )}

              {(!isGroupOrChannel || isMember) && !(isChannel && !isAdmin) ? (
                recordingType ? (
                  <div className="p-3 flex items-center justify-between pb-6">
                    <div className="flex items-center gap-3">
                      <button type="button" onClick={() => stopRecording(true)} className="text-[#1d1d1f] dark:text-[#f5f5f7] p-2 active:scale-95 transition-transform"><Trash2 size={24} /></button>
                      {recordingType === 'video' && (
                        <button type="button" onClick={toggleCamera} className="text-[#1d1d1f] dark:text-[#f5f5f7] p-2 active:scale-95 transition-transform"><RefreshCw size={22} /></button>
                      )}
                    </div>
                    <div className="flex flex-col items-center flex-1">
                      <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 bg-[#1d1d1f] dark:bg-[#f5f5f7] rounded-full animate-pulse" />
                        <span className="font-mono text-[#1d1d1f] dark:text-[#f5f5f7] text-[15px] font-semibold tracking-wide">{formatMsTime(recordingMs)}</span>
                      </div>
                    </div>
                    <button type="button" onClick={() => stopRecording(false)} className="w-[38px] h-[38px] shrink-0 rounded-full bg-[#1d1d1f] dark:bg-[#f5f5f7] text-[#f5f5f7] dark:text-[#1d1d1f] flex items-center justify-center active:scale-95 transition-transform"><ArrowUp size={20} strokeWidth={2.5} /></button>
                  </div>
                ) : (
                  <form onSubmit={handleSend} className="p-3 flex items-center gap-2 pb-6 relative">
                    <input type="file" accept="image/*,video/*" multiple className="hidden" ref={fileInputRef} onChange={handleFileSelect} />
                    <input type="file" accept="*/*" multiple className="hidden" ref={docInputRef} onChange={handleDocSelect} />

                    <div className="relative" onClick={e => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowFileQuickBtn(true);
                          fileInputRef.current?.click();
                        }}
                        disabled={isUploading}
                        className="w-[38px] h-[38px] shrink-0 flex items-center justify-center text-[#86868b] disabled:opacity-50 hover:bg-black/5 dark:hover:bg-white/5 rounded-full transition-colors"
                      >
                        {isUploading ? <Loader2 size={22} className="animate-spin" /> : <Paperclip size={22} />}
                      </button>

                      {showFileQuickBtn && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowFileQuickBtn(false);
                            docInputRef.current?.click();
                          }}
                          className="absolute bottom-12 left-0 px-3.5 py-2 bg-white dark:bg-[#222224] rounded-full shadow-lg border border-black/10 dark:border-white/10 text-[13px] font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] flex items-center gap-2 whitespace-nowrap z-30 animate-in zoom-in-95"
                        >
                          <FileIcon size={15} /> {t.file}
                        </button>
                      )}
                    </div>

                    <input ref={inputRef} className="flex-1 bg-[#f5f5f7] dark:bg-[#222224] border border-black/5 dark:border-white/5 rounded-[20px] px-4 py-2 outline-none text-[#1d1d1f] dark:text-[#f5f5f7] text-[15px]" value={content} onChange={(e) => { setContent(e.target.value); if (Date.now() - lastTypingTime.current > 2000) { lastTypingTime.current = Date.now(); socket?.emit('typing', { chatId, name: currentUser?.displayName }); } }} placeholder={t.messagePlaceholder} />
                    {!content.trim() ? (
                      <button
                        type="button"
                        onMouseDown={handleRecordTouchStart} onMouseUp={handleRecordTouchEnd}
                        onTouchStart={handleRecordTouchStart} onTouchEnd={handleRecordTouchEnd} onMouseLeave={handleRecordTouchEnd}
                        className="w-[38px] h-[38px] shrink-0 rounded-full flex items-center justify-center text-[#86868b] hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer select-none relative"
                        style={{ WebkitTapHighlightColor: 'transparent', touchAction: 'manipulation' }}
                      >
                        <div className={`transition-transform duration-150 absolute inset-0 flex items-center justify-center ${isAnimatingIcon ? 'scale-0' : 'scale-100'}`}>
                          {recordMode === 'voice' ? <Mic size={24} strokeWidth={1.5} /> : <Camera size={24} strokeWidth={1.5} />}
                        </div>
                      </button>
                    ) : (
                      <button type="submit" disabled={isUploading} className="w-[38px] h-[38px] shrink-0 rounded-full bg-[#1d1d1f] dark:bg-[#f5f5f7] text-[#f5f5f7] dark:text-[#1d1d1f] flex items-center justify-center disabled:opacity-50 transition-transform active:scale-95"><ArrowUp size={20} strokeWidth={2.5} /></button>
                    )}
                  </form>
                )
              ) : isLoadingRole ? (
                <div className="flex items-center gap-2 px-3 py-3 pb-6 opacity-50"><div className="w-[38px] h-[38px] rounded-full bg-black/5 dark:bg-white/5 animate-pulse"></div><div className="flex-1 h-[38px] rounded-full bg-black/5 dark:bg-white/5 animate-pulse"></div><div className="w-[38px] h-[38px] rounded-full bg-black/5 dark:bg-white/5 animate-pulse"></div></div>
              ) : !isMember ? (
                <div className="flex items-center justify-center pt-2 pb-6 px-4"><button onClick={joinChat} className="w-full py-3 bg-[#1d1d1f] dark:bg-[#f5f5f7] text-[#f5f5f7] dark:text-[#1d1d1f] font-semibold rounded-[16px] text-[15px]">{isChannel ? t.subscribe : t.joinGroup}</button></div>
              ) : (
                <div className="flex items-center justify-center pt-2 pb-6"><button onClick={toggleMuteChat} className="text-[#86868b] text-[15px] font-medium">{isMuted ? t.unmute : t.mute}</button></div>
              )}
            </>
          )}
        </div>
      )}

      {/* ПРОФИЛЬ ЧАТА / КАНАЛА */}
      <ChatProfileModal
        showProfile={showProfile}
        setShowProfile={setShowProfile}
        chatInfo={chatInfo}
        t={t}
        lang={lang}
        currentUserId={currentUserId}
        displayName={displayName}
        subtitleText={subtitleText}
        subtitleColor={subtitleColor}
        isGroupOrChannel={isGroupOrChannel}
        isChannel={isChannel}
        isGroup={isGroup}
        isAdmin={isAdmin}
        isMuted={isMuted}
        toggleMuteChat={toggleMuteChat}
        isBlocked={isBlocked}
        toggleBlockUser={toggleBlockUser}
        isProfileMenuOpen={isProfileMenuOpen}
        setIsProfileMenuOpen={setIsProfileMenuOpen}
        isEditingChat={isEditingChat}
        setIsEditingChat={setIsEditingChat}
        isSavingChat={isSavingChat}
        handleEditChatClick={handleEditChatClick}
        handleSaveChatSettings={handleSaveChatSettings}
        editChatName={editChatName}
        setEditChatName={setEditChatName}
        editChatDesc={editChatDesc}
        setEditChatDesc={setEditChatDesc}
        editChatAvatar={editChatAvatar}
        editAvatarRef={editAvatarRef}
        handleEditAvatarUpload={handleEditAvatarUpload}
        openForwardModal={openForwardModal}
        profileTab={profileTab}
        setProfileTab={setProfileTab}
        chatMembers={chatMembers}
        toggleAdmin={toggleAdmin}
        chatMedia={chatMedia}
        openLightbox={openLightbox}
        openAvatarLightbox={openAvatarLightbox}
        chatFiles={chatFiles}
        chatLinks={chatLinks}
      />

      {/* МОДАЛКА КОММЕНТАРИЕВ КАНАЛА */}
      <ChatCommentsModal
        activeThread={activeThread}
        setActiveThread={setActiveThread}
        activeThreadContent={activeThreadContent}
        displayName={displayName}
        t={t}
        commentsScrollRef={commentsScrollRef}
        threadComments={threadComments}
        setContextMenu={setContextMenu}
        openGlobalMenu={openGlobalMenu}
        handleTouchStartPhoto={handleTouchStartPhoto}
        clearPhotoTimer={clearPhotoTimer}
        openLightbox={openLightbox}
        toggleReaction={toggleReaction}
        commentReplyingTo={commentReplyingTo}
        setCommentReplyingTo={setCommentReplyingTo}
        handleSendComment={handleSendComment}
        commentFileInputRef={commentFileInputRef}
        handleCommentFileUpload={handleCommentFileUpload}
        isCommentUploading={isCommentUploading}
        commentContent={commentContent}
        setCommentContent={setCommentContent}
      />

      {/* ВСЕ МОДАЛКИ, ЛАЙТБОКС И КОНТЕКСТНОЕ МЕНЮ */}
      <ChatModals
        t={t}
        currentUserId={currentUserId}
        displayName={displayName}
        isChannel={isChannel}
        isAdmin={isAdmin}
        isGroupOrChannel={isGroupOrChannel}
        isSavedChat={isSavedChat}
        messages={messages}
        pinnedMessages={pinnedMessages}
        handleScrollToMsg={handleScrollToMsg}
        selectedFiles={selectedFiles}
        setSelectedFiles={setSelectedFiles}
        mediaPreviews={mediaPreviews}
        setMediaPreviews={setMediaPreviews}
        currentPreviewIndex={currentPreviewIndex}
        setCurrentPreviewIndex={setCurrentPreviewIndex}
        mediaCaption={mediaCaption}
        setMediaCaption={setMediaCaption}
        isUploadingMedia={isUploadingMedia}
        docInputRef={docInputRef}
        fileInputRef={fileInputRef}
        swipeStartRef={swipeStartRef}
        handlePreviewSwipe={handlePreviewSwipe}
        removeSelectedFile={removeSelectedFile}
        handleConfirmMediaUpload={handleConfirmMediaUpload}
        isDeleteModalOpen={isDeleteModalOpen}
        setIsDeleteModalOpen={setIsDeleteModalOpen}
        deleteForBoth={deleteForBoth}
        setDeleteForBoth={setDeleteForBoth}
        confirmDeleteChatAction={confirmDeleteChatAction}
        isDateModalOpen={isDateModalOpen}
        setIsDateModalOpen={setIsDateModalOpen}
        searchDateVal={searchDateVal}
        setSearchDateVal={setSearchDateVal}
        isWallpaperModalOpen={isWallpaperModalOpen}
        setIsWallpaperModalOpen={setIsWallpaperModalOpen}
        wallpaperInputRef={wallpaperInputRef}
        handleCustomWallpaperFile={handleCustomWallpaperFile}
        forwardingMsg={forwardingMsg}
        setForwardingMsg={setForwardingMsg}
        chatListForForward={chatListForForward}
        handleForward={handleForward}
        lightboxData={lightboxData}
        setLightboxData={setLightboxData}
        zoomScale={zoomScale}
        setZoomScale={setZoomScale}
        zoomPos={zoomPos}
        setZoomPos={setZoomPos}
        pinchStartDistRef={pinchStartDistRef}
        panStartRef={panStartRef}
        handleLightboxTouchStart={handleLightboxTouchStart}
        handleLightboxTouchMove={handleLightboxTouchMove}
        handleLightboxTouchEnd={handleLightboxTouchEnd}
        downloadImage={downloadImage}
        contextMenu={contextMenu}
        setContextMenu={setContextMenu}
        toggleReaction={toggleReaction}
        setCommentReplyingTo={setCommentReplyingTo}
        setReplyingTo={setReplyingTo}
        togglePin={togglePin}
        openForwardModal={openForwardModal}
        startEditing={startEditing}
        deleteMessage={deleteMessage}
      />
    </div>
  );
}
