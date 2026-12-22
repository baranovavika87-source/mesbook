import { ArrowLeft, Check } from 'lucide-react';

interface LanguageViewProps {
  t: any;
  lang: 'ru' | 'en';
  onBack: () => void;
  selectLanguage: (newLang: 'ru' | 'en') => void;
}

export const LanguageView = ({ t, lang, onBack, selectLanguage }: LanguageViewProps) => (
  <div className="flex flex-col h-[100dvh] bg-[#f5f5f7] dark:bg-[#161618] transition-colors duration-300 font-sans animate-in slide-in-from-right-8 duration-300 ease-out overflow-y-auto">
    <header className="flex items-center gap-6 px-4 pt-12 pb-4 sticky top-0 bg-[#f5f5f7]/80 dark:bg-[#161618]/80 backdrop-blur-xl z-10 border-b border-black/5 dark:border-white/5">
      <button
        onClick={onBack}
        className="text-[#1d1d1f] dark:text-[#f5f5f7] transition-transform active:scale-95"
      >
        <ArrowLeft size={26} strokeWidth={2} />
      </button>

      <h1 className="text-[22px] font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] tracking-tight">
        {t.language}
      </h1>
    </header>

    <div className="px-4 flex flex-col gap-4 max-w-2xl mx-auto w-full pt-6">
      <div className="bg-white dark:bg-[#222224] rounded-[24px] shadow-[0_2px_15px_rgba(0,0,0,0.03)] dark:shadow-none border border-black/5 dark:border-white/5 overflow-hidden flex flex-col">
        <button
          onClick={() => selectLanguage('ru')}
          className="flex items-center justify-between p-4 border-b border-black/5 dark:border-white/5 active:bg-black/5 dark:active:bg-white/5 transition-colors"
        >
          <span className="text-[16px] font-medium text-[#1d1d1f] dark:text-[#f5f5f7]">
            Русский
          </span>

          {lang === 'ru' && (
            <Check
              size={20}
              strokeWidth={2.5}
              className="text-[#1d1d1f] dark:text-[#f5f5f7]"
            />
          )}
        </button>

        <button
          onClick={() => selectLanguage('en')}
          className="flex items-center justify-between p-4 active:bg-black/5 dark:active:bg-white/5 transition-colors"
        >
          <span className="text-[16px] font-medium text-[#1d1d1f] dark:text-[#f5f5f7]">
            English
          </span>

          {lang === 'en' && (
            <Check
              size={20}
              strokeWidth={2.5}
              className="text-[#1d1d1f] dark:text-[#f5f5f7]"
            />
          )}
        </button>
      </div>
    </div>
  </div>
);
