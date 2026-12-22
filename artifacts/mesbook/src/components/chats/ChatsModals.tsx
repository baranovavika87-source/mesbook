import type React from 'react';
import { X, Camera, Loader2 } from 'lucide-react';

interface ChatsModalsProps {
  t: any;
  modalType: 'group' | 'channel' | null;
  setModalType: (v: 'group' | 'channel' | null) => void;
  groupName: string;
  setGroupName: (v: string) => void;
  channelName: string;
  setChannelName: (v: string) => void;
  channelDesc: string;
  setChannelDesc: (v: string) => void;
  modalAvatarUrl: string;
  isUploadingModalAvatar: boolean;
  isCreatingChat: boolean;
  fileInputRef: any;
  handleAvatarUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleCreateGroupOrChannel: (e?: React.FormEvent) => void;
  showAddAccountModal: boolean;
  setShowAddAccountModal: (v: boolean) => void;
  isLoginMode: boolean;
  setIsLoginMode: (v: boolean) => void;
  newName: string;
  setNewName: (v: string) => void;
  newUsername: string;
  setNewUsername: (v: string) => void;
  newPassword: string;
  setNewPassword: (v: string) => void;
  isAddingAccount: boolean;
  handleAddAccountSubmit: (e: React.FormEvent) => void;
}

export const ChatsModals = ({
  t,
  modalType,
  setModalType,
  groupName,
  setGroupName,
  channelName,
  setChannelName,
  channelDesc,
  setChannelDesc,
  modalAvatarUrl,
  isUploadingModalAvatar,
  isCreatingChat,
  fileInputRef,
  handleAvatarUpload,
  handleCreateGroupOrChannel,
  showAddAccountModal,
  setShowAddAccountModal,
  isLoginMode,
  setIsLoginMode,
  newName,
  setNewName,
  newUsername,
  setNewUsername,
  newPassword,
  setNewPassword,
  isAddingAccount,
  handleAddAccountSubmit
}: ChatsModalsProps) => (
  <>
    {modalType && (
      <div className="fixed inset-0 z-[70] flex items-center justify-center p-5 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200" onClick={() => setModalType(null)}>
        <div className="bg-[#f5f5f7] dark:bg-[#1c1c1e] rounded-[24px] w-full max-w-sm p-6 shadow-2xl border border-black/5 dark:border-white/5" onClick={(e) => e.stopPropagation()}>
          <div className="flex justify-between items-center mb-5">
            <h3 className="text-[18px] font-bold text-[#1d1d1f] dark:text-[#f5f5f7] tracking-tight">
              {modalType === 'group' ? t.createGroup : t.createChannel}
            </h3>
            <button onClick={() => setModalType(null)} className="p-1 text-[#86868b] hover:text-[#1d1d1f] dark:hover:text-[#f5f5f7] rounded-full transition-colors">
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleCreateGroupOrChannel} className="flex flex-col gap-4">
            <div className="flex justify-center my-1">
              <div
                onClick={() => fileInputRef.current?.click()}
                className="w-[84px] h-[84px] rounded-full bg-white dark:bg-[#2c2c2e] border border-black/5 dark:border-white/5 flex items-center justify-center overflow-hidden cursor-pointer relative active:scale-95 transition-transform shadow-sm"
              >
                {modalAvatarUrl ? (
                  <img src={modalAvatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <Camera size={28} className="text-[#86868b] dark:text-[#98989d]" />
                )}
                {isUploadingModalAvatar && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                    <Loader2 size={22} className="text-white animate-spin" />
                  </div>
                )}
              </div>
              <input type="file" accept="image/*" ref={fileInputRef} className="hidden" onChange={handleAvatarUpload} />
            </div>

            <div className="bg-white dark:bg-[#2c2c2e] rounded-[16px] overflow-hidden border border-black/5 dark:border-white/5">
              <input
                autoFocus
                type="text"
                placeholder={modalType === 'group' ? t.groupName : t.channelName}
                value={modalType === 'group' ? groupName : channelName}
                onChange={(e) => modalType === 'group' ? setGroupName(e.target.value) : setChannelName(e.target.value)}
                className="w-full bg-transparent border-b border-black/5 dark:border-white/5 px-4 py-3.5 text-[15px] text-[#1d1d1f] dark:text-[#f5f5f7] placeholder-[#86868b] outline-none"
              />
              <textarea
                rows={3}
                placeholder={modalType === 'group' ? t.descPlaceholderGroup : t.descPlaceholderChannel}
                value={channelDesc}
                onChange={(e) => setChannelDesc(e.target.value)}
                className="w-full bg-transparent px-4 py-3 text-[15px] text-[#1d1d1f] dark:text-[#f5f5f7] placeholder-[#86868b] outline-none resize-none"
              />
            </div>

            <div className="flex gap-2.5 mt-1">
              <button
                type="button"
                onClick={() => setModalType(null)}
                className="flex-1 py-3.5 bg-[#e5e5ea] dark:bg-[#2c2c2e] text-[#1d1d1f] dark:text-[#f5f5f7] font-semibold rounded-[16px] transition-transform active:scale-95 text-[15px]"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                disabled={isCreatingChat || isUploadingModalAvatar || !(modalType === 'group' ? groupName.trim() : channelName.trim())}
                className="flex-1 py-3.5 bg-[#1d1d1f] dark:bg-[#f5f5f7] text-[#f5f5f7] dark:text-[#1d1d1f] font-semibold rounded-[16px] transition-transform active:scale-95 flex items-center justify-center disabled:opacity-50 text-[15px]"
              >
                {isCreatingChat ? <Loader2 size={18} className="animate-spin" /> : t.create}
              </button>
            </div>
          </form>
        </div>
      </div>
    )}

    {showAddAccountModal && (
      <div className="fixed inset-0 z-[70] flex items-center justify-center p-5 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200" onClick={() => setShowAddAccountModal(false)}>
        <div className="bg-[#f5f5f7] dark:bg-[#1c1c1e] rounded-[24px] w-full max-w-sm p-6 shadow-2xl border border-black/5 dark:border-white/5" onClick={(e) => e.stopPropagation()}>
          <div className="flex justify-between items-center mb-5">
            <h3 className="text-[18px] font-bold text-[#1d1d1f] dark:text-[#f5f5f7] tracking-tight">
              {isLoginMode ? t.loginAcc : t.newAcc}
            </h3>
            <button onClick={() => setShowAddAccountModal(false)} className="p-1 text-[#86868b] hover:text-[#1d1d1f] dark:hover:text-[#f5f5f7] rounded-full transition-colors">
              <X size={20} />
            </button>
          </div>

          <div className="flex bg-[#e5e5ea] dark:bg-[#2c2c2e] rounded-[12px] p-1 mb-5">
            <button type="button" onClick={() => setIsLoginMode(true)} className={`flex-1 py-2 text-[14px] font-medium rounded-[10px] transition-colors ${isLoginMode ? 'bg-white dark:bg-[#1c1c1e] shadow-sm text-[#1d1d1f] dark:text-[#f5f5f7]' : 'text-[#86868b] dark:text-[#98989d]'}`}>{t.login}</button>
            <button type="button" onClick={() => setIsLoginMode(false)} className={`flex-1 py-2 text-[14px] font-medium rounded-[10px] transition-colors ${!isLoginMode ? 'bg-white dark:bg-[#1c1c1e] shadow-sm text-[#1d1d1f] dark:text-[#f5f5f7]' : 'text-[#86868b] dark:text-[#98989d]'}`}>{t.create}</button>
          </div>

          <form onSubmit={handleAddAccountSubmit} className="space-y-4">
            <div className="bg-white dark:bg-[#2c2c2e] rounded-[16px] overflow-hidden shadow-sm border border-black/5 dark:border-white/5">
              {!isLoginMode && (
                <input type="text" placeholder={t.namePlaceholder} value={newName} onChange={e => setNewName(e.target.value)} className="w-full bg-transparent border-b border-black/5 dark:border-white/5 px-4 py-3.5 text-[15px] text-[#1d1d1f] dark:text-[#f5f5f7] placeholder-[#86868b] outline-none transition-colors" />
              )}
              <input type="text" placeholder={t.usernamePlaceholder} value={newUsername} onChange={e => setNewUsername(e.target.value)} className="w-full bg-transparent border-b border-black/5 dark:border-white/5 px-4 py-3.5 text-[15px] text-[#1d1d1f] dark:text-[#f5f5f7] placeholder-[#86868b] outline-none transition-colors" />
              <input type="password" placeholder={t.passwordPlaceholder} value={newPassword} onChange={e => setNewPassword(e.target.value)} className="w-full bg-transparent px-4 py-3.5 text-[15px] text-[#1d1d1f] dark:text-[#f5f5f7] placeholder-[#86868b] outline-none transition-colors" />
            </div>
            <button type="submit" disabled={isAddingAccount} className="w-full py-3.5 bg-[#1d1d1f] dark:bg-[#f5f5f7] text-[#f5f5f7] dark:text-[#1d1d1f] font-semibold rounded-[16px] transition-transform active:scale-95 mt-2 flex items-center justify-center h-12 shadow-sm">
              {isAddingAccount ? <Loader2 size={18} className="animate-spin" /> : (isLoginMode ? t.login : t.continue)}
            </button>
          </form>
        </div>
      </div>
    )}
  </>
);
