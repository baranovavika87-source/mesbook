import type React from 'react';
import { ArrowLeft, Loader2, Camera } from 'lucide-react';

interface EditProfileViewProps {
  t: any;
  onBack: () => void;
  handleSaveProfile: () => void;
  isSaving: boolean;
  isUploading: boolean;
  fileInputRef: any;
  handleAvatarUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  editAvatar: string;
  editName: string;
  setEditName: (v: string) => void;
  editUsername: string;
  setEditUsername: (v: string) => void;
  editBirthDate: string;
  setEditBirthDate: (v: string) => void;
  formatBirthDate: (date: string) => string;
  editBio: string;
  setEditBio: (v: string) => void;
}

export const EditProfileView = ({
  t,
  onBack,
  handleSaveProfile,
  isSaving,
  isUploading,
  fileInputRef,
  handleAvatarUpload,
  editAvatar,
  editName,
  setEditName,
  editUsername,
  setEditUsername,
  editBirthDate,
  setEditBirthDate,
  formatBirthDate,
  editBio,
  setEditBio
}: EditProfileViewProps) => (
  <div className="flex flex-col h-[100dvh] bg-[#f5f5f7] dark:bg-[#161618] font-sans overflow-y-auto">
    <header className="flex items-center justify-between px-5 pt-12 pb-5 sticky top-0 z-20 bg-[#f5f5f7]/85 dark:bg-[#161618]/85 backdrop-blur-2xl">
      <button
        onClick={onBack}
        className="w-10 h-10 rounded-full bg-white dark:bg-[#222224] flex items-center justify-center text-[#1d1d1f] dark:text-[#f5f5f7] shadow-sm active:scale-95 transition-transform"
      >
        <ArrowLeft size={22} />
      </button>

      <h1 className="text-[20px] font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
        {t.account}
      </h1>

      <button
        onClick={handleSaveProfile}
        disabled={isSaving}
        className="h-10 px-4 rounded-full bg-[#1d1d1f] dark:bg-[#f5f5f7] text-white dark:text-[#1d1d1f] font-medium text-[14px] active:scale-95 transition-transform"
      >
        {isSaving ? (
          <Loader2 size={18} className="animate-spin" />
        ) : (
          t.save
        )}
      </button>
    </header>

    <main className="w-full max-w-xl mx-auto px-5 pb-12">
      <section className="relative overflow-hidden rounded-[30px] bg-[#1d1d1f] dark:bg-[#222224] p-6 mb-6 shadow-[0_10px_30px_rgba(0,0,0,0.12)]">
        <div className="absolute -right-16 -top-16 w-48 h-48 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -left-10 -bottom-20 w-40 h-40 rounded-full bg-white/5 blur-2xl" />

        <div className="relative flex items-center gap-5">
          <div className="relative w-[92px] h-[92px]">
            <button
              type="button"
              aria-label="Изменить фото профиля"
              className="relative w-[92px] h-[92px] rounded-full overflow-hidden bg-[#3b3b40] flex items-center justify-center border-2 border-white/20 cursor-pointer"
              onClick={() => fileInputRef.current?.click()}
            >
              {editAvatar && editAvatar.length > 5 ? (
                <img
                  src={editAvatar}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-[34px] font-semibold text-white">
                  {editName.charAt(0).toUpperCase() || 'U'}
                </span>
              )}

              {isUploading && (
                <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                  <Loader2
                    size={24}
                    className="text-white animate-spin"
                  />
                </div>
              )}
            </button>

            <button
              type="button"
              aria-label="Изменить фото профиля"
              onClick={() => fileInputRef.current?.click()}
              className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-white flex items-center justify-center shadow-md active:scale-95 transition-transform"
            >
              <Camera size={14} className="text-[#1d1d1f]" />
            </button>
          </div>

          <div className="relative min-w-0">
            <h2 className="text-[21px] font-semibold text-white truncate">
              {editName || 'Пользователь'}
            </h2>

            <p className="text-[14px] text-white/60 truncate mt-1">
              {editUsername || '@username'}
            </p>

            <p className="text-[12px] text-white/40 mt-3">
              Нажмите на фото, чтобы изменить
            </p>
          </div>
        </div>

        <input
          type="file"
          accept="image/*"
          className="hidden"
          ref={fileInputRef}
          onChange={handleAvatarUpload}
        />
      </section>

      <section className="mb-5">
        <h3 className="px-1 mb-2 text-[12px] font-bold uppercase tracking-wider text-[#86868b] dark:text-[#98989d]">
          Личная информация
        </h3>

        <div className="rounded-[24px] overflow-hidden bg-white dark:bg-[#222224] border border-black/5 dark:border-white/5 shadow-[0_3px_18px_rgba(0,0,0,0.04)]">
          <div className="px-5 py-4 border-b border-black/5 dark:border-white/5">
            <label className="block text-[12px] text-[#86868b] dark:text-[#98989d] mb-1">
              {t.name}
            </label>

            <input
              type="text"
              value={editName}
              onChange={e => setEditName(e.target.value)}
              className="w-full bg-transparent text-[17px] font-medium text-[#1d1d1f] dark:text-[#f5f5f7] outline-none"
            />
          </div>

          <div className="px-5 py-4 border-b border-black/5 dark:border-white/5">
            <label className="block text-[12px] text-[#86868b] dark:text-[#98989d] mb-1">
              {t.username}
            </label>

            <input
              type="text"
              value={editUsername}
              onChange={e => setEditUsername(e.target.value)}
              className="w-full bg-transparent text-[17px] font-medium text-[#1d1d1f] dark:text-[#f5f5f7] outline-none"
            />
          </div>

          <div className="px-5 py-4 border-b border-black/5 dark:border-white/5">
            <label className="block text-[12px] text-[#86868b] dark:text-[#98989d] mb-1">
              {t.birthday}
            </label>

            <div className="relative">
              <div className="w-full bg-transparent text-[17px] font-medium text-[#1d1d1f] dark:text-[#f5f5f7]">
                {formatBirthDate(editBirthDate)}
              </div>

              <input
                type="date"
                value={editBirthDate}
                onChange={e => setEditBirthDate(e.target.value)}
                className="absolute inset-0 w-full opacity-0 cursor-pointer [color-scheme:light] dark:[color-scheme:dark]"
              />
            </div>
          </div>

          <div className="px-5 py-4">
            <label className="block text-[12px] text-[#86868b] dark:text-[#98989d] mb-2">
              {t.bio}
            </label>

            <textarea
              rows={4}
              value={editBio}
              onChange={e => setEditBio(e.target.value)}
              placeholder="Расскажите немного о себе..."
              className="w-full bg-transparent text-[16px] leading-relaxed text-[#1d1d1f] dark:text-[#f5f5f7] outline-none resize-none placeholder:text-[#b0b0b5] dark:placeholder:text-[#66666b]"
            />
          </div>
        </div>
      </section>

      <div className="rounded-[20px] bg-[#e9e9ee] dark:bg-[#222224] px-4 py-3 text-[13px] leading-relaxed text-[#86868b] dark:text-[#98989d]">
        Изменения профиля будут применены после нажатия кнопки «{t.save}».
      </div>
    </main>
  </div>
);
