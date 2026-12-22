import { ArrowLeft } from 'lucide-react';

interface ChatSettingsViewProps {
  t: any;
  cancelChatSettings: () => void;
  handleSaveChatSettings: () => void;
  wallpaper: string;
  theme: string;
  setTheme: (v: string) => void;
  textSize: number;
  setTextSize: (v: number) => void;
  messageRadius: number;
  setMessageRadius: (v: number) => void;
  showWallTab: boolean;
  setShowWallTab: (v: boolean) => void;
}

export const ChatSettingsView = ({
  t,
  cancelChatSettings,
  handleSaveChatSettings,
  wallpaper,
  theme,
  setTheme,
  textSize,
  setTextSize,
  messageRadius,
  setMessageRadius,
  showWallTab,
  setShowWallTab
}: ChatSettingsViewProps) => (
  <div className="flex flex-col h-[100dvh] bg-[#f5f5f7] dark:bg-[#161618] transition-colors duration-300 font-sans animate-in slide-in-from-right-8 duration-300 ease-out overflow-y-auto">
    <header className="flex items-center justify-between px-4 pt-12 pb-4 sticky top-0 bg-[#f5f5f7]/80 dark:bg-[#161618]/80 backdrop-blur-xl z-10 border-b border-black/5 dark:border-white/5 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
      <div className="flex items-center gap-4">
        <button
          onClick={cancelChatSettings}
          className="text-[#1d1d1f] dark:text-[#f5f5f7] transition-transform active:scale-95"
        >
          <ArrowLeft size={26} strokeWidth={2} />
        </button>

        <h1 className="text-[20px] font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] tracking-tight">
          {t.chatSettings}
        </h1>
      </div>

      <button
        onClick={handleSaveChatSettings}
        className="text-[#1d1d1f] dark:text-[#f5f5f7] font-medium text-[16px] px-2 py-1 active:scale-95 transition-transform"
      >
        {t.save}
      </button>
    </header>

    <div className="flex flex-col max-w-2xl mx-auto w-full pb-10">
      <div
        className="mx-4 mt-6 h-[220px] rounded-[24px] overflow-hidden shadow-[0_4px_20px_rgba(0,0,0,0.05)] border border-black/5 dark:border-white/5 relative bg-cover bg-center transition-all duration-300"
        style={{
          background: wallpaper ? wallpaper : undefined,
          backgroundColor: !wallpaper
            ? theme === 'dark'
              ? '#161618'
              : '#e5e5ea'
            : undefined
        }}
      >
        <div className="absolute inset-0 flex flex-col justify-end p-4">
          <div
            className="bg-white dark:bg-[#222224] p-3 max-w-[85%] self-start shadow-sm border border-black/5 dark:border-white/5 transition-all"
            style={{
              borderRadius: `${messageRadius}px`,
              borderTopLeftRadius: '4px'
            }}
          >
            <div
              style={{ fontSize: `${textSize}px` }}
              className="text-[#1d1d1f] dark:text-[#f5f5f7] leading-snug"
            >
              {t.previewText}
            </div>

            <div className="flex justify-end mt-1">
              <span className="text-[11px] text-[#86868b] dark:text-[#98989d]">
                {t.previewTime}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="px-4 mt-6">
        <div className="bg-white dark:bg-[#222224] rounded-[24px] shadow-[0_2px_15px_rgba(0,0,0,0.03)] dark:shadow-none border border-black/5 dark:border-white/5 p-5 flex flex-col gap-4">
          <span className="text-[12px] font-bold text-[#86868b] dark:text-[#98989d] uppercase tracking-wider">
            {t.textSize}:{' '}
            <span className="text-[#1d1d1f] dark:text-[#f5f5f7]">
              {textSize}
            </span>
          </span>

          <div className="flex items-center gap-4">
            <span className="text-[14px] font-medium text-[#1d1d1f] dark:text-[#f5f5f7]">
              A
            </span>

            <input
              type="range"
              min="12"
              max="24"
              step="1"
              value={textSize}
              onChange={e => setTextSize(Number(e.target.value))}
              className="w-full h-1 bg-[#e5e5ea] dark:bg-[#333336] rounded-lg appearance-none cursor-pointer accent-[#1d1d1f] dark:accent-[#f5f5f7]"
            />

            <span className="text-[22px] font-medium text-[#1d1d1f] dark:text-[#f5f5f7]">
              A
            </span>
          </div>
        </div>
      </div>

      <div className="px-4 mt-4">
        <div className="bg-white dark:bg-[#222224] rounded-[24px] shadow-[0_2px_15px_rgba(0,0,0,0.03)] dark:shadow-none border border-black/5 dark:border-white/5 p-5 flex flex-col gap-4">
          <span className="text-[12px] font-bold text-[#86868b] dark:text-[#98989d] uppercase tracking-wider">
            {t.messageRadius}:{' '}
            <span className="text-[#1d1d1f] dark:text-[#f5f5f7]">
              {messageRadius}px
            </span>
          </span>

          <div className="flex items-center gap-4">
            <div
              className="w-6 h-6 bg-[#1d1d1f] dark:bg-[#f5f5f7]"
              style={{ borderRadius: '2px' }}
            />

            <input
              type="range"
              min="0"
              max="22"
              step="2"
              value={messageRadius}
              onChange={e =>
                setMessageRadius(Number(e.target.value))
              }
              className="w-full h-1 bg-[#e5e5ea] dark:bg-[#333336] rounded-lg appearance-none cursor-pointer accent-[#1d1d1f] dark:accent-[#f5f5f7]"
            />

            <div className="w-6 h-6 bg-[#1d1d1f] dark:bg-[#f5f5f7] rounded-full" />
          </div>
        </div>
      </div>

      <div className="px-4 mt-4">
        <div className="bg-white dark:bg-[#222224] rounded-[24px] shadow-[0_2px_15px_rgba(0,0,0,0.03)] dark:shadow-none border border-black/5 dark:border-white/5 p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-bold text-[#86868b] dark:text-[#98989d] uppercase tracking-wider">
              {t.showWallTab}
            </span>
            <button
              onClick={() => {
                const newValue = !showWallTab;
                setShowWallTab(newValue);
                localStorage.setItem('mesbook_show_wall_tab', newValue ? 'true' : 'false');
              }}
              className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${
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

      <div className="px-4 mt-4">
        <div className="bg-white dark:bg-[#222224] rounded-[24px] shadow-[0_2px_15px_rgba(0,0,0,0.03)] dark:shadow-none border border-black/5 dark:border-white/5 flex overflow-hidden p-1">
          <button
            onClick={() => setTheme('light')}
            className={`flex-1 py-2.5 rounded-[20px] text-[15px] font-medium transition-all ${
              theme === 'light'
                ? 'bg-[#1d1d1f] text-white dark:bg-[#f5f5f7] dark:text-[#1d1d1f] shadow-sm'
                : 'text-[#86868b] hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            {t.themeLight}
          </button>

          <button
            onClick={() => setTheme('dark')}
            className={`flex-1 py-2.5 rounded-[20px] text-[15px] font-medium transition-all ${
              theme === 'dark'
                ? 'bg-[#1d1d1f] text-white dark:bg-[#f5f5f7] dark:text-[#1d1d1f] shadow-sm'
                : 'text-[#86868b] hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            {t.themeDark}
          </button>
        </div>
      </div>
    </div>
  </div>
);
