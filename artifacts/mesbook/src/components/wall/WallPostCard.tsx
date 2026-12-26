import type React from 'react';
import { useState } from 'react';
import { Link } from 'wouter';
import { MessageCircle, MoreHorizontal } from 'lucide-react';
import { parseContent } from './wallUtils';

interface WallPostCardProps {
  post: any;
  lang: 'ru' | 'en';
  t: any;
  openImageGallery: (urls: string[], currentIndex?: number) => void;
  setFullScreenImage: (url: string | null) => void;
  openGlobalMenu: (e: React.MouseEvent | React.TouchEvent, item: any, type: 'post' | 'comment') => void;
  toggleReaction: (id: number, reaction: string, isComment?: boolean) => void;
  setActiveThread: (post: any) => void;
  loadComments: (chatId: number, messageId: number) => void;
}

const formatPostTime = (rawDate: any, lang: 'ru' | 'en') => {
  if (!rawDate) return '';
  const d = new Date(rawDate);
  if (isNaN(d.getTime())) return '';
  const now = new Date();
  const isToday =
    d.getDate() === now.getDate() &&
    d.getMonth() === now.getMonth() &&
    d.getFullYear() === now.getFullYear();
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (isToday) return time;
  const date = d.toLocaleDateString(lang === 'ru' ? 'ru-RU' : 'en-US', {
    day: 'numeric',
    month: 'short'
  });
  return `${date} · ${time}`;
};

export const WallPostCard = ({
  post,
  lang,
  t,
  openImageGallery,
  setFullScreenImage,
  openGlobalMenu,
  toggleReaction,
  setActiveThread,
  loadComments
}: WallPostCardProps) => {
  const { text, quotedText, mediaUrls, hasMedia, hasText, isVideo } = parseContent(post.content);
  const pReactionsKeys = post.reactions ? Object.keys(post.reactions) : [];
  const timeStr = formatPostTime(post.createdAt, lang);
  const channelAvatar = post.channelAvatar || post.avatarUrl || post.senderAvatar || '';
  const channelInitial = (post.channelName || 'M').charAt(0).toUpperCase();

  const [activeSlide, setActiveSlide] = useState(0);

  const handleCarouselScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    if (!el.clientWidth) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    if (idx !== activeSlide) setActiveSlide(idx);
  };

  return (
    <article className="w-full relative z-10 animate-in fade-in slide-in-from-bottom-3 duration-300 ease-out">
      <div className="w-full bg-white dark:bg-[#222224] rounded-[28px] shadow-[0_6px_26px_rgba(0,0,0,0.04)] dark:shadow-none border border-black/[0.06] dark:border-white/[0.06] flex flex-col overflow-hidden transition-transform duration-300">
        {/* ШАПКА ПОСТА */}
        <div className="px-4 pt-3.5 pb-2.5 flex items-center justify-between gap-3">
          <Link href={`/chat/${post.chatId}`}>
            <a className="flex items-center gap-3 min-w-0 group">
              <div className="w-[38px] h-[38px] rounded-full bg-[#e5e5ea] dark:bg-[#333336] flex items-center justify-center overflow-hidden shrink-0 border border-black/5 dark:border-white/5">
                {channelAvatar && channelAvatar.length > 5 ? (
                  <img
                    src={channelAvatar}
                    alt={post.channelName}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <span className="text-[15px] font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
                    {channelInitial}
                  </span>
                )}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-semibold text-[15px] text-[#1d1d1f] dark:text-[#f5f5f7] tracking-tight truncate leading-snug group-active:opacity-70 transition-opacity">
                  {post.channelName}
                </span>
                {timeStr && (
                  <span className="text-[12px] font-medium text-[#86868b] dark:text-[#98989d] leading-tight">
                    {timeStr}
                  </span>
                )}
              </div>
            </a>
          </Link>

          <button
            type="button"
            onClick={(e) => openGlobalMenu(e, post, 'post')}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#86868b] dark:text-[#98989d] hover:bg-black/5 dark:hover:bg-white/5 active:scale-90 transition-all shrink-0"
            aria-label="Меню"
          >
            <MoreHorizontal size={18} />
          </button>
        </div>

        {/* МЕДИА: ОДИНОЧНОЕ ИЛИ ВОЗДУШНАЯ СВАЙП-КАРУСЕЛЬ */}
        {hasMedia && (
          <div className="px-2.5 pb-1">
            {mediaUrls.length === 1 ? (
              <div
                className="relative w-full rounded-[20px] overflow-hidden bg-[#f5f5f7] dark:bg-[#161618] border border-black/[0.04] dark:border-white/[0.05]"
                onClick={(e) => {
                  e.stopPropagation();
                  if (!isVideo && !mediaUrls[0].match(/\.(mp4|webm|mov)$/i) && !mediaUrls[0].includes('/video/upload/')) {
                    setFullScreenImage(mediaUrls[0]);
                  }
                }}
              >
                {isVideo || mediaUrls[0].match(/\.(mp4|webm|mov)$/i) || mediaUrls[0].includes('/video/upload/') ? (
                  <video
                    src={mediaUrls[0]}
                    controls
                    className="w-full max-h-[460px] object-cover block"
                    onClick={(e) => e.stopPropagation()}
                  />
                ) : (
                  <img
                    src={mediaUrls[0]}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-auto max-h-[460px] object-cover block cursor-pointer"
                    style={{ WebkitTouchCallout: 'none', userSelect: 'none' }}
                    onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); openGlobalMenu(e, post, 'post'); }}
                    onError={(e) => { e.currentTarget.src = 'https://placehold.co/600x400/1c1c1e/ffffff?text=Image+Not+Found'; }}
                  />
                )}
              </div>
            ) : (
              <div className="relative rounded-[20px] overflow-hidden bg-[#f5f5f7] dark:bg-[#161618] border border-black/[0.04] dark:border-white/[0.05]">
                <div
                  onScroll={handleCarouselScroll}
                  className="flex overflow-x-auto snap-x snap-mandatory scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                  {mediaUrls.map((url: string, idx: number) => {
                    const isVid = url.match(/\.(mp4|webm|mov)$/i) || url.includes('/video/upload/');
                    return (
                      <div
                        key={idx}
                        className="w-full shrink-0 snap-center snap-always relative aspect-[4/3] max-h-[420px] bg-[#e5e5ea] dark:bg-[#1c1c1e]"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!isVid) openImageGallery(mediaUrls, idx);
                        }}
                      >
                        {isVid ? (
                          <video src={url} controls className="w-full h-full object-cover" onClick={(e) => e.stopPropagation()} />
                        ) : (
                          <img
                            src={url}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover cursor-pointer"
                            style={{ WebkitTouchCallout: 'none', userSelect: 'none' }}
                            onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); openGlobalMenu(e, post, 'post'); }}
                            onError={(e) => { e.currentTarget.src = 'https://placehold.co/600x400/1c1c1e/ffffff?text=Image+Not+Found'; }}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* ПЛАВАЮЩИЙ СЧЁТЧИК И ТОЧКИ КАРУСЕЛИ */}
                <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/50 backdrop-blur-md text-white text-[11px] font-semibold tracking-tight pointer-events-none">
                  {activeSlide + 1} / {mediaUrls.length}
                </div>
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-black/35 backdrop-blur-md pointer-events-none">
                  {mediaUrls.map((_: string, idx: number) => (
                    <span
                      key={idx}
                      className={`h-[5px] rounded-full transition-all duration-300 ${
                        idx === activeSlide ? 'w-4 bg-white' : 'w-[5px] bg-white/45'
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ТЕКСТ ПОСТА */}
        {hasText && (
          <div className="px-4 pt-2.5 pb-1 cursor-pointer" onClick={(e) => openGlobalMenu(e, post, 'post')}>
            {quotedText && (
              <div className="mb-2 px-3 py-1.5 rounded-[12px] bg-black/[0.04] dark:bg-white/[0.06] border-l-[3px] border-[#1d1d1f] dark:border-[#f5f5f7] text-[13px] font-medium text-[#86868b] dark:text-[#98989d] truncate">
                {quotedText}
              </div>
            )}
            <div className="text-[15px] leading-[1.45] break-words whitespace-pre-wrap text-[#1d1d1f] dark:text-[#f5f5f7]">
              {text}
            </div>
          </div>
        )}

        {/* НИЖНЯЯ ПАНЕЛЬ: РЕАКЦИИ + ПИЛЮЛЯ КОММЕНТАРИЕВ */}
        <div className="px-3.5 pt-2.5 pb-3.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {pReactionsKeys.map(key => {
              const rData = post.reactions[key];
              const count = typeof rData === 'number' ? rData : (rData?.count || 1);
              const isSelected = post.myReaction === key;

              return (
                <button
                  key={key}
                  type="button"
                  onClick={(e) => { e.stopPropagation(); toggleReaction(post.id, key); }}
                  className={`flex items-center justify-center gap-1.5 h-[30px] px-3 rounded-full transition-all active:scale-90 ${
                    isSelected
                      ? 'bg-[#1d1d1f] text-[#f5f5f7] dark:bg-[#f5f5f7] dark:text-[#1d1d1f] shadow-sm'
                      : 'bg-black/[0.05] dark:bg-white/[0.07] text-[#1d1d1f] dark:text-[#f5f5f7] hover:bg-black/[0.09] dark:hover:bg-white/[0.11]'
                  }`}
                >
                  <span className="text-[14px] leading-none">{key}</span>
                  <span className={`text-[12px] font-semibold leading-none ${
                    isSelected ? 'text-[#f5f5f7] dark:text-[#1d1d1f]' : 'text-[#1d1d1f]/80 dark:text-[#f5f5f7]/80'
                  }`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setActiveThread(post); loadComments(post.chatId, post.id); }}
            className="ml-auto flex items-center gap-1.5 h-[30px] px-3.5 rounded-full bg-black/[0.05] dark:bg-white/[0.07] hover:bg-black/[0.09] dark:hover:bg-white/[0.11] text-[#1d1d1f] dark:text-[#f5f5f7] active:scale-95 transition-all"
          >
            <MessageCircle size={14} strokeWidth={2.2} className="text-[#86868b] dark:text-[#98989d]" />
            <span className="text-[12px] font-semibold tracking-tight">
              {post.commentsCount > 0 ? post.commentsCount : t.comments}
            </span>
          </button>
        </div>
      </div>
    </article>
  );
};
