import { memo, useMemo } from 'react';
import { Search, MessageSquare, Users } from 'lucide-react';
import { translations } from '../chats/chatsTranslations';
import { getUserId } from '../chats/chatsUtils';
import { ChatCard } from '../chats/ChatListItem';
import { MesoHeaderTitle } from '../chats/MesoHeaderTitle';

const ChatsUnderlayComponent = () => {
  const data = useMemo(() => {
    const currentUserId = getUserId();
    const lang = ((localStorage.getItem('mesbook_lang') as 'ru' | 'en') || 'ru');
    const t = translations[lang] || translations.ru;
    const showWallTab = localStorage.getItem('mesbook_show_wall_tab') === 'true';

    let currentUser: any = null;
    try {
      const savedUser = localStorage.getItem('mesbook_user');
      currentUser = savedUser ? JSON.parse(savedUser) : null;
    } catch (e) {}

    let chats: any[] = [];
    try {
      const savedChats = localStorage.getItem('mesbook_chats_' + currentUserId);
      chats = savedChats ? JSON.parse(savedChats) : [];
    } catch (e) {}

    let savedMessages: any[] = [];
    try {
      const savedMsgs = localStorage.getItem('mesbook_saved_messages_' + currentUserId);
      savedMessages = savedMsgs ? JSON.parse(savedMsgs) : [];
    } catch (e) {}

    let pinnedChatIds: string[] = [];
    try {
      const savedPins = JSON.parse(localStorage.getItem(`mesbook_pinned_chats_${currentUserId}`) || '[]');
      pinnedChatIds = Array.isArray(savedPins) ? savedPins.map(String) : [];
    } catch (e) {}

    const allChats = [...chats];
    const hasSavedInServer = allChats.some(c => String(c.id) === 'saved');
    const lastSavedMsg = savedMessages.length > 0 ? savedMessages[savedMessages.length - 1] : null;

    if (!hasSavedInServer && lastSavedMsg) {
      allChats.push({
        id: 'saved',
        participant: { id: currentUserId, displayName: t.saved, isSaved: true, avatarUrl: '' },
        lastMessage: lastSavedMsg.content,
        lastMessageAt: lastSavedMsg.createdAt,
        lastMessageSenderId: currentUserId,
        lastMessageRead: 1
      });
    } else if (hasSavedInServer && lastSavedMsg) {
      const serverSaved = allChats.find(c => String(c.id) === 'saved');
      if (serverSaved) {
        serverSaved.participant = { ...serverSaved.participant, displayName: t.saved };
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

    allChats.sort((a, b) => {
      const aPinned = pinnedChatIds.includes(String(a.id));
      const bPinned = pinnedChatIds.includes(String(b.id));
      if (aPinned && !bPinned) return -1;
      if (!aPinned && bPinned) return 1;
      const timeA = new Date(a.lastMessageAt || a.lastMessageTime || 0).getTime();
      const timeB = new Date(b.lastMessageAt || b.lastMessageTime || 0).getTime();
      return timeB - timeA;
    });

    const filterTabs = [t.filterAll, t.filterPrivate, t.filterGroups, t.filterChannels];

    return {
      currentUserId,
      lang,
      t,
      showWallTab,
      currentUser,
      visibleChats: allChats.slice(0, 14),
      pinnedChatIds,
      filterTabs
    };
  }, []);

  const { currentUserId, lang, t, showWallTab, currentUser, visibleChats, pinnedChatIds, filterTabs } = data;

  return (
    <div
      aria-hidden="true"
      className="flex h-[100dvh] w-full flex-col bg-[#f5f5f7] dark:bg-[#161618] relative overflow-hidden font-sans pointer-events-none select-none"
    >
      <header className="px-4 pt-12 pb-2.5 z-10 bg-[#f5f5f7]/85 dark:bg-[#161618]/85 flex flex-col gap-3">
        <div className="flex justify-between items-center relative">
          <div className="w-[38px] h-[38px] shrink-0 rounded-full bg-[#e5e5ea] dark:bg-[#222224] flex items-center justify-center overflow-hidden border border-black/5 dark:border-white/5 shadow-sm">
            {currentUser?.avatarUrl && currentUser.avatarUrl.length > 5 ? (
              <img src={currentUser.avatarUrl} alt="" className="w-full h-full object-cover" />
            ) : (
              <span className="text-[#1d1d1f] dark:text-[#f5f5f7] font-semibold text-[15px]">
                {currentUser?.displayName ? currentUser.displayName.charAt(0).toUpperCase() : 'U'}
              </span>
            )}
          </div>

          <MesoHeaderTitle status="ready" t={t} />

          <div className="w-[38px] h-[38px] shrink-0 rounded-full bg-white/60 dark:bg-[#222224]/60 border border-black/5 dark:border-white/5 flex items-center justify-center text-[#1d1d1f] dark:text-[#f5f5f7]">
            <Search size={19} strokeWidth={2.2} />
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-hidden pb-0.5">
          {filterTabs.map((label, idx) => (
            <div
              key={label}
              className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium whitespace-nowrap ${
                idx === 0
                  ? 'bg-[#1d1d1f] dark:bg-[#f5f5f7] text-[#f5f5f7] dark:text-[#1d1d1f] shadow-sm'
                  : 'bg-white/70 dark:bg-[#222224]/80 text-[#86868b] dark:text-[#98989d] border border-black/[0.05] dark:border-white/[0.06]'
              }`}
            >
              {label}
            </div>
          ))}
        </div>
      </header>

      <main className="flex-1 overflow-hidden pt-1 pb-24 px-3">
        {visibleChats.length > 0 ? (
          <div className="w-full bg-white dark:bg-[#222224] rounded-[28px] shadow-[0_4px_24px_rgba(0,0,0,0.03)] dark:shadow-none overflow-hidden flex flex-col border border-black/[0.06] dark:border-white/[0.06]">
            {visibleChats.map((chat, idx, arr) => (
              <ChatCard
                key={chat.id}
                chat={chat}
                isLast={idx === arr.length - 1}
                currentUserId={currentUserId}
                lang={lang}
                t={t}
                isPinned={pinnedChatIds.includes(String(chat.id))}
                isMuted={localStorage.getItem(`mesbook_muted_${currentUserId}_${chat.id}`) === '1'}
                enableSwipe={false}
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

      <nav className="absolute bottom-0 left-0 right-0 px-6 pt-6 pb-6 bg-gradient-to-t from-[#f5f5f7] via-[#f5f5f7]/80 to-transparent dark:from-[#161618] dark:via-[#161618]/80 dark:to-transparent z-20">
        <div className="max-w-[310px] mx-auto flex items-center justify-center gap-4">
          <div className="flex-1 flex items-center justify-center gap-2 py-2.5 px-5 rounded-full bg-white/95 dark:bg-[#2c2c2e]/95 text-[#1d1d1f] dark:text-[#f5f5f7] shadow-[0_8px_24px_rgba(0,0,0,0.1)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.45)] border border-black/[0.06] dark:border-white/[0.1]">
            <MessageSquare size={19} fill="currentColor" strokeWidth={1.8} />
            <span className="text-[13px] font-semibold tracking-tight">{t.chats}</span>
          </div>
          {showWallTab && (
            <div className="flex-1 flex items-center justify-center gap-2 py-2.5 px-5 rounded-full bg-white/80 dark:bg-[#222224]/85 text-[#86868b] dark:text-[#98989d] border border-black/[0.05] dark:border-white/[0.06] shadow-[0_4px_16px_rgba(0,0,0,0.06)] dark:shadow-[0_4px_16px_rgba(0,0,0,0.35)]">
              <Users size={19} strokeWidth={1.8} />
              <span className="text-[13px] font-medium tracking-tight">{t.wall}</span>
            </div>
          )}
        </div>
      </nav>
    </div>
  );
};

export const ChatsUnderlay = memo(ChatsUnderlayComponent);
