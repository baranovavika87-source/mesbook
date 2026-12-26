import { ArrowLeft } from 'lucide-react';

interface AdditionalSettingsViewProps {
  t: any;
  onBack: () => void;
  showWallTab: boolean;
  setShowWallTab: (v: boolean) => void;
}

export const AdditionalSettingsView = ({
  t,
  onBack,
  showWallTab,
  setShowWallTab
}: AdditionalSettingsViewProps) => (
  <div className="flex flex-col h-[100dvh] bg-[#f5f5f7] dark:bg-[#161618] transition-colors duration-300 font-sans animate-in slide-in-from-right-8 duration-300 ease-out overflow-y-auto">
    <header className="flex items-center gap-6 px-4 pt-12 pb-4 sticky top-0 bg-[#f5f5f7]/80 dark:bg-[#161618]/80 backdrop-blur-xl z-10 border-b border-black/5 dark:border-white/5">
      <button
        onClick={onBack}
        className="text-[#1d1d1f] dark:text-[#f5f5f7] transition-transform active:scale-95"
      >
        <ArrowLeft size={26} strokeWidth={2} />
      </button>

      <h1 className="text-[20px] font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] tracking-tight">
        {t.additionalSettings}
      </h1>
    </header>

    <div className="px-4 flex flex-col gap-4 max-w-2xl mx-auto w-full pt-6 pb-10">
      <div className="bg-white dark:bg-[#222224] rounded-[24px] shadow-[0_2px_15px_rgba(0,0,0,0.03)] dark:shadow-none border border-black/5 dark:border-white/5 p-5 flex items-center justify-between gap-4">
        <div className="flex flex-col min-w-0">
          <span className="text-[16px] font-medium text-[#1d1d1f] dark:text-[#f5f5f7] tracking-tight">
            {t.showWallTab}
          </span>
          <span className="text-[13px] text-[#86868b] dark:text-[#98989d] mt-0.5 leading-snug">
            {t.showWallTabDesc}
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            const newValue = !showWallTab;
            setShowWallTab(newValue);
            localStorage.setItem('mesbook_show_wall_tab', newValue ? 'true' : 'false');
          }}
          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
            showWallTab
              ? 'bg-[#1d1d1f] dark:bg-[#f5f5f7]'
              : 'bg-[#e5e5ea] dark:bg-[#333336]'
          }`}
        >
          <span
            className={`inline-block h-6 w-6 transform rounded-full bg-white dark:bg-[#1d1d1f] transition-transform ${
              showWallTab ? 'translate-x-5' : 'translate-x-1'
            }`}
          />
        </button>
      </div>
    </div>
  </div>
);
