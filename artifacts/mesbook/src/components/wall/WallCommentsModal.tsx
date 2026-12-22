import type React from 'react';
import { ArrowLeft, X, Loader2, Paperclip, ChevronRight } from 'lucide-react';
import { parseContent } from './wallUtils';

interface WallCommentsModalProps {
  activeThread: any;
  setActiveThread: (v: any) => void;
  activeThreadContent: any;
  t: any;
  commentsScrollRef: any;
  threadComments: any[];
  setContextMenu: (v: any) => void;
  openImageGallery: (urls: string[], currentIndex?: number) => void;
  openGlobalMenu: (e: React.MouseEvent | React.TouchEvent, item: any, type: 'post' | 'comment') => void;
  toggleReaction: (id: number, reaction: string, isComment?: boolean) => void;
  commentReplyingTo: any;
  setCommentReplyingTo: (v: any) => void;
  handleSendComment: (e: React.FormEvent) => void;
  commentFileInputRef: any;
  handleCommentFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  isCommentUploading: boolean;
  commentContent: string;
  setCommentContent: (v: string) => void;
}

export const WallCommentsModal = ({
  activeThread,
  setActiveThread,
  activeThreadContent,
  t,
  commentsScrollRef,
  threadComments,
  setContextMenu,
  openImageGallery,
  openGlobalMenu,
  toggleReaction,
  commentReplyingTo,
  setCommentReplyingTo,
  handleSendComment,
  commentFileInputRef,
  handleCommentFileUpload,
  isCommentUploading,
  commentContent,
  setCommentContent
}: WallCommentsModalProps) => {
  if (!activeThread) return null;

  return (
    <div className="fixed inset-0 z-[80] bg-[#f5f5f7] dark:bg-[#161618] flex flex-col animate-in slide-in-from-bottom duration-300 ease-out" onClick={() => setContextMenu(null)}>
      <header className="flex items-center justify-between px-4 pt-12 pb-4 border-b border-black/5 dark:border-white/5 bg-[#f5f5f7]/80 dark:bg-[#161618]/80 backdrop-blur-xl z-10 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
        <div className="flex items-center gap-4">
          <button onClick={() => setActiveThread(null)} className="text-[#1d1d1f] dark:text-[#f5f5f7] transition-transform active:scale-95"><ArrowLeft size={26} strokeWidth={2} /></button>
          <h1 className="text-[18px] font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] tracking-tight">{t.comments}</h1>
        </div>
      </header>

      <div ref={commentsScrollRef} className="flex-1 overflow-y-auto p-4 flex flex-col gap-4 pb-10">
        <div className="bg-white dark:bg-[#222224] p-4 rounded-[20px] shadow-[0_2px_15px_rgba(0,0,0,0.03)] dark:shadow-none mb-2 border border-black/5 dark:border-white/5 flex flex-col">
          <span className="font-semibold text-[14px] text-[#86868b] dark:text-[#98989d] mb-1 block">{activeThread.channelName}</span>
          {activeThreadContent?.hasMedia && (
            <div className="flex gap-2 overflow-x-auto my-2">
              {activeThreadContent.mediaUrls.map((url: string) => (
                <img key={url} src={url} className="h-[80px] w-auto rounded-[8px] object-cover border border-black/5 dark:border-white/5 cursor-pointer" onClick={() => openImageGallery(activeThreadContent.mediaUrls, activeThreadContent.mediaUrls.indexOf(url))} />
              ))}
            </div>
          )}
          {activeThreadContent?.hasText && (
            <p className="text-[15px] text-[#1d1d1f] dark:text-[#f5f5f7] whitespace-pre-wrap">{activeThreadContent.text}</p>
          )}
        </div>

        {threadComments.length === 0 ? (
          <div className="text-center text-[#86868b] dark:text-[#98989d] mt-10 font-medium">{t.noComments}</div>
        ) : (
          threadComments.map((c) => {
            const { text, quotedText, hasMedia, mediaUrls, hasText } = parseContent(c.content);
            const cReactionsKeys = c.reactions ? Object.keys(c.reactions) : [];

            return (
              <div key={c.id} className="relative flex flex-col mb-2 z-10">
                <div className="flex gap-3 items-start">
                  <div className="w-9 h-9 rounded-full bg-[#e5e5ea] dark:bg-[#333336] flex items-center justify-center shrink-0 overflow-hidden text-[13px] font-medium border border-black/5 dark:border-white/5 text-[#1d1d1f] dark:text-[#f5f5f7]">
                    {c.senderAvatar ? <img src={c.senderAvatar} className="w-full h-full object-cover" /> : c.senderName?.charAt(0).toUpperCase() || 'U'}
                  </div>
                  <div
                    className="flex flex-col flex-1 bg-white dark:bg-[#222224] p-3 rounded-[18px] rounded-tl-[4px] shadow-[0_2px_15px_rgba(0,0,0,0.03)] dark:shadow-none border border-black/5 dark:border-white/5 cursor-pointer"
                    onClick={(e) => openGlobalMenu(e, c, 'comment')}
                    onContextMenu={(e) => openGlobalMenu(e, c, 'comment')}
                  >
                    <span className="text-[13px] font-semibold mb-1 text-[#1d1d1f] dark:text-[#f5f5f7] tracking-tight">{c.senderName}</span>

                    {quotedText && (
                      <div className="mb-1.5 pl-2.5 border-l-[3px] text-[13px] font-medium opacity-80 truncate border-black/10 dark:border-white/10 text-[#1d1d1f] dark:text-[#f5f5f7]">{quotedText}</div>
                    )}

                    {hasMedia && (
                      <img
                        src={mediaUrls[0]}
                        className={`max-h-[200px] w-auto object-cover pointer-events-auto cursor-pointer ${hasText ? 'rounded-t-[8px] mb-1' : 'rounded-[8px]'}`}
                        style={{ WebkitTouchCallout: 'none', userSelect: 'none' }}
                        onClick={(e) => { e.stopPropagation(); openImageGallery(mediaUrls, 0); }}
                        onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); openGlobalMenu(e, c, 'comment'); }}
                      />
                    )}
                    {hasText && (
                      <span className="text-[15px] text-[#1d1d1f] dark:text-[#f5f5f7] whitespace-pre-wrap leading-snug">{text}</span>
                    )}
                    <span className="text-[11px] text-[#86868b] dark:text-[#98989d] mt-1.5 text-right">{new Date(c.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </div>

                {cReactionsKeys.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-1 justify-start pl-12">
                    {cReactionsKeys.map(key => {
                      const rData = c.reactions[key];
                      const count = typeof rData === 'number' ? rData : (rData?.count || 1);
                      const users = Array.isArray(rData) ? rData : (rData?.users || []);
                      const firstUser = users && users.length > 0 ? users[0] : null;

                      return (
                        <button
                          key={key}
                          onClick={(e) => { e.stopPropagation(); toggleReaction(c.id, key, true); }}
                          className={`flex items-center justify-center gap-1 h-[24px] pl-0.5 pr-2 rounded-full border transition-transform active:scale-95 ${c.myReaction === key ? 'bg-black/5 dark:bg-white/20 border-black/20 dark:border-white/30 z-10' : 'bg-[#f5f5f7] dark:bg-[#333336] border-black/5 dark:border-white/5 shadow-sm'}`}
                        >
                          {firstUser && firstUser.name ? (
                            <div className="w-[18px] h-[18px] rounded-full overflow-hidden shrink-0 flex items-center justify-center bg-white dark:bg-[#222224] text-[9px] font-bold text-[#1d1d1f] dark:text-[#f5f5f7] border border-black/5 dark:border-white/5">
                              {firstUser.avatar ? <img src={firstUser.avatar} className="w-full h-full object-cover" /> : firstUser.name?.charAt(0).toUpperCase() || 'U'}
                            </div>
                          ) : (
                            <span className="pl-1"></span>
                          )}
                          <span className="text-[13px] leading-none flex items-center justify-center mt-[1px]">{key}</span>
                          {count > 1 && <span className={`text-[11px] font-bold leading-none flex items-center justify-center mt-[1px] pl-1 ${c.myReaction === key ? 'text-[#1d1d1f] dark:text-[#f5f5f7]' : 'text-[#86868b] dark:text-[#98989d]'}`}>{count}</span>}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      <div className="bg-white/80 dark:bg-[#222224]/80 border-t border-black/5 dark:border-white/5 relative z-10 flex flex-col backdrop-blur-xl">
        {commentReplyingTo && (
          <div className="flex items-center justify-between mb-1 mt-3 mx-4 px-4 py-2.5 bg-[#f5f5f7] dark:bg-[#161618] rounded-[14px] border-l-[3px] border-[#1d1d1f] dark:border-[#f5f5f7]">
            <div className="flex flex-col mr-4">
              <span className="text-[11px] font-bold text-[#1d1d1f] dark:text-[#f5f5f7] uppercase">{t.replyAction}</span>
              <span className="text-[13px] text-[#86868b] dark:text-[#98989d] truncate">{parseContent(commentReplyingTo.content).text || t.photo}</span>
            </div>
            <button type="button" onClick={() => setCommentReplyingTo(null)} className="p-1.5 flex-shrink-0 text-[#86868b] hover:text-[#1d1d1f] dark:hover:text-[#f5f5f7] transition-colors"><X size={16} /></button>
          </div>
        )}
        <form onSubmit={handleSendComment} className="p-3 flex items-center gap-2 pb-6">
          <input type="file" accept="image/*,video/*" className="hidden" ref={commentFileInputRef} onChange={handleCommentFileUpload} />
          <button type="button" onClick={() => commentFileInputRef.current?.click()} disabled={isCommentUploading} className="w-[38px] h-[38px] shrink-0 flex items-center justify-center text-[#86868b] hover:text-[#1d1d1f] dark:hover:text-[#f5f5f7] transition-colors disabled:opacity-50">
                        {isCommentUploading ? <Loader2 size={22} className="animate-spin" /> : <Paperclip size={22} />}
          </button>
          <input
            className="flex-1 bg-[#f5f5f7] dark:bg-[#161618] border border-black/5 dark:border-white/5 rounded-full px-5 py-2.5 outline-none text-[#1d1d1f] dark:text-[#f5f5f7] placeholder-[#86868b] text-[15px] transition-colors focus:border-black/20 dark:focus:border-white/20"
            value={commentContent}
            onChange={e => setCommentContent(e.target.value)}
            placeholder={t.commentPlaceholder}
          />
          <button type="submit" disabled={!commentContent.trim()} className="w-[38px] h-[38px] shrink-0 rounded-full bg-[#1d1d1f] dark:bg-[#f5f5f7] text-[#f5f5f7] dark:text-[#1d1d1f] flex items-center justify-center disabled:opacity-50 transition-transform active:scale-95 shadow-[0_2px_10px_rgba(0,0,0,0.1)] dark:shadow-none">
            <ChevronRight size={20} strokeWidth={2.5} className="ml-0.5" />
          </button>
        </form>
      </div>
    </div>
  );
};

