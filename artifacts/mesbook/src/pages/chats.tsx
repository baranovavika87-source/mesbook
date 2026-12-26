import type React from 'react';
import { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'wouter';
import { Search, MessageSquare, Users, X, ArrowLeft } from 'lucide-react';
import { io } from 'socket.io-client';
import { saveSecureData, loadSecureData } from '../cryptoDB';
import { translations } from '../components/chats/chatsTranslations';
import { getUserId } from '../components/chats/chatsUtils';
import { ChatCard, GlobalUserCard } from '../components/chats/ChatListItem';
import { ChatsSidebar } from '../components/chats/ChatsSidebar';
import { ChatsModals } from '../components/chats/ChatsModals';
import { MesoHeaderTitle, type ConnectionStatus } from '../components/chats/MesoHeaderTitle';

let socket: any = null;

type ChatFilter = 'all' | 'private' | 'groups' | 'channels';

export default function ChatsPage() {
  const [search, setSearch] = useState('');
  const currentUserId = getUserId();

  const [lang] = useState<'ru' | 'en'>((localStorage.getItem('mesbook_lang') as 'ru' | 'en') || 'ru');
  const t = translations[lang];
  const [showWallTab] = useState(() => localStorage.getItem('mesbook_show_wall_tab') === 'true');

  const [activeFilter, setActiveFilter] = useState<ChatFilter>('all');
  const [openSwipeChatId, setOpenSwipeChatId] = useState<string | null>(null);
  const [muteTick, setMuteTick] = useState(0);

  const pinnedChatsStorageKey = `mesbook_pinned_chats_${currentUserId}`;
  const [pinnedChatIds, setPinnedChatIds] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(`mesbook_pinned_chats_${currentUserId}`) || '[]');
      return Array.isArray(saved) ? saved.map(String) : [];
    } catch (e) { return []; }
  });

  const togglePinChat = (id: string) => {
    setPinnedChatIds(prev => {
      const next = prev.includes(id) ? prev.filter(x => x !== id) : [id, ...prev];
      try { localStorage.setItem(pinnedChatsStorageKey, JSON.stringify(next)); } catch (e) {}
      return next;
    });
  };

  const toggleMuteChat = (id: string) => {
    const key = `mesbook_muted_${currentUserId}_${id}`;
    if (localStorage.getItem(key) === '1') localStorage.removeItem(key);
    else localStorage.setItem(key, '1');
    setMuteTick(v => v + 1);
  };

  const isChatMuted = (id: any) => {
    void muteTick;
    return localStorage.getItem(`mesbook_muted_${currentUserId}_${id}`) === '1';
  };

  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>(() =>
    typeof navigator !== 'undefined' && !navigator.onLine ? 'connecting' : 'updating'
  );
  const statusTimerRef = useRef<any>(null);

  const [chats, setChats] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem('mesbook_chats_' + currentUserId);
      return saved ? JSON.parse(saved) : [];
    } catch (e) { return []; }
  });

  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const [modalType, setModalType] = useState<'group' | 'channel' | null>(null);
  const [groupName, setGroupName] = useState('');
  const [channelName, setChannelName] = useState('');
  const [channelDesc, setChannelDesc] = useState('');
  const [modalAvatarUrl, setModalAvatarUrl] = useState('');
  const [isUploadingModalAvatar, setIsUploadingModalAvatar] = useState(false);
  const [isCreatingChat, setIsCreatingChat] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [currentUser, setCurrentUser] = useState<any>(() => {
    try {
      const saved = localStorage.getItem('mesbook_user');
      return saved ? JSON.parse(saved) : null;
    } catch (e) { return null; }
  });

  const [accounts, setAccounts] = useState<any[]>(() => {
    try {
      const accs = JSON.parse(localStorage.getItem('mesbook_accounts') || '[]');
      const unique = Array.from(new Map(accs.map((a: any) => [String(a.id), a])).values());
      localStorage.setItem('mesbook_accounts', JSON.stringify(unique));
      return unique;
    } catch (e) { return []; }
  });

  const [showAddAccountModal, setShowAddAccountModal] = useState(false);
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newName, setNewName] = useState('');
  const [isAddingAccount, setIsAddingAccount] = useState(false);

  const [savedMessages, setSavedMessages] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem('mesbook_saved_messages_' + currentUserId);
      return saved ? JSON.parse(saved).map((m: any) => ({ ...m, isSending: false })) : [];
    } catch (e) { return []; }
  });

  const [, setLocation] = useLocation();
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    const syncEncryptedStorage = async () => {
      const encChats = await loadSecureData('mesbook_chats_' + currentUserId);
      if (Array.isArray(encChats) && encChats.length > 0) {
        setChats(encChats);
        try { localStorage.setItem('mesbook_chats_' + currentUserId, JSON.stringify(encChats)); } catch (e) {}
      } else if (chats.length > 0) {
        saveSecureData('mesbook_chats_' + currentUserId, chats);
      }

      const encSaved = await loadSecureData('mesbook_saved_messages_' + currentUserId);
      if (Array.isArray(encSaved) && encSaved.length > 0) {
        const cleanSaved = encSaved.map((m: any) => ({ ...m, isSending: false }));
        setSavedMessages(cleanSaved);
        try { localStorage.setItem('mesbook_saved_messages_' + currentUserId, JSON.stringify(cleanSaved)); } catch (e) {}
      } else if (savedMessages.length > 0) {
        saveSecureData('mesbook_saved_messages_' + currentUserId, savedMessages);
      }
    };
    syncEncryptedStorage();
  }, [currentUserId]);

  useEffect(() => {
    const sendPing = async () => {
      try { await fetch('/api/ping', { method: 'POST', headers: { 'Authorization': 'Bearer ' + currentUserId } }); } catch (e) {}
    };
    sendPing();
    const interval = setInterval(sendPing, 10000);
    return () => clearInterval(interval);
  }, [currentUserId]);

  useEffect(() => {
    const savedTheme = localStorage.getItem('mesbook_theme') || localStorage.getItem('theme') || 'auto';
    if (
      savedTheme === 'dark' ||
      (savedTheme === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches)
    ) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    const fetchMe = async () => {
      try {
        const res = await fetch('/api/me', { headers: { 'Authorization': 'Bearer ' + currentUserId } });
        if (res.ok) {
          const user = await res.json();
          setCurrentUser(user);
          setAccounts(prev => {
            const newAccs = [...prev.filter(a => String(a.id) !== String(user.id)), user];
            localStorage.setItem('mesbook_accounts', JSON.stringify(newAccs));
            return newAccs;
          });
        }
      } catch (e) {}
    };
    fetchMe();
  }, [currentUserId]);

  const loadChats = async (showUpdating = false) => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setConnectionStatus('connecting');
      return;
    }

    const startedAt = Date.now();
    if (showUpdating) {
      if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
      setConnectionStatus('updating');
    }

    let success = false;
    try {
      const res = await fetch('/api/chats', { headers: { 'Authorization': 'Bearer ' + currentUserId, 'Content-Type': 'application/json' } });
      if (res.ok) {
        const data = await res.json();
        setChats(data);
        localStorage.setItem('mesbook_chats_' + currentUserId, JSON.stringify(data));
        saveSecureData('mesbook_chats_' + currentUserId, data);
        success = true;
      }
    } catch (e) {
      setConnectionStatus('connecting');
    }

    try {
      const saved = localStorage.getItem('mesbook_saved_messages_' + currentUserId);
      if (saved) {
        const parsed = JSON.parse(saved).map((m: any) => ({ ...m, isSending: false }));
        setSavedMessages(parsed);
        saveSecureData('mesbook_saved_messages_' + currentUserId, parsed);
      } else {
        const encSaved = await loadSecureData('mesbook_saved_messages_' + currentUserId);
        if (Array.isArray(encSaved)) {
          setSavedMessages(encSaved.map((m: any) => ({ ...m, isSending: false })));
        }
      }
    } catch (e) {}

    if (success) {
      const elapsed = Date.now() - startedAt;
      const delay = showUpdating ? Math.max(0, 420 - elapsed) : 0;
      if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
      statusTimerRef.current = setTimeout(() => {
        if (typeof navigator === 'undefined' || navigator.onLine) {
          setConnectionStatus('ready');
        }
      }, delay);
    }
  };

  useEffect(() => {
    loadChats(true);
    if (!socket) socket = io(window.location.origin, { path: '/socket.io' });

    const handleSilentUpdate = () => loadChats(false);
    const handleConnect = () => loadChats(true);
    const handleDisconnect = () => setConnectionStatus('connecting');
    const handleOnline = () => loadChats(true);
    const handleOffline = () => setConnectionStatus('connecting');

    socket.on('global_update', handleSilentUpdate);
    socket.on('chat_update', handleSilentUpdate);
    socket.on('typing_global', handleSilentUpdate);
    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleDisconnect);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
      socket.off('global_update', handleSilentUpdate);
      socket.off('chat_update', handleSilentUpdate);
      socket.off('typing_global', handleSilentUpdate);
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleDisconnect);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [currentUserId]);

  useEffect(() => {
    if (search.length < 2) { setSearchResults([]); return; }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch('/api/users/search?q=' + encodeURIComponent(search), { headers: { 'Authorization': 'Bearer ' + currentUserId } });
        if (res.ok) {
          const data = await res.json();
          setSearchResults(Array.isArray(data) ? data : []);
        }
      } catch (e) {}
    }, 300);
    return () => clearTimeout(timer);
  }, [search, currentUserId]);

  const handleTouchStart = (e: React.TouchEvent) => { touchStartX.current = e.touches[0].clientX; };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (diff < -70 && touchStartX.current < 40) setIsSidebarOpen(true);
    touchStartX.current = null;
  };

  const allDynamicChats = [...chats];
  const hasSavedInServer = allDynamicChats.some(c => String(c.id) === 'saved');
  const lastSavedMsg = savedMessages.length > 0 ? savedMessages[savedMessages.length - 1] : null;

  if (!hasSavedInServer && lastSavedMsg) {
    allDynamicChats.push({
      id: 'saved',
      participant: { id: currentUserId, displayName: t.saved, isSaved: true, avatarUrl: '' },
      lastMessage: lastSavedMsg.content,
      lastMessageAt: lastSavedMsg.createdAt,
      lastMessageSenderId: currentUserId,
      lastMessageRead: 1
    });
  } else if (hasSavedInServer && lastSavedMsg) {
    const serverSaved = allDynamicChats.find(c => String(c.id) === 'saved');
    if (serverSaved) {
      serverSaved.participant.displayName = t.saved;
      const serverTime = new Date(serverSaved.lastMessageAt || serverSaved.lastMessageTime || 0).getTime();
      const localTime = new Date(lastSavedMsg.createdAt || 0).getTime();
      if (localTime > serverTime) {
        serverSaved.lastMessage = lastSavedMsg.content;
        serverSaved.lastMessageAt = lastSavedMsg.createdAt;
        serverSaved.lastMessageSenderId = currentUserId;
        serverSaved.lastMessageRead = 1;
      }
    }
  }

  allDynamicChats.sort((a, b) => {
    const aPinned = pinnedChatIds.includes(String(a.id));
    const bPinned = pinnedChatIds.includes(String(b.id));
    if (aPinned && !bPinned) return -1;
    if (!aPinned && bPinned) return 1;
    const timeA = new Date(a.lastMessageAt || a.lastMessageTime || 0).getTime();
    const timeB = new Date(b.lastMessageAt || b.lastMessageTime || 0).getTime();
    return timeB - timeA;
  });

  const searchFilteredChats = allDynamicChats.filter((c: any) =>
    (c.participant?.displayName || '').toLowerCase().includes(search.toLowerCase())
  );

  const visibleChats = searchFilteredChats.filter((c: any) => {
    if (activeFilter === 'all') return true;
    const isChannel = Boolean(c.participant?.isChannel);
    const isGroup = Boolean(c.participant?.isGroup && !isChannel);
    if (activeFilter === 'channels') return isChannel;
    if (activeFilter === 'groups') return isGroup;
    return !isChannel && !isGroup;
  });

  const filterTabs: { id: ChatFilter; label: string }[] = [
    { id: 'all', label: t.filterAll },
    { id: 'private', label: t.filterPrivate },
    { id: 'groups', label: t.filterGroups },
    { id: 'channels', label: t.filterChannels }
  ];

  const handleCreateGroupOrChannel = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const name = modalType === 'group' ? groupName.trim() : channelName.trim();
    if (!name || isCreatingChat) return;

    setIsCreatingChat(true);
    try {
      const res = await fetch('/api/chats/create', {
        method: 'POST',
        headers: { 'Authorization': 'Bearer ' + currentUserId, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          description: channelDesc.trim(),
          isGroup: modalType === 'group',
          isChannel: modalType === 'channel',
          avatarUrl: modalAvatarUrl
        })
      });
      if (res.ok) {
        const data = await res.json();
        setGroupName('');
        setChannelName('');
        setChannelDesc('');
        setModalAvatarUrl('');
        setModalType(null);
        setIsSidebarOpen(false);
        await loadChats(true);
        if (data && data.id) {
          setLocation('/chat/' + data.id);
        }
      }
    } catch (e) {}
    setIsCreatingChat(false);
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingModalAvatar(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', 'mesogram-cloud');
    try {
      const res = await fetch('https://api.cloudinary.com/v1_1/wrwmuyjl/auto/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (data.secure_url) {
        setModalAvatarUrl(data.secure_url);
      }
    } catch (err) {}
    setIsUploadingModalAvatar(false);
  };

  const handleAddAccountSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUsername.trim() || !newPassword.trim()) return;
    if (!isLoginMode && !newName.trim()) return;

    setIsAddingAccount(true);
    try {
      const url = isLoginMode ? '/api/login' : '/api/register';
      const body = isLoginMode
        ? { username: newUsername, password: newPassword }
        : { username: newUsername, password: newPassword, displayName: newName };

      const res = await fetch(url, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
      });

      if (res.ok) {
        const user = await res.json();
        const prevAccounts = JSON.parse(localStorage.getItem('mesbook_accounts') || '[]');
        const updatedAccounts = [...prevAccounts.filter((a: any) => String(a.id) !== String(user.id)), user];

        localStorage.setItem('mesbook_accounts', JSON.stringify(updatedAccounts));
        localStorage.setItem('mesbook_user', JSON.stringify(user));

        setNewUsername('');
        setNewPassword('');
        setNewName('');
        setShowAddAccountModal(false);
        window.location.reload();
      } else {
        alert(t.errorLogin);
      }
    } catch (e) {
      alert(t.errorNet);
    }
    setIsAddingAccount(false);
  };

  const switchAccount = (acc: any) => {
    localStorage.setItem('mesbook_user', JSON.stringify(acc));
    window.location.reload();
  };

  const sortedAccounts = [...accounts].sort((a, b) => {
    if (String(a.id) === String(currentUser?.id)) return -1;
    if (String(b.id) === String(currentUser?.id)) return 1;
    return 0;
  });

  return (
    <div
      className="flex h-[100dvh] flex-col bg-[#f5f5f7] dark:bg-[#161618] transition-colors duration-300 relative overflow-hidden font-sans selection:bg-[#1d1d1f]/20 dark:selection:bg-[#f5f5f7]/20"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onClick={() => openSwipeChatId && setOpenSwipeChatId(null)}
    >
      <ChatsSidebar
        isSidebarOpen={isSidebarOpen}
        setIsSidebarOpen={setIsSidebarOpen}
        currentUser={currentUser}
        sortedAccounts={sortedAccounts}
        switchAccount={switchAccount}
        setShowAddAccountModal={setShowAddAccountModal}
        setModalType={setModalType}
        t={t}
      />

      {isSearchOpen ? (
        <div className="flex flex-col h-full bg-[#f5f5f7] dark:bg-[#161618] animate-in fade-in duration-150">
          <header className="px-4 pt-12 pb-3 bg-[#f5f5f7]/90 dark:bg-[#161618]/90 backdrop-blur-xl relative z-10 flex flex-col">
            <div className="flex items-center gap-3 h-10">
              <button
                onClick={() => { setIsSearchOpen(false); setSearch(''); }}
                className="text-[#1d1d1f] dark:text-[#f5f5f7] active:scale-95 transition-transform p-1 -ml-1"
              >
                <ArrowLeft size={24} />
              </button>
              <input
                autoFocus
                type="text"
                placeholder={t.search}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="flex-1 bg-white dark:bg-[#222224] border border-black/5 dark:border-white/5 rounded-full px-4 py-2 outline-none text-[15px] font-medium text-[#1d1d1f] dark:text-[#f5f5f7] placeholder-[#86868b]"
              />
              {search && (
                <button onClick={() => setSearch('')} className="p-1 text-[#86868b] active:scale-95">
                  <X size={18} />
                </button>
              )}
            </div>
          </header>

          <main className="flex-1 overflow-y-auto pt-2 pb-20 px-3">
            {search.length < 2 && searchResults.length === 0 && (
              <div className="text-center py-24 text-[#86868b] dark:text-[#98989d]">
                <Search size={40} className="mx-auto mb-3 opacity-30" />
                <p className="text-[15px]">{t.startTyping}</p>
              </div>
            )}

            {search.length >= 2 && (
              <div className="flex flex-col gap-4">
                {searchResults.length > 0 && (
                  <div className="bg-white dark:bg-[#222224] rounded-[28px] overflow-hidden flex flex-col border border-black/[0.05] dark:border-white/[0.05] shadow-[0_2px_20px_rgba(0,0,0,0.03)] dark:shadow-none">
                    <div className="px-4 py-2 border-b border-black/[0.06] dark:border-white/[0.06] bg-black/[0.02] dark:bg-white/[0.02]">
                      <span className="text-[11px] font-bold text-[#86868b] dark:text-[#98989d] uppercase tracking-wider">{t.globalSearch}</span>
                    </div>
                    {searchResults.map((user, idx, arr) => (
                      <GlobalUserCard key={user.id} user={user} isLast={idx === arr.length - 1} />
                    ))}
                  </div>
                )}
                {searchFilteredChats.length > 0 && (
                  <div className="bg-white dark:bg-[#222224] rounded-[28px] overflow-hidden flex flex-col border border-black/[0.05] dark:border-white/[0.05] shadow-[0_2px_20px_rgba(0,0,0,0.03)] dark:shadow-none">
                    <div className="px-4 py-2 border-b border-black/[0.06] dark:border-white/[0.06] bg-black/[0.02] dark:bg-white/[0.02]">
                      <span className="text-[11px] font-bold text-[#86868b] dark:text-[#98989d] uppercase tracking-wider">{t.yourChats}</span>
                    </div>
                    {searchFilteredChats.map((chat, idx, arr) => (
                      <ChatCard
                        key={'/chat/' + chat.id}
                        chat={chat}
                        isLast={idx === arr.length - 1}
                        currentUserId={currentUserId}
                        lang={lang}
                        t={t}
                        isPinned={pinnedChatIds.includes(String(chat.id))}
                        isMuted={isChatMuted(chat.id)}
                        enableSwipe={false}
                      />
                    ))}
                  </div>
                )}

                {searchResults.length === 0 && searchFilteredChats.length === 0 && (
                  <div className="text-center py-24 text-[#86868b] dark:text-[#98989d]">
                    <Search size={40} className="mx-auto mb-3 opacity-30" />
                    <p className="text-[15px]">{t.nothingFound}</p>
                  </div>
                )}
              </div>
            )}
          </main>
        </div>
      ) : (
        <>
          <header className="px-4 pt-12 pb-2.5 sticky top-0 z-10 bg-[#f5f5f7]/85 dark:bg-[#161618]/85 backdrop-blur-2xl flex flex-col gap-3">
            <div className="flex justify-between items-center relative">
              <button
                onClick={() => setIsSidebarOpen(true)}
                className="w-[38px] h-[38px] shrink-0 rounded-full bg-[#e5e5ea] dark:bg-[#222224] flex items-center justify-center overflow-hidden border border-black/5 dark:border-white/5 active:scale-95 transition-transform shadow-sm"
              >
                {currentUser?.avatarUrl && currentUser.avatarUrl.length > 5 ? (
                  <img
                    src={currentUser.avatarUrl}
                    alt="Avatar"
                    className="w-full h-full object-cover"
                    onError={(e) => { e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(currentUser.displayName || 'U')}&background=333336&color=f5f5f7&size=120`; }}
                  />
                ) : (
                  <span className="text-[#1d1d1f] dark:text-[#f5f5f7] font-semibold text-[15px]">
                    {currentUser?.displayName ? currentUser.displayName.charAt(0).toUpperCase() : "U"}
                  </span>
                )}
              </button>

              <MesoHeaderTitle
                status={connectionStatus}
                t={t}
                onRefresh={() => loadChats(true)}
              />

              <button
                onClick={() => setIsSearchOpen(true)}
                className="w-[38px] h-[38px] shrink-0 rounded-full bg-white/60 dark:bg-[#222224]/60 border border-black/5 dark:border-white/5 flex items-center justify-center text-[#1d1d1f] dark:text-[#f5f5f7] active:scale-90 transition-transform"
              >
                <Search size={19} strokeWidth={2.2} />
              </button>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {filterTabs.map(tab => {
                const isActive = activeFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveFilter(tab.id);
                      setOpenSwipeChatId(null);
                    }}
                    className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium whitespace-nowrap transition-all active:scale-95 ${
                      isActive
                        ? 'bg-[#1d1d1f] dark:bg-[#f5f5f7] text-[#f5f5f7] dark:text-[#1d1d1f] shadow-sm'
                        : 'bg-white/70 dark:bg-[#222224]/80 text-[#86868b] dark:text-[#98989d] border border-black/[0.05] dark:border-white/[0.06]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </header>

          <main className="flex-1 overflow-y-auto pt-1 pb-24 px-3">
            {visibleChats.length > 0 ? (
              <div className="w-full bg-white dark:bg-[#222224] rounded-[28px] shadow-[0_4px_24px_rgba(0,0,0,0.03)] dark:shadow-none overflow-hidden flex flex-col border border-black/[0.06] dark:border-white/[0.06]">
                {visibleChats.map((chat, idx, arr) => (
                  <ChatCard
                    key={'/chat/' + chat.id}
                    chat={chat}
                    isLast={idx === arr.length - 1}
                    currentUserId={currentUserId}
                    lang={lang}
                    t={t}
                    isPinned={pinnedChatIds.includes(String(chat.id))}
                    isMuted={isChatMuted(chat.id)}
                    isSwipeOpen={openSwipeChatId === String(chat.id)}
                    onSwipeOpen={setOpenSwipeChatId}
                    onTogglePin={togglePinChat}
                    onToggleMute={toggleMuteChat}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-28 text-[#86868b] dark:text-[#98989d]">
                <MessageSquare size={44} className="mx-auto mb-3 opacity-20" />
                <p className="text-[15px] font-medium tracking-tight">{t.noChats}</p>
              </div>
            )}
          </main>

          <nav className="fixed bottom-0 left-0 right-0 px-6 pt-6 pb-6 bg-gradient-to-t from-[#f5f5f7] via-[#f5f5f7]/80 to-transparent dark:from-[#161618] dark:via-[#161618]/80 dark:to-transparent pointer-events-none z-20">
            <div className="max-w-[310px] mx-auto flex items-center justify-center gap-4 pointer-events-auto">
              <Link href="/">
                <a className="flex-1 flex items-center justify-center gap-2 py-2.5 px-5 rounded-full bg-white/95 dark:bg-[#2c2c2e]/95 text-[#1d1d1f] dark:text-[#f5f5f7] shadow-[0_8px_24px_rgba(0,0,0,0.1)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.45),inset_0_1px_1px_rgba(255,255,255,0.12)] border border-black/[0.06] dark:border-white/[0.1] backdrop-blur-xl transition-all duration-300 ease-out active:scale-90 animate-in zoom-in-95">
                  <MessageSquare size={19} fill="currentColor" strokeWidth={1.8} />
                  <span className="text-[13px] font-semibold tracking-tight">{t.chats}</span>
                </a>
              </Link>
              {showWallTab && (
                <Link href="/wall">
                  <a className="flex-1 flex items-center justify-center gap-2 py-2.5 px-5 rounded-full bg-white/80 dark:bg-[#222224]/85 text-[#86868b] dark:text-[#98989d] hover:text-[#1d1d1f] dark:hover:text-[#f5f5f7] border border-black/[0.05] dark:border-white/[0.06] backdrop-blur-xl shadow-[0_4px_16px_rgba(0,0,0,0.06)] dark:shadow-[0_4px_16px_rgba(0,0,0,0.35),inset_0_1px_1px_rgba(255,255,255,0.05)] transition-all duration-300 ease-out active:scale-90">
                    <Users size={19} strokeWidth={1.8} />
                    <span className="text-[13px] font-medium tracking-tight">{t.wall}</span>
                  </a>
                </Link>
              )}
            </div>
          </nav>
        </>
      )}

      <ChatsModals
        t={t}
        modalType={modalType}
        setModalType={setModalType}
        groupName={groupName}
        setGroupName={setGroupName}
        channelName={channelName}
        setChannelName={setChannelName}
        channelDesc={channelDesc}
        setChannelDesc={setChannelDesc}
        modalAvatarUrl={modalAvatarUrl}
        isUploadingModalAvatar={isUploadingModalAvatar}
        isCreatingChat={isCreatingChat}
        fileInputRef={fileInputRef}
        handleAvatarUpload={handleAvatarUpload}
        handleCreateGroupOrChannel={handleCreateGroupOrChannel}
        showAddAccountModal={showAddAccountModal}
        setShowAddAccountModal={setShowAddAccountModal}
        isLoginMode={isLoginMode}
        setIsLoginMode={setIsLoginMode}
        newName={newName}
        setNewName={setNewName}
        newUsername={newUsername}
        setNewUsername={setNewUsername}
        newPassword={newPassword}
        setNewPassword={setNewPassword}
        isAddingAccount={isAddingAccount}
        handleAddAccountSubmit={handleAddAccountSubmit}
      />
    </div>
  );
}
