import type React from 'react';
import {
  ArrowLeft,
  File as FileIcon,
  Plus,
  X,
  Loader2,
  ArrowUp,
  Bookmark,
  Download,
  Reply,
  Copy,
  Pin,
  Forward,
  Edit2,
  Trash2
} from 'lucide-react';
import { FAST_REACTIONS, parseContent } from './chatUtils';

interface ChatModalsProps {
  t: any;
  currentUserId: any;
  displayName: string;
  isChannel: boolean;
  isAdmin: boolean;
  isGroupOrChannel: boolean;
  isSavedChat: boolean;
  messages: any[];
  pinnedMessages: any[];
  handleScrollToMsg: (msgId: number) => void;

  selectedFiles: File[];
  setSelectedFiles: (v: File[]) => void;
  mediaPreviews: string[];
  setMediaPreviews: (v: string[]) => void;
  currentPreviewIndex: number;
  setCurrentPreviewIndex: (v: number) => void;
  mediaCaption: string;
  setMediaCaption: (v: string) => void;
  isUploadingMedia: boolean;
  docInputRef: any;
  fileInputRef: any;
  swipeStartRef: any;
  handlePreviewSwipe: (e: React.TouchEvent) => void;
  removeSelectedFile: (idx: number) => void;
  handleConfirmMediaUpload: () => void;

  isDeleteModalOpen: boolean;
  setIsDeleteModalOpen: (v: boolean) => void;
  deleteForBoth: boolean;
  setDeleteForBoth: (v: boolean) => void;
  confirmDeleteChatAction: () => void;

  isDateModalOpen: boolean;
  setIsDateModalOpen: (v: boolean) => void;
  searchDateVal: string;
  setSearchDateVal: (v: string) => void;

  isWallpaperModalOpen: boolean;
  setIsWallpaperModalOpen: (v: boolean) => void;
  wallpaperInputRef: any;
  handleCustomWallpaperFile: (e: React.ChangeEvent<HTMLInputElement>) => void;

  forwardingMsg: any;
  setForwardingMsg: (v: any) => void;
  chatListForForward: any[];
  handleForward: (targetChatId: string) => void;

  lightboxData: { urls: string[]; index: number } | null;
  setLightboxData: (v: { urls: string[]; index: number } | null) => void;
  zoomScale: number;
  setZoomScale: (v: number) => void;
  zoomPos: { x: number; y: number };
  setZoomPos: (v: { x: number; y: number }) => void;
  pinchStartDistRef: any;
  panStartRef: any;
  handleLightboxTouchStart: (e: React.TouchEvent) => void;
  handleLightboxTouchMove: (e: React.TouchEvent) => void;
  handleLightboxTouchEnd: (e: React.TouchEvent) => void;
  downloadImage: (url: string) => void;

  contextMenu: { id: number; x: number; y: number; type: 'message' | 'comment'; item: any } | null;
  setContextMenu: (v: { id: number; x: number; y: number; type: 'message' | 'comment'; item: any } | null) => void;
  toggleReaction: (msgId: number, reaction: string, isComment?: boolean) => void;
  setCommentReplyingTo: (v: any) => void;
  setReplyingTo: (v: any) => void;
  togglePin: (msg: any) => void;
  openForwardModal: (msg: any) => void;
  startEditing: (msg: any) => void;
  deleteMessage: (msgId: number, isComment?: boolean) => void;
}

export const ChatModals = ({
  t,
  currentUserId,
  displayName,
  isChannel,
  isAdmin,
  isGroupOrChannel,
  isSavedChat,
  messages,
  pinnedMessages,
  handleScrollToMsg,
  selectedFiles,
  setSelectedFiles,
  mediaPreviews,
  setMediaPreviews,
  currentPreviewIndex,
  setCurrentPreviewIndex,
  mediaCaption,
  setMediaCaption,
  isUploadingMedia,
  docInputRef,
  fileInputRef,
  swipeStartRef,
  handlePreviewSwipe,
  removeSelectedFile,
  handleConfirmMediaUpload,
  isDeleteModalOpen,
  setIsDeleteModalOpen,
  deleteForBoth,
  setDeleteForBoth,
  confirmDeleteChatAction,
  isDateModalOpen,
  setIsDateModalOpen,
  searchDateVal,
  setSearchDateVal,
  isWallpaperModalOpen,
  setIsWallpaperModalOpen,
  wallpaperInputRef,
  handleCustomWallpaperFile,
  forwardingMsg,
  setForwardingMsg,
  chatListForForward,
  handleForward,
  lightboxData,
  setLightboxData,
  zoomScale,
  setZoomScale,
  zoomPos,
  setZoomPos,
  pinchStartDistRef,
  panStartRef,
  handleLightboxTouchStart,
  handleLightboxTouchMove,
  handleLightboxTouchEnd,
  downloadImage,
  contextMenu,
  setContextMenu,
  toggleReaction,
  setCommentReplyingTo,
  setReplyingTo,
  togglePin,
  openForwardModal,
  startEditing,
  deleteMessage
}: ChatModalsProps) => (
  <>
    {selectedFiles.length > 0 && (
      <div className="fixed inset-0 z-[400] bg-[#f5f5f7] dark:bg-[#161618] flex flex-col animate-in fade-in duration-200" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 bg-white/90 dark:bg-[#222224]/90 border-b border-black/5 dark:border-white/5 backdrop-blur-xl absolute top-0 w-full z-10 pt-10">
          <div className="flex items-center gap-3">
            <button onClick={() => { setSelectedFiles([]); setMediaPreviews([]); setCurrentPreviewIndex(0); }} className="p-2 text-[#1d1d1f] dark:text-[#f5f5f7] active:scale-95 transition-transform"><ArrowLeft size={24} /></button>
            <span className="font-semibold text-[18px] text-[#1d1d1f] dark:text-[#f5f5f7]">Выбрано {selectedFiles.length}</span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => docInputRef.current?.click()} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/5 dark:bg-white/10 text-[13px] font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] active:scale-95">
              <FileIcon size={15} /> {t.file}
            </button>
            <button onClick={() => fileInputRef.current?.click()} className="p-2 text-[#1d1d1f] dark:text-[#f5f5f7] active:scale-95"><Plus size={24} /></button>
          </div>
        </div>

        <div
          className="flex-1 flex items-center justify-center p-2 mt-20 mb-32"
          onTouchStart={(e) => { swipeStartRef.current = e.touches[0].clientX; }}
          onTouchEnd={handlePreviewSwipe}
        >
          {mediaPreviews.length > 0 && (
            <img src={mediaPreviews[currentPreviewIndex]} className="max-w-full max-h-full object-contain rounded-[12px] shadow-sm" />
          )}
        </div>

        <div className="absolute bottom-0 w-full bg-white dark:bg-[#222224] rounded-t-[20px] flex flex-col border-t border-black/5 dark:border-white/5 shadow-2xl">
          {mediaPreviews.length > 1 && (
            <div className="p-3 overflow-x-auto flex gap-2 scrollbar-hide border-b border-black/5 dark:border-white/5 px-4">
              {mediaPreviews.map((src, idx) => (
                <div key={idx} onClick={() => setCurrentPreviewIndex(idx)} className={`w-[60px] h-[60px] rounded-[10px] overflow-hidden shrink-0 relative cursor-pointer border-[2px] transition-colors ${idx === currentPreviewIndex ? 'border-[#1d1d1f] dark:border-[#f5f5f7]' : 'border-transparent'}`}>
                  <img src={src} className="w-full h-full object-cover opacity-80" />
                  <button
                    onClick={(e) => { e.stopPropagation(); removeSelectedFile(idx); }}
                    className="absolute top-1 right-1 w-[18px] h-[18px] bg-white dark:bg-[#222224] rounded-full flex items-center justify-center border border-black/10 shadow-sm"
                  >
                    <X size={12} className="text-[#1d1d1f] dark:text-[#f5f5f7]" strokeWidth={2.5} />
                  </button>
                </div>
              ))}
            </div>
          )}
          <div className="p-4 flex items-center gap-3">
            <input type="text" value={mediaCaption} onChange={e => setMediaCaption(e.target.value)} placeholder={t.addCaption} className="flex-1 bg-[#f5f5f7] dark:bg-[#161618] rounded-full px-4 text-[16px] text-[#1d1d1f] dark:text-[#f5f5f7] outline-none placeholder-[#86868b] py-2.5" />
            <button onClick={handleConfirmMediaUpload} disabled={isUploadingMedia} className="w-[42px] h-[42px] shrink-0 bg-[#1d1d1f] dark:bg-[#f5f5f7] text-[#f5f5f7] dark:text-[#1d1d1f] rounded-full flex items-center justify-center active:scale-95 transition-transform disabled:opacity-50">
              {isUploadingMedia ? <Loader2 size={20} className="animate-spin" /> : <ArrowUp size={22} strokeWidth={2.5} />}
            </button>
          </div>
        </div>
      </div>
    )}

    {isDeleteModalOpen && (
      <div className="fixed inset-0 z-[350] bg-black/50 backdrop-blur-xs flex items-center justify-center p-5 animate-in fade-in duration-150" onClick={() => setIsDeleteModalOpen(false)}>
        <div className="bg-white dark:bg-[#222224] rounded-[22px] w-full max-w-xs p-5 shadow-2xl border border-black/5 dark:border-white/5 flex flex-col gap-4" onClick={e => e.stopPropagation()}>
          <h3 className="text-[17px] font-bold text-[#1d1d1f] dark:text-[#f5f5f7]">{isGroupOrChannel ? t.leaveChat : t.deleteChat}?</h3>
          {!isGroupOrChannel && !isSavedChat && (
            <label className="flex items-center gap-3 cursor-pointer select-none text-[14px] text-[#1d1d1f] dark:text-[#f5f5f7]">
              <input type="checkbox" checked={deleteForBoth} onChange={e => setDeleteForBoth(e.target.checked)} className="w-4 h-4 accent-[#1d1d1f] dark:accent-[#f5f5f7] rounded" />
              <span>Также удалить для {displayName}</span>
            </label>
          )}
          <div className="flex justify-end gap-2 mt-1">
            <button onClick={() => setIsDeleteModalOpen(false)} className="px-4 py-2 rounded-[12px] text-[14px] font-semibold text-[#86868b] active:scale-95">{t.cancel}</button>
            <button onClick={confirmDeleteChatAction} className="px-4 py-2 rounded-[12px] text-[14px] font-semibold bg-[#ff3b30] text-white active:scale-95">{t.deleteAction}</button>
          </div>
        </div>
      </div>
    )}

    {isDateModalOpen && (
      <div className="fixed inset-0 z-[350] bg-black/50 backdrop-blur-xs flex items-center justify-center p-5 animate-in fade-in duration-150" onClick={() => setIsDateModalOpen(false)}>
        <div className="bg-white dark:bg-[#222224] rounded-[22px] w-full max-w-xs p-5 shadow-2xl border border-black/5 dark:border-white/5 flex flex-col gap-4" onClick={e => e.stopPropagation()}>
          <h3 className="text-[17px] font-bold text-[#1d1d1f] dark:text-[#f5f5f7]">{t.searchDate}</h3>
          <input
            type="date"
            value={searchDateVal}
            onChange={e => setSearchDateVal(e.target.value)}
            className="w-full bg-[#f5f5f7] dark:bg-[#161618] text-[#1d1d1f] dark:text-[#f5f5f7] rounded-[12px] px-3.5 py-2.5 outline-none text-[15px]"
          />
          <div className="flex justify-end gap-2">
            <button onClick={() => setIsDateModalOpen(false)} className="px-4 py-2 rounded-[12px] text-[14px] font-semibold text-[#86868b]">{t.cancel}</button>
            <button
              onClick={() => {
                setIsDateModalOpen(false);
                if (!searchDateVal) return;
                const target = messages.find(m => m.createdAt && m.createdAt.startsWith(searchDateVal));
                if (target) handleScrollToMsg(target.id);
              }}
              className="px-4 py-2 rounded-[12px] text-[14px] font-semibold bg-[#1d1d1f] dark:bg-[#f5f5f7] text-[#f5f5f7] dark:text-[#1d1d1f] active:scale-95"
            >
              Перейти
            </button>
          </div>
        </div>
      </div>
    )}

    {isWallpaperModalOpen && (
      <div className="fixed inset-0 z-[350] bg-black/50 backdrop-blur-xs flex items-center justify-center p-5 animate-in fade-in duration-150" onClick={() => setIsWallpaperModalOpen(false)}>
        <div className="bg-white dark:bg-[#222224] rounded-[22px] w-full max-w-xs p-5 shadow-2xl border border-black/5 dark:border-white/5 flex flex-col gap-4" onClick={e => e.stopPropagation()}>
          <h3 className="text-[17px] font-bold text-[#1d1d1f] dark:text-[#f5f5f7]">{t.changeWallpaper}</h3>
          <input type="file" accept="image/*" ref={wallpaperInputRef} className="hidden" onChange={handleCustomWallpaperFile} />
          <button onClick={() => wallpaperInputRef.current?.click()} className="w-full py-2.5 rounded-[14px] bg-[#1d1d1f] dark:bg-[#f5f5f7] text-[#f5f5f7] dark:text-[#1d1d1f] font-semibold text-[14px] active:scale-95">
            Выбрать фото из галереи
          </button>
        </div>
      </div>
    )}

    {forwardingMsg && (
      <div className="fixed inset-0 z-[300] bg-black/40 backdrop-blur-sm flex flex-col justify-end animate-in fade-in duration-200" onClick={() => setForwardingMsg(null)}>
        <div className="bg-[#f5f5f7] dark:bg-[#161618] w-full rounded-t-[24px] overflow-hidden flex flex-col max-h-[80vh] animate-in slide-in-from-bottom duration-300" onClick={e => e.stopPropagation()}>
          <div className="p-4 border-b border-black/5 dark:border-white/5 flex justify-between items-center bg-white dark:bg-[#222224]">
            <span className="font-semibold text-[16px] text-[#1d1d1f] dark:text-[#f5f5f7]">{t.forwardTitle}</span>
            <button onClick={() => setForwardingMsg(null)} className="p-1 active:scale-95 text-[#86868b]"><X size={20} /></button>
          </div>
          <div className="overflow-y-auto p-2">
            <div onClick={() => handleForward('saved')} className="flex items-center gap-3 p-3 hover:bg-black/5 dark:hover:bg-white/5 rounded-[16px] cursor-pointer transition-colors">
              <div className="w-12 h-12 rounded-full bg-[#1d1d1f] dark:bg-[#f5f5f7] text-[#f5f5f7] dark:text-[#1d1d1f] flex items-center justify-center shrink-0">
                <Bookmark size={20} fill="currentColor" />
              </div>
              <span className="font-medium text-[16px] text-[#1d1d1f] dark:text-[#f5f5f7]">{t.saved}</span>
            </div>
            {chatListForForward.map(c => (
              <div key={c.id} onClick={() => handleForward(c.id)} className="flex items-center gap-3 p-3 hover:bg-black/5 dark:hover:bg-white/5 rounded-[16px] cursor-pointer transition-colors">
                <div className="w-12 h-12 rounded-full bg-[#e5e5ea] dark:bg-[#333336] overflow-hidden flex items-center justify-center shrink-0 font-medium text-[16px]">
                  {c.participant?.avatarUrl ? <img src={c.participant.avatarUrl} className="w-full h-full object-cover" /> : c.participant?.displayName?.charAt(0)}
                </div>
                <span className="font-medium text-[16px] text-[#1d1d1f] dark:text-[#f5f5f7]">{c.participant?.displayName}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    )}

    {lightboxData && lightboxData.urls.length > 0 && (
      <div
        className="fixed inset-0 z-[200] bg-black/95 backdrop-blur-xl flex flex-col animate-in fade-in duration-200 ease-out touch-none"
        onTouchStart={handleLightboxTouchStart}
        onTouchMove={handleLightboxTouchMove}
        onTouchEnd={handleLightboxTouchEnd}
      >
        <div className="flex items-center justify-between p-4 pt-10 bg-gradient-to-b from-black/60 to-transparent absolute top-0 w-full z-20">
          <button onClick={() => setLightboxData(null)} className="p-2.5 text-white bg-white/10 rounded-full backdrop-blur-md active:scale-90 transition-transform"><X size={22} /></button>
          <div className="flex gap-2 items-center">
            {lightboxData.urls.length > 1 && (
              <span className="text-white/80 font-medium px-3 py-1.5 bg-white/10 rounded-full text-[13px]">{lightboxData.index + 1} / {lightboxData.urls.length}</span>
            )}
            <button onClick={() => downloadImage(lightboxData.urls[lightboxData.index])} className="p-2.5 text-white bg-white/10 rounded-full backdrop-blur-md active:scale-90 transition-transform"><Download size={22} /></button>
          </div>
        </div>
        <div
          className="flex-1 flex items-center justify-center overflow-hidden"
          onClick={() => { if (zoomScale === 1) setLightboxData(null); }}
        >
          <img
            src={lightboxData.urls[lightboxData.index]}
            alt="Media"
            onClick={(e) => e.stopPropagation()}
            onDoubleClick={() => { if (zoomScale > 1) { setZoomScale(1); setZoomPos({ x: 0, y: 0 }); } else setZoomScale(2.5); }}
            style={{
              transform: `translate3d(${zoomPos.x}px, ${zoomPos.y}px, 0) scale(${zoomScale})`,
              transition: pinchStartDistRef.current || panStartRef.current ? 'none' : 'transform 0.22s cubic-bezier(0.2, 0.8, 0.2, 1)'
            }}
            className="max-w-full max-h-full object-contain select-none"
          />
        </div>
      </div>
    )}

    {contextMenu && (() => {
      const menuWidth = 220; const menuHeight = 280;
      let safeX = contextMenu.x; let safeY = contextMenu.y;
      if (safeX + menuWidth > window.innerWidth) safeX = window.innerWidth - menuWidth - 10;
      if (safeY + menuHeight > window.innerHeight) safeY = safeY - menuHeight;
      if (safeY < 0) safeY = 20;

      const isMe = String(contextMenu.item.senderId) === String(currentUserId);
      const { text: parsedBodyText } = parseContent(contextMenu.item.content);
      const showReply = contextMenu.type === 'comment' || !isChannel;
      const showCopy = Boolean(parsedBodyText);
      const showForward = contextMenu.type === 'message';
      const showPin = contextMenu.type === 'message' && (isAdmin || !isGroupOrChannel);
      const showEdit = isMe && contextMenu.type === 'message';
      const showDelete = isMe || isAdmin || isSavedChat;
      const isPinned = pinnedMessages.some(m => m.id === contextMenu.item.id);

      return (
        <div className="fixed inset-0 z-[9999]" onClick={() => setContextMenu(null)} onContextMenu={(e) => { e.preventDefault(); setContextMenu(null); }}>
          <div className="absolute flex flex-col gap-2 animate-in zoom-in-[0.95] fade-in duration-200" style={{ top: safeY, left: safeX }} onClick={e => e.stopPropagation()}>
            <div className="flex gap-1.5 p-2 bg-white/95 dark:bg-[#222224]/95 backdrop-blur-xl rounded-full shadow-lg border border-black/5 dark:border-white/5">
              {FAST_REACTIONS.map(emoji => (
                <button key={emoji} onClick={(e) => { e.stopPropagation(); toggleReaction(contextMenu.id, emoji, contextMenu.type === 'comment'); }} className="w-8 h-8 flex items-center justify-center text-[20px] rounded-full hover:scale-125 transition-transform active:scale-95">{emoji}</button>
              ))}
            </div>
            <div className="flex flex-col bg-white/95 dark:bg-[#222224]/95 backdrop-blur-xl rounded-[20px] shadow-lg border border-black/5 dark:border-white/5 overflow-hidden w-full">
              {showReply && <button onClick={(e) => { e.stopPropagation(); if (contextMenu.type === 'comment') setCommentReplyingTo(contextMenu.item); else setReplyingTo(contextMenu.item); setContextMenu(null); }} className="flex items-center gap-3.5 px-4 py-3 text-[15px] font-medium text-[#1d1d1f] dark:text-[#f5f5f7] border-b border-black/5 dark:border-white/5 hover:bg-black/5 dark:hover:bg-white/5"><Reply size={18} className="text-[#86868b]" /> {t.replyAction}</button>}
              {showCopy && <button onClick={(e) => { e.stopPropagation(); navigator.clipboard.writeText(parsedBodyText); setContextMenu(null); }} className="flex items-center gap-3.5 px-4 py-3 text-[15px] font-medium text-[#1d1d1f] dark:text-[#f5f5f7] border-b border-black/5 dark:border-white/5 hover:bg-black/5 dark:hover:bg-white/5"><Copy size={18} className="text-[#86868b]" /> {t.copy}</button>}
              {showPin && <button onClick={(e) => { e.stopPropagation(); togglePin(contextMenu.item); }} className="flex items-center gap-3.5 px-4 py-3 text-[15px] font-medium text-[#1d1d1f] dark:text-[#f5f5f7] border-b border-black/5 dark:border-white/5 hover:bg-black/5 dark:hover:bg-white/5"><Pin size={18} className="text-[#86868b]" /> {isPinned ? t.unpin : t.pin}</button>}
              {showForward && <button onClick={(e) => { e.stopPropagation(); openForwardModal(contextMenu.item); }} className="flex items-center gap-3.5 px-4 py-3 text-[15px] font-medium text-[#1d1d1f] dark:text-[#f5f5f7] border-b border-black/5 dark:border-white/5 hover:bg-black/5 dark:hover:bg-white/5"><Forward size={18} className="text-[#86868b]" /> {t.forward}</button>}
              {showEdit && <button onClick={(e) => { e.stopPropagation(); setContextMenu(null); startEditing(contextMenu.item); }} className="flex items-center gap-3.5 px-4 py-3 text-[15px] font-medium text-[#1d1d1f] dark:text-[#f5f5f7] border-b border-black/5 dark:border-white/5 hover:bg-black/5 dark:hover:bg-white/5"><Edit2 size={18} className="text-[#86868b]" /> {t.editAction}</button>}
              {showDelete && <button onClick={(e) => { e.stopPropagation(); if (contextMenu.type === 'comment') deleteMessage(contextMenu.id, true); else deleteMessage(contextMenu.id); setContextMenu(null); }} className="flex items-center gap-3.5 px-4 py-3 text-[15px] font-medium text-[#1d1d1f] dark:text-[#f5f5f7] hover:bg-black/5 dark:hover:bg-white/5"><Trash2 size={18} className="text-[#86868b]" /> {t.deleteAction}</button>}
            </div>
          </div>
        </div>
      );
    })()}
  </>
);
