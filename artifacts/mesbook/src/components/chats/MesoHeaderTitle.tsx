import { Loader2 } from 'lucide-react';

export type ConnectionStatus = 'connecting' | 'updating' | 'ready';

interface MesoHeaderTitleProps {
  status: ConnectionStatus;
  t: any;
  onRefresh?: () => void;
}

export const MesoHeaderTitle = ({ status, t, onRefresh }: MesoHeaderTitleProps) => {
  return (
    <button
      type="button"
      onClick={() => status === 'ready' && onRefresh?.()}
      className="absolute left-1/2 -translate-x-1/2 flex items-center justify-center h-[34px] px-3 rounded-full active:scale-95 transition-transform select-none"
      aria-label="MESO"
    >
      {status === 'ready' ? (
        <div
          key="ready"
          className="flex items-center gap-1.5 animate-in fade-in zoom-in-95 duration-300"
        >
          <span className="w-[6px] h-[6px] rounded-full bg-[#1d1d1f] dark:bg-[#f5f5f7] opacity-90" />
          <span className="text-[19px] font-bold uppercase tracking-[0.28em] pl-[0.06em] bg-gradient-to-b from-[#1d1d1f] to-[#1d1d1f]/65 dark:from-[#ffffff] dark:to-[#ffffff]/65 bg-clip-text text-transparent">
            MESO
          </span>
        </div>
      ) : (
        <div
          key={status}
          className="flex items-center gap-2 px-3 py-1 rounded-full bg-black/[0.04] dark:bg-white/[0.07] border border-black/[0.04] dark:border-white/[0.06] animate-in fade-in slide-in-from-top-1 duration-200"
        >
          <Loader2
            size={14}
            strokeWidth={2.4}
            className="animate-spin text-[#1d1d1f] dark:text-[#f5f5f7] opacity-80"
          />
          <span className="text-[14px] font-semibold tracking-tight text-[#1d1d1f] dark:text-[#f5f5f7]">
            {status === 'connecting' ? (t.connecting || 'Соединение...') : (t.updating || 'Обновление...')}
          </span>
        </div>
      )}
    </button>
  );
};
