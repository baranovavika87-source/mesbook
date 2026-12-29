import type React from 'react';
import { memo, useMemo } from 'react';
import {
  Check,
  Clock,
  Forward,
  Reply,
  File as FileIcon,
  MessageCircle,
  ChevronRight
} from 'lucide-react';
import { parseContent, isMsgRead, declOfNum } from './chatUtils';
import { VoicePlayer } from './VoicePlayer';
import { VideoNotePlayer } from './VideoNotePlayer';

interface MessageBubbleProps {
  msg: any;
  showDate: boolean;
  dateStr: string;
  currentUserId: any;
  displayName: string;
  isChannel: boolean;
  isGroup: boolean;
  isSavedChat: boolean;
  textSize: number;
  lang: 'ru' | 'en';
  t: any;
  isHighlighted: boolean;
  isContextSelected: boolean;
  swipeOffset: number;
  isSwiping: boolean;
  isExpandedVideo: boolean;
  uploadProgress: number;
  onToggleExpandVideo: (msgId: number, expanded: boolean) => void;
  onCancelUpload: (msgId: number) => void;
  onOpenMenu: (e: React.MouseEvent | React.TouchEvent, msg: any) => void;
  onSwipeStart: (e: React.TouchEvent, msg: any) => void;
  onSwipeMove: (e: React.TouchEvent) => void;
  onSwipeEnd: () => void;
  onQuoteClick: (msgId: number, quoteText: string) => void;
  onOpenLightbox: (url: string) => void;
  onTouchStartPhoto: (e: React.TouchEvent | React.MouseEvent, msg: any) => void;
  onClearPhotoTimer: () => void;
  onToggleReaction: (msgId: number, key: string) => void;
  getReactionUsers: (msg: any, key: string, rData: any) => { users: any[]; count: number };
  onOpenThread: (msg: any) => void;
}

const MessageBubbleComponent = ({
  msg,
  showDate,
  dateStr,
  currentUserId,
  displayName,
  isChannel,
  isGroup,
  isSavedChat,
  textSize,
  lang,
  t,
  isHighlighted,
  isContextSelected,
  swipeOffset,
  isSwiping,
  isExpandedVideo,
  uploadProgress,
  onToggleExpandVideo,
  onCancelUpload,
  onOpenMenu,
  onSwipeStart,
  onSwipeMove,
  onSwipeEnd,
  onQuoteClick,
  onOpenLightbox,
  onTouchStartPhoto,
  onClearPhotoTimer,
  onToggleReaction,
  getReactionUsers,
  onOpenThread
}: MessageBubbleProps) => {
  const isMe = String(msg.senderId) === String(currentUserId);
  const parsed = useMemo(() => parseContent(msg.content), [msg.content]);
  const {
    text,
    quotedText,
    replyAuthor,
    replyBody,
    forwardedFrom,
    mediaUrls,
    hasMedia,
    hasText,
    isVideo,
    voiceUrl,
    videoNoteUrl,
    fixedDuration,
    fileData
  } = parsed;

  const isVoiceLoading = voiceUrl === 'loading';
  const isVideoNoteLoading = videoNoteUrl === 'loading';
  const isOnlyVideoNote = Boolean(videoNoteUrl && !hasText && !hasMedia && !voiceUrl && !fileData);

  const timeStr = msg.createdAt
    ? new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '';
  const mReactionsKeys = msg.reactions ? Object.keys(msg.reactions) : [];
  const hasReactions = mReactionsKeys.length > 0;

  return (
    <div
      id={`msg-${msg.id}`}
      className={`meso-msg-row flex flex-col w-full mb-1.5 relative cursor-pointer ${
        isContextSelected ? 'z-[10000]' : isHighlighted ? 'z-30' : 'z-10'
      }`}
      onClick={(e) => onOpenMenu(e, msg)}
      onContextMenu={(e) => {
        e.preventDefault();
        onOpenMenu(e, msg);
      }}
      onTouchStart={(e) => onSwipeStart(e, msg)}
      onTouchMove={onSwipeMove}
      onTouchEnd={onSwipeEnd}
    >
      {showDate && (
        <div className="flex justify-center w-full my-3.5 relative z-0" onClick={(e) => e.stopPropagation()}>
          <span className="bg-black/35 text-white text-[11px] font-semibold px-3 py-1 rounded-full capitalize">
            {dateStr}
          </span>
        </div>
      )}

      <div
        className={`flex flex-col ${isOnlyVideoNote ? 'max-w-[92vw]' : 'max-w-[85%] sm:max-w-[420px]'} ${
          isChannel ? 'mr-auto' : isMe ? 'ml-auto items-end' : 'mr-auto items-start'
        } relative`}
        style={{
          transform: `translate3d(${swipeOffset}px, 0, 0)`,
          transition: isSwiping ? 'none' : 'transform 0.25s cubic-bezier(0.22, 1, 0.36, 1)'
        }}
      >
        {swipeOffset < -10 && (
          <div
            className="absolute -right-10 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/20 dark:bg-white/20 flex items-center justify-center text-[#1d1d1f] dark:text-[#f5f5f7]"
            style={{
              opacity: Math.min(1, Math.abs(swipeOffset) / 50),
              transform: `translateY(-50%) scale(${Math.min(1.1, Math.abs(swipeOffset) / 52)})`
            }}
          >
            <Reply size={16} />
          </div>
        )}

        {!isChannel && isGroup && !isMe && msg.senderName && !isOnlyVideoNote && (
          <span className="text-[13px] font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] ml-2 mb-1">
            {msg.senderName}
          </span>
        )}

        <div
          className={
            isOnlyVideoNote
              ? `relative flex flex-col cursor-pointer bg-transparent transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] rounded-full ${
                  isContextSelected
                    ? 'scale-[1.03]'
                    : isHighlighted
                    ? 'ring-[3px] ring-[#1d1d1f] dark:ring-white ring-offset-[4px] ring-offset-[#f5f5f7] dark:ring-offset-[#161618] scale-[1.06]'
                    : ''
                }`
              : `shadow-sm relative flex flex-col min-w-[72px] ${
                  hasMedia ? 'w-[75vw] max-w-[320px]' : 'w-fit max-w-full'
                } cursor-pointer overflow-hidden transition-[transform,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isChannel
                    ? 'bg-white dark:bg-[#222224] text-[#1d1d1f] dark:text-[#f5f5f7] rounded-[22px] rounded-tl-[6px] border border-black/5 dark:border-white/5'
                    : isMe
                    ? 'bg-[#1d1d1f] dark:bg-[#f5f5f7] text-[#f5f5f7] dark:text-[#1d1d1f] rounded-[18px] rounded-tr-[4px]'
                    : 'bg-white dark:bg-[#222224] text-[#1d1d1f] dark:text-[#f5f5f7] rounded-[18px] rounded-tl-[4px] border border-black/5 dark:border-white/5'
                } ${
                  isContextSelected
                    ? 'scale-[1.03] shadow-[0_14px_40px_rgba(0,0,0,0.35)]'
                    : isHighlighted
                    ? 'ring-[2.5px] ring-[#1d1d1f] dark:ring-white ring-offset-[3px] ring-offset-[#f5f5f7] dark:ring-offset-[#161618] shadow-[0_12px_34px_rgba(0,0,0,0.26)] dark:shadow-[0_12px_34px_rgba(255,255,255,0.22)] scale-[1.05]'
                    : ''
                }`
          }
          onClick={(e) => onOpenMenu(e, msg)}
        >
          {forwardedFrom && (
            <div
              className={`px-3 pt-2 pb-0.5 flex items-center gap-1.5 text-[12px] font-semibold ${
                isMe && !isChannel ? 'text-white/80 dark:text-black/75' : 'text-[#86868b] dark:text-[#98989d]'
              }`}
            >
              <Forward size={13} className="shrink-0" />
              <span className="truncate">
                {t.forwardedFrom} {forwardedFrom}
              </span>
            </div>
          )}

          {quotedText && !text && (
            <div
              className="px-2.5 pt-2 pb-1"
              onClick={(e) => {
                e.stopPropagation();
                onQuoteClick(msg.id, replyBody || quotedText);
              }}
            >
              <div
                className={`px-2.5 py-1.5 rounded-[10px] border-l-[3px] flex flex-col cursor-pointer hover:opacity-80 transition-opacity ${
                  isMe && !isChannel
                    ? 'bg-white/15 dark:bg-black/10 border-white dark:border-[#1d1d1f]'
                    : 'bg-black/[0.05] dark:bg-white/[0.08] border-[#1d1d1f] dark:border-[#f5f5f7]'
                }`}
              >
                <span className="text-[12px] font-semibold leading-tight truncate">{replyAuthor || displayName}</span>
                <span className="text-[12px] opacity-80 truncate leading-tight mt-0.5">{replyBody || quotedText}</span>
              </div>
            </div>
          )}

          {fileData && (
            <a
              href={fileData.url}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="flex items-center gap-3 px-3.5 py-2.5 min-w-[220px]"
            >
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                  isMe && !isChannel
                    ? 'bg-white text-[#1d1d1f] dark:bg-[#161618] dark:text-[#f5f5f7]'
                    : 'bg-[#1d1d1f] text-[#f5f5f7] dark:bg-[#f5f5f7] dark:text-[#1d1d1f]'
                }`}
              >
                <FileIcon size={18} />
              </div>
              <div className="flex flex-col flex-1 min-w-0">
                <span className="text-[14px] font-semibold truncate">{fileData.name}</span>
                <div className="flex items-center justify-between text-[11px] opacity-70 mt-0.5">
                  <span>{fileData.size}</span>
                  <span className="flex items-center gap-1 ml-2">
                    {timeStr}
                    {isMe &&
                      !isChannel &&
                      (msg.isSending ? (
                        <Clock size={10} strokeWidth={2.5} />
                      ) : (
                        <div className="flex -space-x-1">
                          <Check size={11} strokeWidth={2.5} />
                          {isMsgRead(msg, isSavedChat) ? <Check size={11} strokeWidth={2.5} /> : null}
                        </div>
                      ))}
                  </span>
                </div>
              </div>
            </a>
          )}

          {(videoNoteUrl || isVideoNoteLoading) && (
            <VideoNotePlayer
              msgId={msg.id}
              url={videoNoteUrl || 'loading'}
              isMe={isMe}
              isChannel={isChannel}
              isOnlyVideoNote={isOnlyVideoNote}
              timeStr={timeStr}
              readStatus={isMsgRead(msg, isSavedChat)}
              isSaved={isSavedChat}
              fixedDuration={fixedDuration}
              isSending={msg.isSending}
              isUploading={Boolean(msg.isUploadingMedia) || isVideoNoteLoading}
              uploadProgress={uploadProgress}
              isExpanded={isExpandedVideo}
              onToggleExpand={(exp) => onToggleExpandVideo(msg.id, exp)}
              onCancel={() => onCancelUpload(msg.id)}
            />
          )}

          {(voiceUrl || isVoiceLoading) && (
            <div className={`${hasText ? 'pb-1' : ''}`}>
              <VoicePlayer
                msgId={msg.id}
                url={voiceUrl || 'loading'}
                isMe={isMe && !isChannel}
                timeStr={timeStr}
                readStatus={isMsgRead(msg, isSavedChat)}
                isSaved={isSavedChat}
                fixedDuration={fixedDuration}
                isSending={msg.isSending}
                isUploading={Boolean(msg.isUploadingMedia) || isVoiceLoading}
                uploadProgress={uploadProgress}
                onCancel={() => onCancelUpload(msg.id)}
              />
            </div>
          )}

          {hasMedia && (
            <div
              className={`relative w-full overflow-hidden ${
                mediaUrls.length > 1 ? 'grid gap-[1px] bg-black/10 dark:bg-white/10' : 'flex justify-center bg-transparent'
              } ${mediaUrls.length >= 5 ? 'grid-cols-3' : mediaUrls.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}
            >
              {mediaUrls.map((url: string, idx: number) => {
                const isSingle = mediaUrls.length === 1;
                const itemClass = isSingle
                  ? 'relative w-full flex justify-center'
                  : `relative bg-[#e5e5ea] dark:bg-[#333336] ${
                      mediaUrls.length === 3 && idx === 0 ? 'col-span-2 aspect-[2/1]' : 'aspect-square'
                    }`;
                const imgClass = isSingle
                  ? 'w-full h-auto max-h-[440px] object-cover block'
                  : 'absolute inset-0 w-full h-full object-cover block';
                return (
                  <div key={idx} className={itemClass}>
                    {isVideo || url.match(/\.(mp4|webm|mov)$/i) || url.includes('/video/upload/') ? (
                      <video src={url} controls className={imgClass} onClick={(e) => e.stopPropagation()} />
                    ) : (
                      <img
                        src={url}
                        loading="lazy"
                        decoding="async"
                        className={imgClass}
                        style={{ WebkitTouchCallout: 'none', userSelect: 'none' }}
                        onTouchStart={(e) => onTouchStartPhoto(e, msg)}
                        onMouseDown={(e) => onTouchStartPhoto(e, msg)}
                        onTouchEnd={onClearPhotoTimer}
                        onTouchMove={onClearPhotoTimer}
                        onMouseUp={onClearPhotoTimer}
                        onMouseLeave={onClearPhotoTimer}
                        onClick={(e) => {
                          e.stopPropagation();
                          onClearPhotoTimer();
                          onOpenLightbox(url);
                        }}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          onOpenMenu(e, msg);
                        }}
                        onError={(e) => {
                          e.currentTarget.src = 'https://placehold.co/300x400/1c1c1e/ffffff?text=Image+Not+Found';
                        }}
                      />
                    )}
                  </div>
                );
              })}

              {!text && !voiceUrl && !videoNoteUrl && !hasReactions && (
                <div className="absolute bottom-1.5 right-1.5 bg-black/55 text-white px-2 py-0.5 rounded-full text-[10px] font-medium flex items-center gap-1 pointer-events-none">
                  {timeStr}
                  {isMe &&
                    !isChannel &&
                    (msg.isSending ? (
                      <Clock size={11} strokeWidth={2.5} className="animate-pulse ml-0.5" />
                    ) : (
                      <div className="flex -space-x-1 ml-0.5">
                        <Check size={11} strokeWidth={2.5} />
                        {isMsgRead(msg, isSavedChat) ? <Check size={11} strokeWidth={2.5} /> : null}
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}

          {text && (
            <div className={`px-3 pt-2 ${hasReactions ? 'pb-1' : 'pb-2'}`}>
              {quotedText && (
                <div
                  className={`mb-1.5 px-2.5 py-1.5 rounded-[10px] border-l-[3px] flex flex-col cursor-pointer hover:opacity-80 transition-opacity ${
                    isMe && !isChannel
                      ? 'bg-white/15 dark:bg-black/10 border-white dark:border-[#1d1d1f]'
                      : 'bg-black/[0.05] dark:bg-white/[0.08] border-[#1d1d1f] dark:border-[#f5f5f7]'
                  }`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onQuoteClick(msg.id, replyBody || quotedText);
                  }}
                >
                  <span className="text-[12px] font-semibold leading-tight truncate">{replyAuthor || displayName}</span>
                  <span className="text-[12px] opacity-80 truncate leading-tight mt-0.5">{replyBody || quotedText}</span>
                </div>
              )}
              <div className="leading-[1.35] break-words whitespace-pre-wrap" style={{ fontSize: `${textSize}px` }}>
                {text}
                {!voiceUrl && !videoNoteUrl && !hasReactions && (
                  <span
                    className={`float-right inline-flex items-center gap-1 text-[10px] ml-3 mt-1.5 pointer-events-none select-none relative top-[2px] ${
                      isMe && !isChannel ? 'opacity-65 text-current' : 'text-[#86868b] dark:text-[#98989d]'
                    }`}
                  >
                    {msg.isEdited && <span className="italic mr-0.5">{t.edited}</span>}
                    {timeStr}
                    {isMe &&
                      !isChannel &&
                      (msg.isSending ? (
                        <Clock size={11} strokeWidth={2.5} className="animate-pulse ml-0.5" />
                      ) : (
                        <div className="flex -space-x-1 ml-0.5">
                          <Check size={12} strokeWidth={2.5} />
                          {isMsgRead(msg, isSavedChat) ? <Check size={12} strokeWidth={2.5} /> : null}
                        </div>
                      ))}
                  </span>
                )}
                <div className="clear-both"></div>
              </div>
            </div>
          )}

          {hasReactions && !isOnlyVideoNote && (
            <div className="px-2.5 pt-1 pb-2 flex flex-wrap items-end gap-1.5">
              {mReactionsKeys.map((key) => {
                const rData = msg.reactions[key];
                const { users: rUsers, count } = getReactionUsers(msg, key, rData);
                const isSelected = msg.myReaction === key;

                return (
                  <button
                    key={key}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleReaction(msg.id, key);
                    }}
                    className={`flex items-center gap-1.5 h-[28px] pl-2.5 pr-1.5 rounded-full transition-transform active:scale-90 ${
                      isMe && !isChannel
                        ? isSelected
                          ? 'bg-white/25 dark:bg-black/20 text-[#f5f5f7] dark:text-[#1d1d1f]'
                          : 'bg-white/12 dark:bg-black/10 text-[#f5f5f7] dark:text-[#1d1d1f]'
                        : isSelected
                        ? 'bg-[#1d1d1f]/15 dark:bg-white/20 text-[#1d1d1f] dark:text-[#f5f5f7]'
                        : 'bg-black/[0.06] dark:bg-white/[0.08] text-[#1d1d1f] dark:text-[#f5f5f7]'
                    }`}
                  >
                    <span className="text-[14px] leading-none flex items-center justify-center">{key}</span>
                    {rUsers.length > 0 && count <= 3 ? (
                      <div className="flex items-center -space-x-1.5">
                        {rUsers.map((u, idx) => (
                          <div
                            key={idx}
                            className="w-[20px] h-[20px] rounded-full overflow-hidden shrink-0 flex items-center justify-center bg-[#e5e5ea] dark:bg-[#333336] text-[9px] font-bold text-[#1d1d1f] dark:text-[#f5f5f7] ring-1 ring-black/10 dark:ring-white/10"
                          >
                            {u.avatar && u.avatar.length > 5 ? (
                              <img src={u.avatar} className="w-full h-full object-cover" />
                            ) : (
                              (u.name || 'U').charAt(0).toUpperCase()
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <span className="text-[12px] font-semibold leading-none pr-1">{count}</span>
                    )}
                  </button>
                );
              })}

              {!voiceUrl && !videoNoteUrl && (
                <span
                  className={`ml-auto inline-flex items-center gap-1 text-[10px] pl-2 leading-none pb-0.5 pointer-events-none select-none ${
                    isMe && !isChannel ? 'opacity-65 text-current' : 'text-[#86868b] dark:text-[#98989d]'
                  }`}
                >
                  {msg.isEdited && <span className="italic mr-0.5">{t.edited}</span>}
                  {timeStr}
                  {isMe &&
                    !isChannel &&
                    (msg.isSending ? (
                      <Clock size={11} strokeWidth={2.5} className="animate-pulse ml-0.5" />
                    ) : (
                      <div className="flex -space-x-1 ml-0.5">
                        <Check size={12} strokeWidth={2.5} />
                        {isMsgRead(msg, isSavedChat) ? <Check size={12} strokeWidth={2.5} /> : null}
                      </div>
                    ))}
                </span>
              )}
            </div>
          )}

          {isChannel && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onOpenThread(msg);
              }}
              className="w-full flex items-center justify-between px-3.5 py-2.5 border-t border-black/5 dark:border-white/5 bg-black/[0.02] dark:bg-white/[0.02] hover:bg-black/[0.04]"
            >
              <div className="flex gap-2 items-center">
                <MessageCircle size={15} className="text-[#86868b] dark:text-[#98989d]" />
                <span className="text-[12px] font-medium text-[#86868b] dark:text-[#98989d]">
                  {(msg.commentsCount || 0) > 0
                    ? `${msg.commentsCount} ${declOfNum(msg.commentsCount || 0, t.commentsCount, lang)}`
                    : t.comments}
                </span>
              </div>
              <ChevronRight size={15} className="text-[#86868b] dark:text-[#98989d]" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export const MessageBubble = memo(
  MessageBubbleComponent,
  (prev, next) =>
    prev.msg === next.msg &&
    prev.showDate === next.showDate &&
    prev.isHighlighted === next.isHighlighted &&
    prev.isContextSelected === next.isContextSelected &&
    prev.swipeOffset === next.swipeOffset &&
    prev.isSwiping === next.isSwiping &&
    prev.isExpandedVideo === next.isExpandedVideo &&
    prev.uploadProgress === next.uploadProgress &&
    prev.textSize === next.textSize
);
