import type React from 'react';
import {
  ArrowLeft,
  Loader2,
  Check,
  MoreVertical,
  Edit2,
  Bell,
  BellOff,
  Forward,
  X,
  Camera,
  File as FileIcon,
  Download,
  Link as LinkIcon
} from 'lucide-react';

interface ChatProfileModalProps {
  showProfile: boolean;
  setShowProfile: (v: boolean) => void;
  chatInfo: any;
  t: any;
  lang: 'ru' | 'en';
  currentUserId: any;
  displayName: string;
  subtitleText: string;
  subtitleColor: string;
  isGroupOrChannel: boolean;
  isChannel: boolean;
  isGroup: boolean;
  isAdmin: boolean;
  isMuted: boolean;
  toggleMuteChat: () => void;
  isBlocked: boolean;
  toggleBlockUser: () => void;
  isProfileMenuOpen: boolean;
  setIsProfileMenuOpen: (v: boolean) => void;
  isEditingChat: boolean;
  setIsEditingChat: (v: boolean) => void;
  isSavingChat: boolean;
  handleEditChatClick: () => void;
  handleSaveChatSettings: () => void;
  editChatName: string;
  setEditChatName: (v: string) => void;
  editChatDesc: string;
  setEditChatDesc: (v: string) => void;
  editChatAvatar: string;
  editAvatarRef: any;
  handleEditAvatarUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  openForwardModal: (msg: any) => void;
  profileTab: 'members' | 'media' | 'files' | 'links';
  setProfileTab: (v: 'members' | 'media' | 'files' | 'links') => void;
  chatMembers: any[];
  toggleAdmin: (userId: string | number, currentRole: string) => void;
  chatMedia: string[];
  openLightbox: (url: string) => void;
  openAvatarLightbox: (url: string) => void;
  chatFiles: { url: string; name: string; size: string; date: string }[];
  chatLinks: string[];
}

export const ChatProfileModal = ({
  showProfile,
  setShowProfile,
  chatInfo,
  t,
  lang,
  currentUserId,
  displayName,
  subtitleText,
  subtitleColor,
  isGroupOrChannel,
  isChannel,
  isGroup,
  isAdmin,
  isMuted,
  toggleMuteChat,
  isBlocked,
  toggleBlockUser,
  isProfileMenuOpen,
  setIsProfileMenuOpen,
  isEditingChat,
  setIsEditingChat,
  isSavingChat,
  handleEditChatClick,
  handleSaveChatSettings,
  editChatName,
  setEditChatName,
  editChatDesc,
  setEditChatDesc,
  editChatAvatar,
  editAvatarRef,
  handleEditAvatarUpload,
  openForwardModal,
  profileTab,
  setProfileTab,
  chatMembers,
  toggleAdmin,
  chatMedia,
  openLightbox,
  openAvatarLightbox,
  chatFiles,
  chatLinks
}: ChatProfileModalProps) => {
  if (!showProfile || !chatInfo?.participant) return null;

  const hasMainAvatar = Boolean(chatInfo.participant.avatarUrl && chatInfo.participant.avatarUrl.length > 5);

  return (
    <div className="fixed inset-0 z-[150] bg-[#f5f5f7] dark:bg-[#161618] flex flex-col animate-in slide-in-from-bottom duration-300 ease-out overflow-y-auto" onClick={() => setIsProfileMenuOpen(false)}>
      <header className="flex items-center justify-between px-4 pt-12 pb-2 sticky top-0 bg-[#f5f5f7]/90 dark:bg-[#161618]/90 backdrop-blur-xl z-20">
        <button onClick={() => { setShowProfile(false); setIsEditingChat(false); }} className="text-[#1d1d1f] dark:text-[#f5f5f7] p-2 -ml-2 transition-transform active:scale-95"><ArrowLeft size={26} strokeWidth={2.5} /></button>
        <div className="relative">
          {isEditingChat ? (
            <button onClick={handleSaveChatSettings} disabled={isSavingChat} className="text-[#1d1d1f] dark:text-[#f5f5f7] p-2 -mr-2 transition-transform active:scale-95">
              {isSavingChat ? <Loader2 size={24} className="animate-spin" /> : <Check size={26} strokeWidth={2.5} />}
            </button>
          ) : (
            <button onClick={(e) => { e.stopPropagation(); setIsProfileMenuOpen(!isProfileMenuOpen); }} className="text-[#1d1d1f] dark:text-[#f5f5f7] p-2 -mr-2 transition-transform active:scale-95">
              <MoreVertical size={24} strokeWidth={2.5} />
            </button>
          )}

          {isProfileMenuOpen && (
            <div className="absolute right-0 top-12 w-52 bg-white dark:bg-[#222224] rounded-[16px] shadow-xl border border-black/5 dark:border-white/5 py-1 z-30 animate-in zoom-in-95" onClick={e => e.stopPropagation()}>
              {isAdmin && (
                <button onClick={() => { handleEditChatClick(); setIsProfileMenuOpen(false); }} className="w-full text-left px-4 py-2.5 text-[15px] font-medium text-[#1d1d1f] dark:text-[#f5f5f7] hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-3">
                  <Edit2 size={18} /> {t.editAction}
                </button>
              )}
              <button onClick={() => { toggleMuteChat(); setIsProfileMenuOpen(false); }} className="w-full text-left px-4 py-2.5 text-[15px] font-medium text-[#1d1d1f] dark:text-[#f5f5f7] hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-3">
                {isMuted ? <Bell size={18} /> : <BellOff size={18} />} {isMuted ? t.unmute : t.mute}
              </button>
              <button
                onClick={() => {
                  setIsProfileMenuOpen(false);
                  setShowProfile(false);
                  openForwardModal({
                    senderName: displayName,
                    content: `${displayName} (${chatInfo.participant.username || '@user'})`
                  });
                }}
                className="w-full text-left px-4 py-2.5 text-[15px] font-medium text-[#1d1d1f] dark:text-[#f5f5f7] hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-3"
              >
                <Forward size={18} /> {t.forward}
              </button>
              {!isGroupOrChannel && (
                <button onClick={() => { toggleBlockUser(); setIsProfileMenuOpen(false); setShowProfile(false); }} className="w-full text-left px-4 py-2.5 text-[15px] font-medium text-[#ff3b30] hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-3">
                  <X size={18} /> {isBlocked ? t.unblock : t.block}
                </button>
              )}
            </div>
          )}
        </div>
      </header>

      {isEditingChat ? (
        <div className="px-4 pt-4 w-full max-w-lg mx-auto flex flex-col gap-5">
          <div className="flex justify-center mb-4">
            <div className="w-[120px] h-[120px] rounded-full shadow-[0_4px_20px_rgba(0,0,0,0.05)] bg-[#222224] flex items-center justify-center overflow-hidden border border-black/5 dark:border-white/5 relative cursor-pointer" onClick={() => editAvatarRef.current?.click()}>
              {editChatAvatar && editChatAvatar.length > 5 ? <img src={editChatAvatar} loading="lazy" decoding="async" className="w-full h-full object-cover" /> : <Camera size={36} className="text-white opacity-80" />}
              {isSavingChat && <div className="absolute inset-0 bg-black/50 flex items-center justify-center"><Loader2 size={24} className="text-white animate-spin" /></div>}
            </div>
            <input type="file" accept="image/*" className="hidden" ref={editAvatarRef} onChange={handleEditAvatarUpload} />
          </div>
          <div className="bg-white dark:bg-[#222224] rounded-[24px] overflow-hidden border border-black/5 dark:border-white/5">
            <div className="px-5 py-3 border-b border-black/5 dark:border-white/5">
              <label className="block text-[11px] font-bold text-[#86868b] dark:text-[#98989d] uppercase tracking-wider mt-1">{t.name}</label>
              <input type="text" value={editChatName} onChange={e => setEditChatName(e.target.value)} className="w-full bg-transparent py-1.5 text-[17px] font-medium text-[#1d1d1f] dark:text-[#f5f5f7] outline-none" />
            </div>
            <div className="px-5 py-4">
              <label className="block text-[11px] font-bold text-[#86868b] dark:text-[#98989d] uppercase tracking-wider mb-2">{t.desc}</label>
              <textarea rows={4} value={editChatDesc} onChange={e => setEditChatDesc(e.target.value)} className="w-full bg-transparent text-[16px] text-[#1d1d1f] dark:text-[#f5f5f7] outline-none resize-none" />
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center pt-2 pb-4">
          <div
            onClick={(e) => {
              if (hasMainAvatar) {
                e.stopPropagation();
                openAvatarLightbox(chatInfo.participant.avatarUrl);
              }
            }}
            className={`w-[100px] h-[100px] rounded-full shadow-[0_4px_20px_rgba(0,0,0,0.05)] bg-[#e5e5ea] dark:bg-[#333336] flex items-center justify-center overflow-hidden mb-3 ${hasMainAvatar ? 'cursor-pointer active:scale-95 transition-transform' : ''}`}
          >
            {hasMainAvatar ? <img src={chatInfo.participant.avatarUrl} loading="lazy" decoding="async" className="w-full h-full object-cover" /> : <span className="text-[36px] font-medium text-[#1d1d1f] dark:text-[#f5f5f7]">{chatInfo.participant.displayName?.charAt(0).toUpperCase()}</span>}
          </div>
          <h2 className="text-[22px] font-bold text-[#1d1d1f] dark:text-[#f5f5f7] px-4 text-center tracking-tight">{chatInfo.participant.displayName}</h2>
          <p className={`text-[14px] mt-1 ${subtitleColor}`}>{subtitleText}</p>

          {(!isGroupOrChannel || isChannel) && (
            <div className="px-4 mt-6 w-full max-w-lg">
              <div className="bg-white dark:bg-[#222224] rounded-[20px] p-4 flex flex-col gap-4 border border-black/5 dark:border-white/5">
                {isChannel ? (
                  chatInfo.participant.description && (
                    <div className="flex flex-col">
                      <span className="text-[16px] text-[#1d1d1f] dark:text-[#f5f5f7] leading-snug">{chatInfo.participant.description}</span>
                      <span className="text-[13px] text-[#86868b] dark:text-[#98989d] mt-1">{t.desc}</span>
                    </div>
                  )
                ) : (
                  <>
                    {chatInfo.participant.username && (
                      <div className="flex flex-col">
                        <span className="text-[16px] text-[#1d1d1f] dark:text-[#f5f5f7] leading-snug">{chatInfo.participant.username}</span>
                        <span className="text-[13px] text-[#86868b] dark:text-[#98989d] mt-1">Никнейм (@username)</span>
                      </div>
                    )}
                    {chatInfo.participant.bio && (
                      <div className="flex flex-col">
                        <span className="text-[16px] text-[#1d1d1f] dark:text-[#f5f5f7] leading-snug">{chatInfo.participant.bio}</span>
                        <span className="text-[13px] text-[#86868b] dark:text-[#98989d] mt-1">{t.bio}</span>
                      </div>
                    )}
                    {chatInfo.participant.birthDate && (
                      <div className="flex flex-col">
                        <span className="text-[16px] text-[#1d1d1f] dark:text-[#f5f5f7] leading-snug">{new Date(chatInfo.participant.birthDate).toLocaleDateString(lang === 'ru' ? 'ru-RU' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                        <span className="text-[13px] text-[#86868b] dark:text-[#98989d] mt-1">{t.birthday}</span>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          <div className="w-full max-w-lg mt-6">
            <div className="flex justify-center border-b border-black/5 dark:border-white/5 mb-4 px-4 gap-6 overflow-x-auto">
              {isGroup && !isChannel && (
                <button onClick={() => setProfileTab('members')} className={`pb-3 text-[15px] font-medium transition-colors relative shrink-0 ${profileTab === 'members' ? 'text-[#1d1d1f] dark:text-[#f5f5f7]' : 'text-[#86868b]'}`}>
                  {t.membersTab}
                  {profileTab === 'members' && <div className="absolute bottom-0 left-0 w-full h-[3px] bg-[#1d1d1f] dark:bg-[#f5f5f7] rounded-t-full"></div>}
                </button>
              )}
              <button onClick={() => setProfileTab('media')} className={`pb-3 text-[15px] font-medium transition-colors relative shrink-0 ${profileTab === 'media' ? 'text-[#1d1d1f] dark:text-[#f5f5f7]' : 'text-[#86868b]'}`}>
                {t.mediaTab}
                {profileTab === 'media' && <div className="absolute bottom-0 left-0 w-full h-[3px] bg-[#1d1d1f] dark:bg-[#f5f5f7] rounded-t-full"></div>}
              </button>
              <button onClick={() => setProfileTab('files')} className={`pb-3 text-[15px] font-medium transition-colors relative shrink-0 ${profileTab === 'files' ? 'text-[#1d1d1f] dark:text-[#f5f5f7]' : 'text-[#86868b]'}`}>
                {t.filesTab}
                {profileTab === 'files' && <div className="absolute bottom-0 left-0 w-full h-[3px] bg-[#1d1d1f] dark:bg-[#f5f5f7] rounded-t-full"></div>}
              </button>
              <button onClick={() => setProfileTab('links')} className={`pb-3 text-[15px] font-medium transition-colors relative shrink-0 ${profileTab === 'links' ? 'text-[#1d1d1f] dark:text-[#f5f5f7]' : 'text-[#86868b]'}`}>
                {t.linksTab}
                {profileTab === 'links' && <div className="absolute bottom-0 left-0 w-full h-[3px] bg-[#1d1d1f] dark:bg-[#f5f5f7] rounded-t-full"></div>}
              </button>
            </div>

            <div className="px-4 pb-10 w-full">
              {profileTab === 'members' && isGroup && !isChannel && (
                <div className="flex flex-col bg-white dark:bg-[#222224] rounded-[20px] overflow-hidden border border-black/5 dark:border-white/5">
                  {chatMembers.map(member => (
                    <div key={member.id} className="flex items-center justify-between p-3 border-b border-black/5 dark:border-white/5 last:border-0">
                      <div className="flex items-center gap-3 overflow-hidden">
                        <div
                          onClick={(e) => {
                            if (member.avatarUrl && member.avatarUrl.length > 5) {
                              e.stopPropagation();
                              openAvatarLightbox(member.avatarUrl);
                            }
                          }}
                          className={`w-11 h-11 rounded-full bg-[#e5e5ea] dark:bg-[#333336] shrink-0 flex items-center justify-center font-medium text-[16px] text-[#1d1d1f] dark:text-[#f5f5f7] overflow-hidden ${member.avatarUrl && member.avatarUrl.length > 5 ? 'cursor-pointer active:scale-95 transition-transform' : ''}`}
                        >
                          {member.avatarUrl ? <img src={member.avatarUrl} className="w-full h-full object-cover" /> : member.displayName?.charAt(0)}
                        </div>
                        <div className="flex flex-col truncate pr-2">
                          <span className="text-[16px] font-medium text-[#1d1d1f] dark:text-[#f5f5f7] truncate flex items-center gap-1.5">
                            {member.displayName}
                            {member.role === 'admin' && <span className="text-[10px] uppercase font-bold text-[#86868b] dark:text-[#98989d] bg-black/5 dark:bg-white/10 px-1.5 py-0.5 rounded-md">Admin</span>}
                          </span>
                          <span className="text-[13px] text-[#86868b] truncate">{member.username || 'last seen recently'}</span>
                        </div>
                      </div>
                      {isAdmin && String(member.id) !== String(currentUserId) && (
                        <button onClick={() => toggleAdmin(member.id, member.role)} className="px-3 py-1.5 rounded-full text-[12px] font-bold tracking-wide bg-[#1d1d1f]/5 dark:bg-[#f5f5f7]/10 text-[#1d1d1f] dark:text-[#f5f5f7]">
                          {member.role === 'admin' ? t.dismissAdmin : t.makeAdmin}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {profileTab === 'media' && (
                <div className="grid grid-cols-3 gap-1">
                  {chatMedia.length === 0 ? (
                    <div className="col-span-3 text-center py-10 text-[#86868b] font-medium">Нет медиа</div>
                  ) : (
                    chatMedia.map((url, i) => (
                      <div key={i} className="aspect-square bg-[#e5e5ea] dark:bg-[#333336] rounded-[4px] overflow-hidden cursor-pointer active:scale-[0.98] transition-transform" onClick={() => openLightbox(url)}>
                        {url.match(/\.(mp4|webm)$/) ? <video src={url} className="w-full h-full object-cover pointer-events-none" /> : <img src={url} className="w-full h-full object-cover" loading="lazy" />}
                      </div>
                    ))
                  )}
                </div>
              )}

              {profileTab === 'files' && (
                chatFiles.length === 0 ? (
                  <div className="text-center py-10 text-[#86868b] font-medium">Пока нет файлов</div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {chatFiles.map((f, i) => (
                      <a key={i} href={f.url} target="_blank" rel="noreferrer" className="flex items-center gap-3 p-3 rounded-[16px] bg-white dark:bg-[#222224] border border-black/5 dark:border-white/5">
                        <div className="w-10 h-10 rounded-full bg-black/5 dark:bg-white/10 flex items-center justify-center shrink-0">
                          <FileIcon size={18} className="text-[#1d1d1f] dark:text-[#f5f5f7]" />
                        </div>
                        <div className="flex flex-col flex-1 min-w-0">
                          <span className="text-[14px] font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] truncate">{f.name}</span>
                          <span className="text-[12px] text-[#86868b]">{f.size}</span>
                        </div>
                        <Download size={18} className="text-[#86868b]" />
                      </a>
                    ))}
                  </div>
                )
              )}

              {profileTab === 'links' && (
                chatLinks.length === 0 ? (
                  <div className="text-center py-10 text-[#86868b] font-medium">Пока нет ссылок</div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {chatLinks.map((lnk, i) => (
                      <a key={i} href={lnk} target="_blank" rel="noreferrer" className="flex items-center gap-3 p-3 rounded-[16px] bg-white dark:bg-[#222224] border border-black/5 dark:border-white/5">
                        <div className="w-10 h-10 rounded-full bg-black/5 dark:bg-white/10 flex items-center justify-center shrink-0">
                          <LinkIcon size={18} className="text-[#1d1d1f] dark:text-[#f5f5f7]" />
                        </div>
                        <span className="text-[14px] font-medium text-[#1d1d1f] dark:text-[#f5f5f7] truncate flex-1">{lnk}</span>
                      </a>
                    ))}
                  </div>
                )
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
