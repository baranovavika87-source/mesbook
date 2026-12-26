import { Link } from 'wouter';
import {
  ArrowLeft,
  ChevronUp,
  ChevronDown,
  Bookmark,
  BellOff,
  MoreVertical,
  Search,
  Calendar,
  Image as ImageIcon,
  Trash2
} from 'lucide-react';
import { parseContent } from './chatUtils';

interface ChatHeaderProps {
  t: any;
  messages: any[];
  isChatSearchOpen: boolean;
  setIsChatSearchOpen: (v: boolean) => void;
  chatSearchQuery: string;
  setChatSearchQuery: (v: string) => void;
  chatSearchIdx: number;
  setChatSearchIdx: (v: number) => void;
  searchMatches: number[];
  jumpToSearchMatch: (dir: 1 | -1) => void;
  handleScrollToMsg: (msgId: number) => void;
  isSavedChat: boolean;
  isGroupOrChannel: boolean;
  isOnline: boolean;
  isMuted: boolean;
  chatInfo: any;
  displayName: string;
  subtitleText: string;
  subtitleColor: string;
  setShowProfile: (v: boolean) => void;
  isChatMenuOpen: boolean;
  setIsChatMenuOpen: (v: boolean) => void;
  setIsDateModalOpen: (v: boolean) => void;
  setIsWallpaperModalOpen: (v: boolean) => void;
  setIsDeleteModalOpen: (v: boolean) => void;
}

export const ChatHeader = ({
  t,
  messages,
  isChatSearchOpen,
  setIsChatSearchOpen,
  chatSearchQuery,
  setChatSearchQuery,
  chatSearchIdx,
  setChatSearchIdx,
  searchMatches,
  jumpToSearchMatch,
  handleScrollToMsg,
  isSavedChat,
  isGroupOrChannel,
  isOnline,
  isMuted,
  chatInfo,
  displayName,
  subtitleText,
  subtitleColor,
  setShowProfile,
  isChatMenuOpen,
  setIsChatMenuOpen,
  setIsDateModalOpen,
  setIsWallpaperModalOpen,
  setIsDeleteModalOpen
}: ChatHeaderProps) => (
  <header className="px-3 pt-10 pb-2 border-b border-black/5 dark:border-white/5 flex flex-col bg-[#f5f5f7]/90 dark:bg-[#161618]/90 backdrop-blur-xl relative z-40 shadow-sm">
    {isChatSearchOpen ? (
      <div className="flex items-center gap-2 py-1">
        <button onClick={() => { setIsChatSearchOpen(false); setChatSearchQuery(''); }} className="p-2 text-[#1d1d1f] dark:text-[#f5f5f7]"><ArrowLeft size={22} /></button>
        <input
          autoFocus
          type="text"
          value={chatSearchQuery}
          onChange={e => {
            setChatSearchQuery(e.target.value);
            setChatSearchIdx(0);
            const first = messages.find(m => parseContent(m.content).text.toLowerCase().includes(e.target.value.toLowerCase()));
            if (first && e.target.value.trim()) handleScrollToMsg(first.id);
          }}
          placeholder={t.searchMsgs + '...'}
          className="flex-1 bg-white dark:bg-[#222224] rounded-full px-4 py-1.5 text-[15px] text-[#1d1d1f] dark:text-[#f5f5f7] outline-none border border-black/5 dark:border-white/5"
        />
        {searchMatches.length > 0 && (
          <span className="text-[12px] font-semibold text-[#86868b] px-1">{chatSearchIdx + 1}/{searchMatches.length}</span>
        )}
        <button onClick={() => jumpToSearchMatch(-1)} className="p-1.5 text-[#1d1d1f] dark:text-[#f5f5f7]"><ChevronUp size={20} /></button>
        <button onClick={() => jumpToSearchMatch(1)} className="p-1.5 text-[#1d1d1f] dark:text-[#f5f5f7]"><ChevronDown size={20} /></button>
      </div>
    ) : (
      <div className="flex items-center gap-2">
        <Link href="/"><a className="p-2 text-[#1d1d1f] dark:text-[#f5f5f7] transition-transform active:scale-95"><ArrowLeft size={26} strokeWidth={2} /></a></Link>
        <div className="flex items-center gap-3.5 cursor-pointer flex-1 min-w-0" onClick={() => !isSavedChat && setShowProfile(true)}>
          <div className="relative w-[44px] h-[44px] shrink-0">
            <div className={`w-full h-full rounded-full flex items-center justify-center font-medium text-[19px] overflow-hidden border border-black/5 dark:border-white/5 ${isSavedChat ? 'bg-[#1d1d1f] dark:bg-[#f5f5f7] text-[#f5f5f7] dark:text-[#1d1d1f]' : 'bg-[#e5e5ea] dark:bg-[#333336] text-[#1d1d1f] dark:text-[#f5f5f7]'}`}>
              {isSavedChat ? <Bookmark size={20} fill="currentColor" /> : chatInfo?.participant?.avatarUrl && chatInfo?.participant?.avatarUrl.length > 5 ? <img src={chatInfo?.participant?.avatarUrl} loading="lazy" decoding="async" className="w-full h-full object-cover" /> : displayName.charAt(0).toUpperCase()}
            </div>
            {!isSavedChat && !isGroupOrChannel && isOnline && <div className="absolute bottom-0 right-0 w-3 h-3 bg-[#1d1d1f] dark:bg-[#f5f5f7] border-2 border-[#f5f5f7] dark:border-[#161618] rounded-full z-10"></div>}
          </div>
          <div className="flex flex-col flex-1 min-w-0 pr-2">
            <div className="flex items-center gap-1.5">
              <h2 className="font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] text-[16px] leading-tight truncate tracking-tight">{displayName}</h2>
              {isMuted && <BellOff size={13} className="text-[#86868b] shrink-0" />}
            </div>
            {subtitleText && <p className={`text-[12px] font-medium mt-0.5 truncate ${subtitleColor}`}>{subtitleText}</p>}
          </div>
        </div>

        <div className="relative">
          <button onClick={(e) => { e.stopPropagation(); setIsChatMenuOpen(!isChatMenuOpen); }} className="p-2 text-[#1d1d1f] dark:text-[#f5f5f7] active:scale-95">
            <MoreVertical size={24} />
          </button>
          {isChatMenuOpen && (
            <div className="absolute right-0 top-10 w-60 bg-white dark:bg-[#222224] rounded-[16px] shadow-xl border border-black/5 dark:border-white/5 py-1 z-50 animate-in zoom-in-95" onClick={e => e.stopPropagation()}>
              <div className="flex items-center hover:bg-black/5 dark:hover:bg-white/5">
                <button
                  onClick={() => { setIsChatMenuOpen(false); setIsChatSearchOpen(true); }}
                  className="flex-1 text-left pl-4 pr-2 py-2.5 text-[15px] font-medium text-[#1d1d1f] dark:text-[#f5f5f7] flex items-center gap-3 min-w-0"
                >
                  <Search size={18} className="shrink-0" />
                  <span className="truncate">{t.searchMsgs}</span>
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); setIsChatMenuOpen(false); setIsDateModalOpen(true); }}
                  className="px-3.5 py-2.5 text-[#86868b] hover:text-[#1d1d1f] dark:hover:text-[#f5f5f7] border-l border-black/5 dark:border-white/5 active:scale-90 transition-transform shrink-0"
                  title={t.searchDate}
                  aria-label={t.searchDate}
                >
                  <Calendar size={18} />
                </button>
              </div>
              <button onClick={() => { setIsChatMenuOpen(false); setIsWallpaperModalOpen(true); }} className="w-full text-left px-4 py-2.5 text-[15px] font-medium text-[#1d1d1f] dark:text-[#f5f5f7] hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-3">
                <ImageIcon size={18} /> {t.changeWallpaper}
              </button>
              <button onClick={() => { setIsChatMenuOpen(false); setIsDeleteModalOpen(true); }} className="w-full text-left px-4 py-2.5 text-[15px] font-medium text-[#ff3b30] hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-3">
                <Trash2 size={18} /> {isGroupOrChannel ? t.leaveChat : t.deleteChat}
              </button>
            </div>
          )}
        </div>
      </div>
    )}
  </header>
);
