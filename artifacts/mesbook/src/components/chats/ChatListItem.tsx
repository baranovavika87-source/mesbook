import { Link } from 'wouter';
import { Bookmark, Check } from 'lucide-react';
import { parseLastMessagePreview, formatChatListTime } from './chatsUtils';

interface ChatCardProps {
  chat: any;
  isLast: boolean;
  currentUserId: any;
  lang: 'ru' | 'en';
  t: any;
}

export const ChatCard = ({ chat, isLast, currentUserId, lang, t }: ChatCardProps) => {
  const participant = chat.participant || {};
  const isSaved = participant.isSaved || String(chat.id) === 'saved';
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

  return (
    <Link href={'/chat/' + chat.id}>
      <a className={`flex items-center px-4 active:bg-black/[0.05] dark:active:bg-white/[0.05] hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors bg-white dark:bg-[#222224] relative ${isLast ? '' : 'border-b border-black/[0.07] dark:border-white/[0.07]'}`}>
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
            <h3 className="font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] text-[16px] truncate pr-2 tracking-tight leading-snug">
              {isSaved ? t.saved : (participant.displayName || t.companion)}
            </h3>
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

            {!isTyping && !isSaved && (!isLastMessageMine || participant.isChannel) && chat.unreadCount > 0 && (
              <div className="bg-[#1d1d1f] dark:bg-[#f5f5f7] text-[#f5f5f7] dark:text-[#1d1d1f] text-[12px] font-bold px-1.5 h-[20px] rounded-full min-w-[20px] flex items-center justify-center shrink-0">
                {chat.unreadCount}
              </div>
            )}
          </div>
        </div>
      </a>
    </Link>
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
