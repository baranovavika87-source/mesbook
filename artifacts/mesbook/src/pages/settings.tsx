import type React from 'react';
import { useState, useRef, useEffect } from 'react';
import { Link } from 'wouter';
import {
  ArrowLeft,
  User,
  Lock,
  Bell,
  Globe,
  Image as ImageIcon,
  SlidersHorizontal
} from 'lucide-react';
import { translations } from '../components/settings/settingsTranslations';
import { SettingItem } from '../components/settings/SettingItem';
import { LanguageView } from '../components/settings/LanguageView';
import { EditProfileView } from '../components/settings/EditProfileView';
import { ChatSettingsView } from '../components/settings/ChatSettingsView';
import { AdditionalSettingsView } from '../components/settings/AdditionalSettingsView';

type ViewState = 'main' | 'edit' | 'privacy' | 'language' | 'chat_settings' | 'additional';

export default function SettingsPage() {
  const [currentUser, setCurrentUser] = useState<any>(() => {
    try {
      return JSON.parse(localStorage.getItem('mesbook_user') || '{}');
    } catch (e) {
      return {};
    }
  });

  const [lang, setLang] = useState<'ru' | 'en'>(
    (localStorage.getItem('mesbook_lang') as 'ru' | 'en') || 'ru'
  );

  const t = translations[lang] || translations.ru;
  const [activeView, setActiveView] = useState<ViewState>('main');

  const [editName, setEditName] = useState(currentUser?.displayName || '');
  const [editUsername, setEditUsername] = useState(currentUser?.username || '');
  const [editBio, setEditBio] = useState(currentUser?.bio || '');
  const [editBirthDate, setEditBirthDate] = useState(currentUser?.birthDate || '');
  const [editPassword, setEditPassword] = useState('');
  const [editAvatar, setEditAvatar] = useState(currentUser?.avatarUrl || '');

  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [theme, setTheme] = useState(
    localStorage.getItem('mesbook_theme') || 'light'
  );

  const [textSize, setTextSize] = useState(
    Number(localStorage.getItem('mesbook_text_size')) || 16
  );

  const [wallpaper, setWallpaper] = useState(
    localStorage.getItem('mesbook_wallpaper') || ''
  );

  const [messageRadius, setMessageRadius] = useState(
    Number(localStorage.getItem('mesbook_message_radius')) || 18
  );

  const [showWallTab, setShowWallTab] = useState(
    localStorage.getItem('mesbook_show_wall_tab') === 'true'
  );

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const formatBirthDate = (date: string) => {
    if (!date) {
      return lang === 'ru' ? 'Выберите дату' : 'Select date';
    }

    const parsedDate = new Date(`${date}T00:00:00`);

    if (Number.isNaN(parsedDate.getTime())) {
      return date;
    }

    return parsedDate.toLocaleDateString(
      lang === 'ru' ? 'ru-RU' : 'en-US',
      {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }
    );
  };

  const handleSaveChatSettings = () => {
    localStorage.setItem('mesbook_theme', theme);
    localStorage.setItem('mesbook_text_size', textSize.toString());
    localStorage.setItem('mesbook_wallpaper', wallpaper);
    localStorage.setItem('mesbook_message_radius', messageRadius.toString());
    setActiveView('main');
  };

  const cancelChatSettings = () => {
    const savedTheme = localStorage.getItem('mesbook_theme') || 'light';

    setTheme(savedTheme);
    setTextSize(Number(localStorage.getItem('mesbook_text_size')) || 16);
    setWallpaper(localStorage.getItem('mesbook_wallpaper') || '');
    setMessageRadius(
      Number(localStorage.getItem('mesbook_message_radius')) || 18
    );

    setActiveView('main');
  };

  const selectLanguage = (newLang: 'ru' | 'en') => {
    localStorage.setItem('mesbook_lang', newLang);
    setLang(newLang);
    window.location.reload();
  };

  const handleAvatarUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', 'mesogram-cloud');

    try {
      const res = await fetch(
        'https://api.cloudinary.com/v1_1/wrwmuyjl/auto/upload',
        {
          method: 'POST',
          body: formData
        }
      );

      const data = await res.json();

      if (data.secure_url) {
        setEditAvatar(data.secure_url);
      }
    } catch (err) {}

    setIsUploading(false);
  };

  const handleSaveProfile = async () => {
    setIsSaving(true);

    try {
      const bodyParams: any = {
        displayName: editName,
        username: editUsername,
        bio: editBio,
        birthDate: editBirthDate,
        avatarUrl: editAvatar
      };

      if (editPassword.trim() !== '') {
        bodyParams.password = editPassword.trim();
      }

      const res = await fetch('/api/me', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + currentUser.id
        },
        body: JSON.stringify(bodyParams)
      });

      if (res.ok) {
        const updatedUser = await res.json();

        localStorage.setItem(
          'mesbook_user',
          JSON.stringify(updatedUser)
        );

        setCurrentUser(updatedUser);

        try {
          let accs = JSON.parse(
            localStorage.getItem('mesbook_accounts') || '[]'
          );

          accs = accs.map((a: any) =>
            String(a.id) === String(updatedUser.id)
              ? updatedUser
              : a
          );

          localStorage.setItem(
            'mesbook_accounts',
            JSON.stringify(accs)
          );
        } catch (e) {}

        setEditPassword('');
        setActiveView('main');
      }
    } catch (e) {}

    setIsSaving(false);
  };

  if (activeView === 'edit') {
    return (
      <EditProfileView
        t={t}
        onBack={() => setActiveView('main')}
        handleSaveProfile={handleSaveProfile}
        isSaving={isSaving}
        isUploading={isUploading}
        fileInputRef={fileInputRef}
        handleAvatarUpload={handleAvatarUpload}
        editAvatar={editAvatar}
        editName={editName}
        setEditName={setEditName}
        editUsername={editUsername}
        setEditUsername={setEditUsername}
        editBirthDate={editBirthDate}
        setEditBirthDate={setEditBirthDate}
        formatBirthDate={formatBirthDate}
        editBio={editBio}
        setEditBio={setEditBio}
      />
    );
  }

  if (activeView === 'language') {
    return (
      <LanguageView
        t={t}
        lang={lang}
        onBack={() => setActiveView('main')}
        selectLanguage={selectLanguage}
      />
    );
  }

  if (activeView === 'chat_settings') {
    return (
      <ChatSettingsView
        t={t}
        cancelChatSettings={cancelChatSettings}
        handleSaveChatSettings={handleSaveChatSettings}
        wallpaper={wallpaper}
        theme={theme}
        setTheme={setTheme}
        textSize={textSize}
        setTextSize={setTextSize}
        messageRadius={messageRadius}
        setMessageRadius={setMessageRadius}
      />
    );
  }

  if (activeView === 'additional') {
    return (
      <AdditionalSettingsView
        t={t}
        onBack={() => setActiveView('main')}
        showWallTab={showWallTab}
        setShowWallTab={setShowWallTab}
      />
    );
  }

  return (
    <div className="flex flex-col h-[100dvh] bg-[#f5f5f7] dark:bg-[#161618] transition-colors duration-300 font-sans selection:bg-[#1d1d1f]/20 dark:selection:bg-[#f5f5f7]/20 animate-in slide-in-from-right-8 fade-in duration-300 ease-out">
      <header className="flex items-center gap-6 px-4 pt-12 pb-4 sticky top-0 bg-[#f5f5f7]/80 dark:bg-[#161618]/80 backdrop-blur-xl z-10">
        <Link href="/">
          <a className="text-[#1d1d1f] dark:text-[#f5f5f7] transition-transform active:scale-95">
            <ArrowLeft size={26} strokeWidth={2} />
          </a>
        </Link>

        <h1 className="text-[22px] font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] tracking-tight">
          {t.settings}
        </h1>
      </header>

      <main className="flex-1 overflow-y-auto pb-10">
        <div className="flex flex-col items-center pt-2 pb-6">
          <div className="w-[100px] h-[100px] rounded-full overflow-hidden bg-[#e5e5ea] dark:bg-[#333336] border border-black/5 dark:border-white/5 mb-3 shadow-sm flex items-center justify-center">
            {currentUser?.avatarUrl ? (
              <img
                src={currentUser.avatarUrl}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-[32px] font-medium text-[#1d1d1f] dark:text-[#f5f5f7]">
                {currentUser?.displayName?.charAt(0).toUpperCase() || 'U'}
              </span>
            )}
          </div>

          <h2 className="text-[20px] font-bold text-[#1d1d1f] dark:text-[#f5f5f7] tracking-tight">
            {currentUser?.displayName || 'Пользователь'}
          </h2>

          <p className="text-[15px] text-[#86868b] dark:text-[#98989d] mt-0.5">
            {currentUser?.username || '@username'}
          </p>
        </div>

        <div className="px-4 flex flex-col gap-4 max-w-2xl mx-auto w-full">
          <div className="bg-white dark:bg-[#222224] rounded-[24px] shadow-[0_2px_15px_rgba(0,0,0,0.03)] dark:shadow-none border border-black/5 dark:border-white/5 overflow-hidden flex flex-col">
            <SettingItem
              icon={<User size={20} strokeWidth={2.5} />}
              title={t.account}
              subtitle={t.accountSub}
              onClick={() => setActiveView('edit')}
              hasBorder={true}
            />

            <SettingItem
              icon={<ImageIcon size={20} strokeWidth={2.5} />}
              title={t.chatSettings}
              subtitle={t.chatSettingsSub}
              onClick={() => setActiveView('chat_settings')}
              hasBorder={true}
            />

            <SettingItem
              icon={<Lock size={20} strokeWidth={2.5} />}
              title={t.privacy}
              subtitle={t.privacySub}
              onClick={() => setActiveView('privacy')}
              hasBorder={true}
            />

            <SettingItem
              icon={<Bell size={20} strokeWidth={2.5} />}
              title={t.notifications}
              subtitle={t.notificationsSub}
              hasBorder={true}
            />

            <SettingItem
              icon={<Globe size={20} strokeWidth={2.5} />}
              title={t.language}
              subtitle={lang === 'ru' ? t.russian : t.english}
              onClick={() => setActiveView('language')}
              hasBorder={true}
            />

            <SettingItem
              icon={<SlidersHorizontal size={20} strokeWidth={2.5} />}
              title={t.additionalSettings}
              subtitle={t.additionalSettingsSub}
              onClick={() => setActiveView('additional')}
              hasBorder={false}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
