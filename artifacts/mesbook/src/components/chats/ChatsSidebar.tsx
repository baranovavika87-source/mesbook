import { Link } from 'wouter';
import { Check, UserPlus, Users, Volume2, Bookmark, Settings } from 'lucide-react';

interface ChatsSidebarProps {
  isSidebarOpen: boolean;
  setIsSidebarOpen: (v: boolean) => void;
  currentUser: any;
  sortedAccounts: any[];
  switchAccount: (acc: any) => void;
  setShowAddAccountModal: (v: boolean) => void;
  setModalType: (v: 'group' | 'channel' | null) => void;
  t: any;
}

export const ChatsSidebar = ({
  isSidebarOpen,
  setIsSidebarOpen,
  currentUser,
  sortedAccounts,
  switchAccount,
  setShowAddAccountModal,
  setModalType,
  t
}: ChatsSidebarProps) => (
  <>
    {isSidebarOpen && (
      <div
        className="fixed inset-0 bg-black/40 z-40 transition-opacity backdrop-blur-sm animate-in fade-in duration-200"
        onClick={() => setIsSidebarOpen(false)}
      />
    )}

    <div className={`fixed top-0 left-0 h-full w-[82%] max-w-[310px] bg-[#f5f5f7] dark:bg-[#161618] z-50 transform transition-transform duration-300 ease-out flex flex-col border-r border-black/5 dark:border-white/5 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
      <div className="p-6 pt-12 pb-5 flex justify-between items-start relative bg-white dark:bg-[#222224] border-b border-black/5 dark:border-white/5">
        <div className="flex flex-col">
          <div className="w-[60px] h-[60px] bg-[#e5e5ea] dark:bg-[#333336] rounded-full flex items-center justify-center text-[22px] font-bold text-[#1d1d1f] dark:text-[#f5f5f7] mb-3 overflow-hidden border border-black/5 dark:border-white/5">
            {currentUser?.avatarUrl && currentUser.avatarUrl.length > 5 ? (
              <img
                src={currentUser.avatarUrl}
                alt="Avatar"
                className="w-full h-full object-cover"
                onError={(e) => { e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(currentUser.displayName || 'U')}&background=333336&color=f5f5f7&size=120`; }}
              />
            ) : (
              currentUser?.displayName ? currentUser.displayName.charAt(0).toUpperCase() : "U"
            )}
          </div>
          <h2 className="text-[17px] font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] leading-tight tracking-tight">
            {currentUser?.displayName || 'Игорь'}
          </h2>
          <p className="text-[14px] text-[#86868b] dark:text-[#98989d] mt-0.5">
            {currentUser?.username || '@user'}
          </p>
        </div>
      </div>

      <div className="flex flex-col py-4 overflow-y-auto flex-1 gap-3.5 px-3.5">
        <div className="bg-white dark:bg-[#222224] rounded-[18px] overflow-hidden border border-black/5 dark:border-white/5">
          {sortedAccounts.length > 1 && (
            <div className="flex flex-col">
              {sortedAccounts.map(acc => {
                const isActive = String(acc.id) === String(currentUser?.id);
                return (
                  <button
                    key={acc.id}
                    onClick={() => !isActive && switchAccount(acc)}
                    className={`flex items-center gap-3 px-4 py-3 transition-colors w-full text-left border-b border-black/5 dark:border-white/5 last:border-0 ${isActive ? 'cursor-default' : 'active:bg-black/[0.04] dark:active:bg-white/[0.04]'}`}
                  >
                    <div className="w-8 h-8 bg-[#e5e5ea] dark:bg-[#333336] rounded-full flex items-center justify-center overflow-hidden shrink-0 text-[#1d1d1f] dark:text-[#f5f5f7] font-semibold text-[13px] border border-black/5 dark:border-white/5">
                      {acc.avatarUrl && acc.avatarUrl.length > 5 ? <img src={acc.avatarUrl} className="w-full h-full object-cover" onError={(e) => { e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(acc.displayName || 'U')}&background=333336&color=f5f5f7&size=120`; }} /> : acc.displayName?.charAt(0).toUpperCase()}
                    </div>
                    <span className={`text-[15px] tracking-tight flex-1 truncate ${isActive ? 'font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]' : 'font-medium text-[#86868b] dark:text-[#98989d]'}`}>
                      {acc.displayName}
                    </span>
                    {isActive && <Check size={17} className="text-[#1d1d1f] dark:text-[#f5f5f7]" />}
                  </button>
                );
              })}
            </div>
          )}
          <button
            onClick={() => { setIsSidebarOpen(false); setShowAddAccountModal(true); }}
            className="flex items-center gap-3.5 px-4 py-3.5 text-[#1d1d1f] dark:text-[#f5f5f7] active:bg-black/[0.04] dark:active:bg-white/[0.04] transition-colors w-full text-left"
          >
            <UserPlus size={20} className="text-[#86868b] dark:text-[#98989d]" />
            <span className="text-[15px] font-medium tracking-tight">{t.addAccount}</span>
          </button>
        </div>

        <div className="bg-white dark:bg-[#222224] rounded-[18px] overflow-hidden flex flex-col border border-black/5 dark:border-white/5">
          <button
            onClick={() => { setIsSidebarOpen(false); setModalType('group'); }}
            className="flex items-center gap-3.5 px-4 py-3.5 text-[#1d1d1f] dark:text-[#f5f5f7] active:bg-black/[0.04] dark:active:bg-white/[0.04] transition-colors w-full text-left border-b border-black/5 dark:border-white/5"
          >
            <Users size={20} className="text-[#86868b] dark:text-[#98989d]" />
            <span className="text-[15px] font-medium tracking-tight">{t.createGroup}</span>
          </button>
          <button
            onClick={() => { setIsSidebarOpen(false); setModalType('channel'); }}
            className="flex items-center gap-3.5 px-4 py-3.5 text-[#1d1d1f] dark:text-[#f5f5f7] active:bg-black/[0.04] dark:active:bg-white/[0.04] transition-colors w-full text-left"
          >
            <Volume2 size={20} className="text-[#86868b] dark:text-[#98989d]" />
            <span className="text-[15px] font-medium tracking-tight">{t.createChannel}</span>
          </button>
        </div>

        <div className="bg-white dark:bg-[#222224] rounded-[18px] overflow-hidden flex flex-col border border-black/5 dark:border-white/5">
          <Link href="/chat/saved">
            <a onClick={() => setIsSidebarOpen(false)} className="flex items-center gap-3.5 px-4 py-3.5 text-[#1d1d1f] dark:text-[#f5f5f7] active:bg-black/[0.04] dark:active:bg-white/[0.04] transition-colors border-b border-black/5 dark:border-white/5">
              <Bookmark size={20} className="text-[#86868b] dark:text-[#98989d]" />
              <span className="text-[15px] font-medium tracking-tight">{t.saved}</span>
            </a>
          </Link>

          <Link href="/settings">
            <a onClick={() => setIsSidebarOpen(false)} className="flex items-center gap-3.5 px-4 py-3.5 text-[#1d1d1f] dark:text-[#f5f5f7] active:bg-black/[0.04] dark:active:bg-white/[0.04] transition-colors">
              <Settings size={20} className="text-[#86868b] dark:text-[#98989d]" />
              <span className="text-[15px] font-medium tracking-tight">{t.settings}</span>
            </a>
          </Link>
        </div>
      </div>
    </div>
  </>
);
