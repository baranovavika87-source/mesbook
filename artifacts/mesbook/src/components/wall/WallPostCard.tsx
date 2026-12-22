import type React from 'react';
import { Link } from 'wouter';
import { MessageCircle, ChevronRight } from 'lucide-react';
import { parseContent, declOfNum } from './wallUtils';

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
  const timeStr = post.createdAt ? new Date(post.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';

  return (
    <div className="w-full relative mb-5 z-10 animate-in slide-in-from-bottom-4 fade-in duration-300 ease-out">
      <div
        className="w-full bg-white dark:bg-[#222224] rounded-[22px] shadow-[0_2px_15px_rgba(0,0,0,0.03)] dark:shadow-none border border-black/5 dark:border-white/5 flex flex-col cursor-pointer overflow-hidden"
      >
        <div className="px-4 py-2.5 bg-white dark:bg-[#222224] flex items-center">
          <Link href={`/chat/${post.chatId}`}>
            <a className="font-medium text-[13px] text-[#1d1d1f] dark:text-[#f5f5f7] tracking-tight hover:opacity-80 transition-opacity truncate">
              {post.channelName}
            </a>
          </Link>
        </div>

        {hasMedia && (
          <div
            className={`relative w-full overflow-hidden ${mediaUrls.length > 1 ? 'grid gap-[2px] bg-black/5 dark:bg-white/5' : 'flex justify-center bg-transparent'} ${mediaUrls.length >= 5 ? 'grid-cols-3' : mediaUrls.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}
            onClick={(e) => {
              e.stopPropagation();
              if (mediaUrls.length > 1) {
                openImageGallery(mediaUrls, 0);
              }
            }}
          >
            {mediaUrls.map((url: string, idx: number) => {
              const isSingle = mediaUrls.length === 1;
              const itemClass = isSingle ? 'relative w-full flex justify-center' : `relative bg-[#e5e5ea] dark:bg-[#333336] ${mediaUrls.length === 3 && idx === 0 ? 'col-span-2 aspect-[2/1]' : 'aspect-square'}`;
              const imgClass = isSingle ? 'w-full h-auto max-h-[420px] object-cover' : 'absolute inset-0 w-full h-full object-cover';
              return (
                <div
                  key={idx}
                  className={itemClass}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isSingle) {
                      setFullScreenImage(url);
                    }
                  }}
                >
                  {isVideo || url.match(/\.(mp4|webm|mov)$/i) || url.includes('/video/upload/') ? (
                    <video src={url} controls className={imgClass} onClick={(e) => e.stopPropagation()} />
                  ) : (
                    <img
                      src={url}
                      loading="lazy"
                      decoding="async"
                      className={`${imgClass} cursor-pointer`}
                      style={{ WebkitTouchCallout: 'none', userSelect: 'none' }}
                      onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); openGlobalMenu(e, post, 'post'); }}
                      onError={(e) => { e.currentTarget.src = 'https://placehold.co/300x400/1c1c1e/ffffff?text=Image+Not+Found'; }}
                    />
                  )}
                </div>
              );
            })}
          </div>
        )}

        {hasText && (
          <div className="px-3.5 pt-2.5 pb-0.5" onClick={(e) => openGlobalMenu(e, post, 'post')}>
            {quotedText && (
              <div className="mb-1.5 pl-2.5 border-l-[2px] text-[12px] font-medium opacity-80 truncate border-black/10 dark:border-white/10 text-[#1d1d1f] dark:text-[#f5f5f7]">{quotedText}</div>
            )}
            <div className="text-[14px] leading-[1.35] break-words whitespace-pre-wrap text-[#1d1d1f] dark:text-[#f5f5f7]">
              {text}
            </div>
          </div>
        )}

        <div className="px-3.5 pt-2 pb-2.5 flex flex-wrap items-end gap-1.5">
          {pReactionsKeys.map(key => {
            const rData = post.reactions[key];
            const count = typeof rData === 'number' ? rData : (rData?.count || 1);
            const isSelected = post.myReaction === key;

            return (
              <button
                key={key}
                onClick={(e) => { e.stopPropagation(); toggleReaction(post.id, key); }}
                className={`flex items-center justify-center gap-1.5 h-[28px] px-3 rounded-full transition-all active:scale-90 ${
                  isSelected
                    ? 'bg-[#1d1d1f] text-[#f5f5f7] dark:bg-[#f5f5f7] dark:text-[#1d1d1f] shadow-sm'
                    : 'bg-black/[0.06] dark:bg-white/[0.08] text-[#1d1d1f] dark:text-[#f5f5f7] hover:bg-black/[0.1] dark:hover:bg-white/[0.12]'
                }`}
              >
                <span className="text-[14px] leading-none flex items-center justify-center">{key}</span>
                <span className={`text-[12px] font-semibold leading-none flex items-center justify-center ${
                  isSelected ? 'text-[#f5f5f7] dark:text-[#1d1d1f]' : 'text-[#1d1d1f]/80 dark:text-[#f5f5f7]/80'
                }`}>
                  {count}
                </span>
              </button>
            );
          })}
          <span className="ml-auto text-[11px] font-medium text-[#86868b] dark:text-[#98989d] leading-none pt-1 select-none">
            {timeStr}
          </span>
        </div>

        <button onClick={(e) => { e.stopPropagation(); setActiveThread(post); loadComments(post.chatId, post.id); }} className="w-full flex items-center justify-between px-3.5 py-2.5 border-t border-black/5 dark:border-white/5 bg-black/[0.02] dark:bg-white/[0.02] transition-colors hover:bg-black/[0.04] dark:hover:bg-white/[0.04]">
          <div className="flex gap-2 items-center">
            <MessageCircle size={15} className="text-[#86868b] dark:text-[#98989d]" />
            <span className="text-[12px] font-medium text-[#86868b] dark:text-[#98989d]">
              {post.commentsCount > 0 ? `${post.commentsCount} ${declOfNum(post.commentsCount, t.commentsCount, lang)}` : t.comments}
            </span>
          </div>
          <ChevronRight size={15} className="text-[#86868b] dark:text-[#98989d]" />
        </button>
      </div>
    </div>
  );
};
