import type React from 'react';
import { X } from 'lucide-react';

interface PinnedBarProps {
  t: any;
  pinnedMessages: any[];
  currentPinnedMsg: any;
  safePinIdx: number;
  isAdmin: boolean;
  isGroupOrChannel: boolean;
  handleScrollToMsg: (msgId: number) => void;
  setActivePinnedIndex: React.Dispatch<React.SetStateAction<number>>;
  getPinnedPreviewText: (pinMsg: any) => string;
  togglePin: (msg: any) => void;
}

export const PinnedBar = ({
  t,
  pinnedMessages,
  currentPinnedMsg,
  safePinIdx,
  isAdmin,
  isGroupOrChannel,
  handleScrollToMsg,
  setActivePinnedIndex,
  getPinnedPreviewText,
  togglePin
}: PinnedBarProps) => {
  if (pinnedMessages.length === 0 || !currentPinnedMsg) return null;

  return (
    <div className="px-2 pt-1.5 pb-0.5 relative z-10">
      <div
        className="w-full px-3 py-1.5 rounded-[12px] bg-white/90 dark:bg-[#222224]/90 backdrop-blur-xl shadow-[0_4px_15px_rgba(0,0,0,0.06)] dark:shadow-[0_4px_15px_rgba(0,0,0,0.3)] border border-black/5 dark:border-white/5 flex items-center gap-2.5 cursor-pointer active:scale-[0.99] transition-all"
        onClick={() => {
          handleScrollToMsg(currentPinnedMsg.id);
          if (pinnedMessages.length > 1) setActivePinnedIndex((prev) => (prev + 1) % pinnedMessages.length);
        }}
      >
        <div className="flex flex-col gap-[2px] h-[26px] w-[2.5px] shrink-0 justify-center">
          {pinnedMessages.length === 1 ? (
            <div className="w-full h-full bg-[#1d1d1f] dark:bg-[#f5f5f7] rounded-full" />
          ) : (
            pinnedMessages.map((p, idx) => (
              <div key={p.id || idx} className={`w-full flex-1 rounded-full transition-opacity ${idx === safePinIdx ? 'bg-[#1d1d1f] dark:bg-[#f5f5f7] opacity-100' : 'bg-[#1d1d1f] dark:bg-[#f5f5f7] opacity-30'}`} />
            ))
          )}
        </div>
        <div className="flex flex-col flex-1 min-w-0">
          <span className="text-[11px] font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] leading-tight truncate">
            {t.pinnedMsg}
          </span>
          <span className="text-[11px] text-[#86868b] dark:text-[#98989d] truncate leading-tight mt-0.5">
            {getPinnedPreviewText(currentPinnedMsg)}
          </span>
        </div>
        {(isAdmin || !isGroupOrChannel) && (
          <button onClick={(e) => { e.stopPropagation(); togglePin(currentPinnedMsg); }} className="p-1 text-[#86868b] hover:text-[#1d1d1f] dark:hover:text-[#f5f5f7] active:scale-90 transition-all shrink-0">
            <X size={15} strokeWidth={2.2} />
          </button>
        )}
      </div>
    </div>
  );
};
