import type React from 'react';
import { useState, useRef } from 'react';
import { Link } from 'wouter';
import { Bookmark, Check, Users, Volume2, Pin, BellOff, Bell } from 'lucide-react';
import { parseLastMessagePreview, formatChatListTime } from './chatsUtils';

const ACTION_WIDTH = 148;

interface ChatCardProps {
  chat: any;
  isLast: boolean;
  currentUserId: any;
  lang: 'ru' | 'en';
  t: any;
  isPinned?: boolean;
  isMuted?: boolean;
  isSwipeOpen?: boolean;
  onSwipeOpen?: (id: string | null) => void;
  onTogglePin?: (id: string) => void;
  onToggleMute?: (id: string) => void;
  enableSwipe?: boolean;
}

export const ChatCard = ({
  chat,
  isLast,
  currentUserId,
  lang,
  t,
  isPinned = false,
  isMuted = false,
  isSwipeOpen = false,
  onSwipeOpen,
  onTogglePin,
  onToggleMute,
  enableSwipe = true
}: ChatCardProps) => {
  const participant = chat.participant || {};
  const isSaved = participant.isSaved || String(chat.id) === 'saved';
  const isChannel = Boolean(participant.isChannel);
  const isGroup = Boolean(participant.isGroup && !isChannel);
  const isOnline = participant.lastSeen ? (Date.now() - participant.lastSeen < 15000) : false;
  const timeRaw = chat.lastMessageAt || chat.lastMessageTime;

  const isLastMessageMine = String(chat.lastMessageSenderId) === String(currentUserId);
  const isLastMessageRead = chat.lastMessageRead === 1 || chat.lastMessageRead === true || chat.lastMessageRead === '1';

  const typingNames = chat.typing || [];
  const isTyping = typingNames.length > 0;

  const parsedPreview = parseLastMessagePreview(chat.lastMessage, t);
  let typingText = '';

  if (isTyping) {
    if (typingNames.length === 1) {
      typingText = participant.isGroup || participant.isChannel ? `${typingNames[0]} ${t.isTyping}` : t.isTyping;
    } else {
      typingText = `${typingNames.length} ${t.areTyping}`;
    }
  }

  const [dragOffset, setDragOffset] = useState<number | null>(null);
  const swipeRef = useRef<{ x: number; y: number; base: number; locked: 'h' | 'v' | null; moved: boolean } | null>(null);

  const currentOffset = dragOffset !== null ? dragOffset : (isSwipeOpen ? -ACTION_WIDTH : 0);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (!enableSwipe || e.touches.length !== 1) return;
    const x = e.touches[0].clientX;
    if (x < 36 && !isSwipeOpen) return;
    swipeRef.current = {
      x,
      y: e.touches[0].clientY,
      base: isSwipeOpen ? -ACTION_WIDTH : 0,
      locked: null,
      moved: false
    };
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const st = swipeRef.current;
    if (!st || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - st.x;
    const dy = e.touches[0].clientY - st.y;

    if (!st.locked) {
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
        st.locked = 'h';
      } else if (Math.abs(dy) > 8) {
        st.locked = 'v';
      }
    }

    if (st.locked === 'h') {
      st.moved = true;
      const next = Math.min(0, Math.max(-ACTION_WIDTH - 12, st.base + dx));
      setDragOffset(next);
    }
  };

  const handleTouchEnd = () => {
    const st = swipeRef.current;
    if (st && st.locked === 'h' && dragOffset !== null) {
      if (dragOffset < -ACTION_WIDTH / 2.2) {
        onSwipeOpen?.(String(chat.id));
      } else {
        onSwipeOpen?.(null);
      }
    }
    swipeRef.current = null;
    setDragOffset(null);
  };

  return (
    <div
      className={`relative overflow-hidden bg-[#f5f5f7] dark:bg-[#161618] ${isLast ? '' : 'border-b border-black/[0.07] dark:border-white/[0.07]'}`}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {enableSwipe && (
        <div className="absolute inset-y-0 right-0 flex items-stretch" style={{ width: ACTION_WIDTH }}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onTogglePin?.(String(chat.id));
              onSwipeOpen?.(null);
            }}
            className="flex-1 flex flex-col items-center justify-center gap-1 bg-[#e5e5ea] dark:bg-[#2c2c2e] text-[#1d1d1f] dark:text-[#f5f5f7] active:opacity-80 transition-opacity"
          >
            <Pin size={18} className={isPinned ? 'fill-current' : ''} />
            <span className="text-[11px] font-semibold tracking-tight">
              {isPinned ? t.unpin : t.pin}
            </span>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleMute?.(String(chat.id));
              onSwipeOpen?.(null);
            }}
            className="flex-1 flex flex-col items-center justify-center gap-1 bg-[#1d1d1f] dark:bg-[#f5f5f7] text-[#f5f5f7] dark:text-[#1d1d1f] active:opacity-80 transition-opacity"
          >
            {isMuted ? <Bell size={18} /> : <BellOff size={18} />}
            <span className="text-[11px] font-semibold tracking-tight">
              {isMuted ? t.unmute : t.mute}
            </span>
          </button>
        </div>
      )}

      <div
        style={{
          transform: `translate3d(${currentOffset}px, 0, 0)`,
          transition: dragOffset !== null ? 'none' : 'transform 0.24s cubic-bezier(0.2, 0.9, 0.2, 1)'
        }}
        className="relative z-10 bg-white dark:bg-[#222224]"
      >
        <Link href={'/chat/' + chat.id}>
          <a
            onClick={(e) => {
              if (isSwipeOpen) {
                e.preventDefault();
                onSwipeOpen?.(null);
              }
            }}
            className="flex items-center px-4 active:bg-black/[0.05] dark:active:bg-white/[0.05] hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors bg-white dark:bg-[#222224] relative"
          >
            <div className="py-3 flex items-center shrink-0">
              <div className="relative w-[54px] h-[54px]">
                <div className={`w-full h-full rounded-full flex items-center justify-center overflow-hidden border border-black/5 dark:border-white/5 ${isSaved ? 'bg-[#1d1d1f] dark:bg-[#f5f5f7] text-[#f5f5f7] dark:text-[#1d1d1f]' : 'bg-[#e5e5ea] dark:bg-[#333336] text-[#1d1d1f] dark:text-[#f5f5f7]'}`}>
                  {isSaved ? (
                    <Bookmark size={24} fill="currentColor" />
                  ) : participant.avatarUrl && participant.avatarUrl.length > 5 ? (
                    <img
                      src={participant.avatarUrl}
                      alt="Avatar"
                      className="w-full h-full object-cover"
                      onError={(e) => { e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(participant.displayName || 'U')}&background=333336&color=f5f5f7&size=120`; }}
                    />
                  ) : (
                    <span className="text-[20px] font-semibold">{(participant.displayName || 'U').charAt(0).toUpperCase()}</span>
                  )}
                </div>
                {isOnline && !participant.isGroup && !participant.isChannel && !isSaved && (
                  <div className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 bg-[#1d1d1f] dark:bg-[#f5f5f7] border-2 border-white dark:border-[#222224] rounded-full z-10"></div>
                )}
              </div>
            </div>

            <div className="ml-3.5 py-3 flex-1 overflow-hidden flex flex-col justify-center min-h-[74px]">
              <div className="flex justify-between items-baseline mb-1">
                <div className="flex items-center gap-1.5 min-w-0 pr-2">
                  {isChannel && <Volume2 size={14} strokeWidth={2.2} className="text-[#86868b] dark:text-[#98989d] shrink-0" />}
                  {isGroup && <Users size={14} strokeWidth={2.2} className="text-[#86868b] dark:text-[#98989d] shrink-0" />}
                  <h3 className="font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] text-[16px] truncate tracking-tight leading-snug">
                    {isSaved ? t.saved : (participant.displayName || t.companion)}
                  </h3>
                  {isMuted && <BellOff size={13} className="text-[#86868b] dark:text-[#98989d] shrink-0 opacity-75" />}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {chat.lastMessage && !isTyping && (isSaved || (isLastMessageMine && !participant.isChannel)) && (
                    <div className="flex -space-x-1.5 items-center text-[#1d1d1f] dark:text-[#f5f5f7] opacity-80 mr-0.5">
                      <Check size={14} strokeWidth={2.2} />
                      {(isSaved || isLastMessageRead) && <Check size={14} strokeWidth={2.2} />}
                    </div>
                  )}
                  {timeRaw && (
                    <span className="text-[12px] font-medium text-[#86868b] dark:text-[#8e8e93]">
                      {formatChatListTime(timeRaw, lang)}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                {isTyping ? (
                  <p className="text-[15px] truncate text-[#1d1d1f] dark:text-[#f5f5f7] font-medium leading-snug">
                    {typingText}
                  </p>
                ) : (
                  <div className="flex items-center overflow-hidden pr-2 text-[#86868b] dark:text-[#a1a1aa]">
                    <p className="text-[15px] truncate leading-snug">
                      {parsedPreview.text}
                    </p>
                  </div>
                )}

                <div className="flex items-center gap-1.5 shrink-0">
                  {isPinned && (
                    <Pin size={13} className="text-[#86868b] dark:text-[#98989d] opacity-75 rotate-45" />
                  )}
                  {!isTyping && !isSaved && (!isLastMessageMine || participant.isChannel) && chat.unreadCount > 0 && (
                    <div className={`text-[12px] font-bold px-1.5 h-[20px] rounded-full min-w-[20px] flex items-center justify-center ${isMuted ? 'bg-[#e5e5ea] dark:bg-[#333336] text-[#86868b] dark:text-[#98989d]' : 'bg-[#1d1d1f] dark:bg-[#f5f5f7] text-[#f5f5f7] dark:text-[#1d1d1f]'}`}>
                      {chat.unreadCount}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </a>
        </Link>
      </div>
    </div>
  );
};

interface GlobalUserCardProps {
  user: any;
  isLast: boolean;
}

export const GlobalUserCard = ({ user, isLast }: GlobalUserCardProps) => {
  const isOnline = user.lastSeen ? (Date.now() - user.lastSeen < 15000) : false;

  return (
    <Link href={'/chat/' + user.id}>
      <a
        onClick={() => sessionStorage.setItem('chat_name_' + user.id, user.displayName)}
        className={`flex items-center px-4 active:bg-black/[0.05] dark:active:bg-white/[0.05] hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors bg-white dark:bg-[#222224] ${isLast ? '' : 'border-b border-black/[0.07] dark:border-white/[0.07]'}`}
      >
        <div className="py-3 flex items-center shrink-0">
          <div className="relative w-[50px] h-[50px]">
            <div className="w-full h-full rounded-full bg-[#e5e5ea] dark:bg-[#333336] flex items-center justify-center overflow-hidden border border-black/5 dark:border-white/5">
              {user.avatarUrl && user.avatarUrl.length > 5 ? (
                <img
                  src={user.avatarUrl}
                  alt="Avatar"
                  className="w-full h-full object-cover"
                  onError={(e) => { e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(user.displayName || 'U')}&background=333336&color=f5f5f7&size=120`; }}
                />
              ) : (
                <span className="text-[#1d1d1f] dark:text-[#f5f5f7] font-semibold text-[18px]">{(user.displayName || 'U').charAt(0).toUpperCase()}</span>
              )}
            </div>
            {isOnline && (
              <div className="absolute bottom-0.5 right-0.5 w-3 h-3 bg-[#1d1d1f] dark:bg-[#f5f5f7] border-2 border-white dark:border-[#222224] rounded-full z-10"></div>
            )}
          </div>
        </div>

        <div className="ml-3.5 py-3.5 flex-1 flex flex-col justify-center">
          <span className="font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] text-[16px] tracking-tight">{user.displayName}</span>
          {user.username && <span className="text-[13px] text-[#86868b] dark:text-[#8e8e93]">{user.username}</span>}
        </div>
      </a>
    </Link>
  );
};
