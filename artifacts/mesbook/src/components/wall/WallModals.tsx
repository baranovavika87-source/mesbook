import type React from 'react';
import { X, Download, ChevronLeft, ChevronRight, Reply, Copy, Edit2, Trash2 } from 'lucide-react';
import { FAST_REACTIONS, parseContent } from './wallUtils';

interface WallModalsProps {
  t: any;
  currentUserId: any;
  fullScreenGallery: { urls: string[]; currentIndex: number } | null;
  setFullScreenGallery: (v: { urls: string[]; currentIndex: number } | null) => void;
  galleryZoom: number;
  galleryPan: { x: number; y: number };
  handleGalleryTouchStart: (e: React.TouchEvent) => void;
  handleGalleryTouchMove: (e: React.TouchEvent) => void;
  nextGalleryImage: () => void;
  prevGalleryImage: () => void;
  fullScreenImage: string | null;
  setFullScreenImage: (v: string | null) => void;
  downloadImage: (url: string) => void;
  editingPost: any;
  setEditingPost: (v: any) => void;
  editContent: string;
  setEditContent: (v: string) => void;
  saveEditedPost: () => void;
  contextMenu: { id: number; x: number; y: number; type: 'post' | 'comment'; item: any } | null;
  setContextMenu: (v: { id: number; x: number; y: number; type: 'post' | 'comment'; item: any } | null) => void;
  toggleReaction: (id: number, reaction: string, isComment?: boolean) => void;
  setCommentReplyingTo: (v: any) => void;
  startEditingPost: (post: any) => void;
  deleteItem: (id: number, isComment?: boolean) => void;
}

export const WallModals = ({
  t,
  currentUserId,
  fullScreenGallery,
  setFullScreenGallery,
  galleryZoom,
  galleryPan,
  handleGalleryTouchStart,
  handleGalleryTouchMove,
  nextGalleryImage,
  prevGalleryImage,
  fullScreenImage,
  setFullScreenImage,
  downloadImage,
  editingPost,
  setEditingPost,
  editContent,
  setEditContent,
  saveEditedPost,
  contextMenu,
  setContextMenu,
  toggleReaction,
  setCommentReplyingTo,
  startEditingPost,
  deleteItem
}: WallModalsProps) => (
  <>
    {fullScreenGallery && (
      <div className="fixed inset-0 z-[200] bg-black flex flex-col animate-in fade-in duration-200 ease-out" onClick={() => setFullScreenGallery(null)}>
        <div className="flex items-center justify-between p-4 bg-gradient-to-b from-black/60 to-transparent absolute top-0 w-full z-10">
          <button onClick={() => setFullScreenGallery(null)} className="p-2 text-white bg-black/30 rounded-full backdrop-blur-md active:scale-95 transition-transform"><X size={24} /></button>
          <button onClick={() => downloadImage(fullScreenGallery.urls[fullScreenGallery.currentIndex])} className="p-2 text-white bg-black/30 rounded-full backdrop-blur-md active:scale-95 transition-transform"><Download size={24} /></button>
        </div>

        <div className="flex-1 flex items-center justify-center p-2 overflow-hidden relative" onTouchStart={handleGalleryTouchStart} onTouchMove={handleGalleryTouchMove}>
          <img
            src={fullScreenGallery.urls[fullScreenGallery.currentIndex]}
            alt="Gallery"
            className="max-w-full max-h-full object-contain select-none cursor-grab active:cursor-grabbing"
            style={{
              transform: `scale(${galleryZoom}) translate(${galleryPan.x}px, ${galleryPan.y}px)`,
              transition: 'transform 0.2s ease-out'
            }}
          />

          {fullScreenGallery.urls.length > 1 && (
            <>
              {fullScreenGallery.currentIndex > 0 && (
                <button
                  onClick={(e) => { e.stopPropagation(); prevGalleryImage(); }}
                  className="absolute left-4 top-1/2 -translate-y-1/2 p-2 text-white bg-black/30 rounded-full backdrop-blur-md active:scale-95 transition-transform"
                >
                  <ChevronLeft size={24} />
                </button>
              )}
              {fullScreenGallery.currentIndex < fullScreenGallery.urls.length - 1 && (
                <button
                  onClick={(e) => { e.stopPropagation(); nextGalleryImage(); }}
                  className="absolute right-4 top-1/2 -translate-y-1/2 p-2 text-white bg-black/30 rounded-full backdrop-blur-md active:scale-95 transition-transform"
                >
                  <ChevronRight size={24} />
                </button>
              )}
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/50 backdrop-blur-md px-3 py-1.5 rounded-full text-white text-[12px] font-medium">
                {fullScreenGallery.currentIndex + 1} / {fullScreenGallery.urls.length}
              </div>
            </>
          )}
        </div>
      </div>
    )}

    {fullScreenImage && (
      <div className="fixed inset-0 z-[200] bg-black flex flex-col animate-in fade-in duration-200 ease-out">
        <div className="flex items-center justify-between p-4 bg-gradient-to-b from-black/60 to-transparent absolute top-0 w-full z-10">
          <button onClick={() => setFullScreenImage(null)} className="p-2 text-white bg-black/30 rounded-full backdrop-blur-md active:scale-95 transition-transform"><X size={24} /></button>
          <button onClick={() => downloadImage(fullScreenImage)} className="p-2 text-white bg-black/30 rounded-full backdrop-blur-md active:scale-95 transition-transform"><Download size={24} /></button>
        </div>
        <div className="flex-1 flex items-center justify-center p-2 overflow-hidden touch-pinch-zoom">
          <img src={fullScreenImage} alt="Fullscreen Media" className="max-w-full max-h-full object-contain select-none" />
        </div>
      </div>
    )}

    {editingPost && (
      <div className="fixed inset-0 z-[150] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200 ease-out">
        <div className="bg-white dark:bg-[#222224] w-full max-w-md rounded-[24px] overflow-hidden shadow-[0_4px_25px_rgba(0,0,0,0.1)] dark:shadow-none border border-black/5 dark:border-white/5">
          <div className="px-5 py-4 border-b border-black/5 dark:border-white/5 flex justify-between items-center">
            <h3 className="font-bold text-[18px] text-[#1d1d1f] dark:text-[#f5f5f7] tracking-tight">{t.editPost}</h3>
            <button onClick={() => setEditingPost(null)} className="text-[#86868b] hover:text-[#1d1d1f] dark:hover:text-[#f5f5f7] transition-colors"><X size={22} /></button>
          </div>
          <div className="p-5">
            <textarea
              className="w-full bg-[#f5f5f7] dark:bg-[#161618] rounded-[16px] p-4 text-[16px] text-[#1d1d1f] dark:text-[#f5f5f7] outline-none resize-none border border-black/5 dark:border-white/5 transition-colors focus:border-black/20 dark:focus:border-white/20"
              rows={5}
              value={editContent}
              onChange={e => setEditContent(e.target.value)}
            />
          </div>
          <div className="px-5 py-4 flex gap-3">
            <button onClick={() => setEditingPost(null)} className="flex-1 py-3.5 font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] bg-[#f5f5f7] dark:bg-[#333336] rounded-[16px] active:scale-95 transition-transform">{t.cancel}</button>
            <button onClick={saveEditedPost} className="flex-1 py-3.5 font-semibold text-[#f5f5f7] dark:text-[#1d1d1f] bg-[#1d1d1f] dark:bg-[#f5f5f7] rounded-[16px] active:scale-95 transition-transform shadow-[0_2px_10px_rgba(0,0,0,0.1)] dark:shadow-none">{t.save}</button>
          </div>
        </div>
      </div>
    )}

    {contextMenu && (() => {
      const menuWidth = 220;
      const menuHeight = 250;
      let safeX = contextMenu.x;
      let safeY = contextMenu.y;

      if (safeX + menuWidth > window.innerWidth) safeX = window.innerWidth - menuWidth - 10;
      if (safeY + menuHeight > window.innerHeight) safeY = safeY - menuHeight;
      if (safeY < 0) safeY = 20;

      const isMe = String(contextMenu.item.senderId) === String(currentUserId);
      const { hasText } = parseContent(contextMenu.item.content);

      const showReply = contextMenu.type === 'comment';
      const showCopy = hasText;
      const showEdit = isMe && contextMenu.type === 'post';
      const showDelete = isMe;

      if (!showReply && !showCopy && !showEdit && !showDelete) return null;

      return (
        <div className="fixed inset-0 z-[9999]" onClick={() => setContextMenu(null)} onContextMenu={(e) => { e.preventDefault(); setContextMenu(null); }}>
          <div className="absolute flex flex-col gap-2 animate-in zoom-in-[0.95] fade-in duration-200" style={{ top: safeY, left: safeX }} onClick={e => e.stopPropagation()}>
            <div className="flex gap-1.5 p-2 bg-white/95 dark:bg-[#222224]/95 backdrop-blur-xl rounded-full shadow-lg border border-black/5 dark:border-white/5">
              {FAST_REACTIONS.map(emoji => (
                <button key={emoji} onClick={(e) => { e.stopPropagation(); toggleReaction(contextMenu.id, emoji, contextMenu.type === 'comment'); }} className="w-8 h-8 flex items-center justify-center text-[20px] rounded-full hover:scale-125 transition-transform active:scale-95">{emoji}</button>
              ))}
            </div>
            <div className="flex flex-col bg-white/95 dark:bg-[#222224]/95 backdrop-blur-xl rounded-[20px] shadow-lg border border-black/5 dark:border-white/5 overflow-hidden w-full">
              {showReply && (
                <button onClick={(e) => { e.stopPropagation(); setCommentReplyingTo(contextMenu.item); setContextMenu(null); }} className="flex items-center gap-3.5 px-4 py-3 text-[15px] font-medium text-[#1d1d1f] dark:text-[#f5f5f7] border-b border-black/5 dark:border-white/5 hover:bg-black/5 dark:hover:bg-white/5">
                  <Reply size={18} className="text-[#86868b]" /> {t.replyAction}
                </button>
              )}
              {showCopy && (
                <button onClick={(e) => { e.stopPropagation(); navigator.clipboard.writeText(parseContent(contextMenu.item.content).text); setContextMenu(null); }} className="flex items-center gap-3.5 px-4 py-3 text-[15px] font-medium text-[#1d1d1f] dark:text-[#f5f5f7] border-b border-black/5 dark:border-white/5 hover:bg-black/5 dark:hover:bg-white/5">
                  <Copy size={18} className="text-[#86868b]" /> {t.copy}
                </button>
              )}
              {showEdit && (
                <button onClick={(e) => { e.stopPropagation(); setContextMenu(null); startEditingPost(contextMenu.item); }} className="flex items-center gap-3.5 px-4 py-3 text-[15px] font-medium text-[#1d1d1f] dark:text-[#f5f5f7] border-b border-black/5 dark:border-white/5 hover:bg-black/5 dark:hover:bg-white/5">
                  <Edit2 size={18} className="text-[#86868b]" /> {t.editAction}
                </button>
              )}
              {showDelete && (
                <button onClick={(e) => { e.stopPropagation(); deleteItem(contextMenu.id, contextMenu.type === 'comment'); setContextMenu(null); }} className="flex items-center gap-3.5 px-4 py-3 text-[15px] font-medium text-[#1d1d1f] dark:text-[#f5f5f7] hover:bg-black/5 dark:hover:bg-white/5">
                  <Trash2 size={18} className="text-[#86868b]" /> {t.deleteAction}
                </button>
              )}
            </div>
          </div>
        </div>
      );
    })()}
  </>
);

