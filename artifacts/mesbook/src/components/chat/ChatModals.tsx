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

export const ChatModals = ({
  selectedFiles,
  setSelectedFiles,
  mediaPreviews,
  setMediaPreviews,
  currentPreviewIndex,
  setCurrentPreviewIndex,
  mediaCaption,
  setMediaCaption,
  isUploadingMedia,
  handleConfirmMediaUpload,
  removeSelectedFile,
  handlePreviewSwipe,
  swipeStartRef,
  docInputRef,
  fileInputRef,
  isDeleteModalOpen,
  setIsDeleteModalOpen,
  isGroupOrChannel,
  isSavedChat,
  deleteForBoth,
  setDeleteForBoth,
  displayName,
  confirmDeleteChatAction,
  isDateModalOpen,
  setIsDateModalOpen,
  searchDateVal,
  setSearchDateVal,
  messages,
  handleScrollToMsg,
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
  currentUserId,
  isChannel,
  isAdmin,
  pinnedMessages,
  toggleReaction,
  setCommentReplyingTo,
  setReplyingTo,
  togglePin,
  openForwardModal,
  startEditing,
  deleteMessage,
  t
}: any) => {
  return (
    <>
      {/* МОДАЛКА МУЛЬТИЗАГРУЗКИ ФОТО */}
      {selectedFiles.length > 0 && (
        <div
          className="fixed inset-0 z-[400] bg-[#f5f5f7] dark:bg-[#161618] flex flex-col animate-in fade-in duration-200"
          onClick={e => e.stopPropagation()}
        >
          <div className="flex items-center justify-between p-4 bg-white/90 dark:bg-[#222224]/90 border-b border-black/5 dark:border-white/5 backdrop-blur-xl absolute top-0 w-full z-10 pt-10">
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  setSelectedFiles([]);
                  setMediaPreviews([]);
                  setCurrentPreviewIndex(0);
                }}
                className="p-2 text-[#1d1d1f] dark:text-[#f5f5f7] active:scale-95 transition-transform"
              >
                <ArrowLeft size={24} />
              </button>
              <span className="font-semibold text-[18px] text-[#1d1d1f] dark:text-[#f5f5f7]">
                Выбрано {selectedFiles.length}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => docInputRef.current?.click()}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/5 dark:bg-white/10 text-[13px] font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] active:scale-95"
              >
                <FileIcon size={15} /> {t.file}
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="p-2 text-[#1d1d1f] dark:text-[#f5f5f7] active:scale-95"
              >
                <Plus size={24} />
              </button>
            </div>
          </div>

          <div
            className="flex-1 flex items-center justify-center p-2 mt-20 mb-32"
            onTouchStart={e => {
              swipeStartRef.current = e.touches[0].clientX;
            }}
            onTouchEnd={handlePreviewSwipe}
          >
            {mediaPreviews.length > 0 && (
              <img
                src={mediaPreviews[currentPreviewIndex]}
                className="max-w-full max-h-full object-contain rounded-[12px] shadow-sm"
              />
            )}
          </div>

          <div className="absolute bottom-0 w-full bg-white dark:bg-[#222224] rounded-t-[20px] flex flex-col border-t border-black/5 dark:border-white/5 shadow-2xl">
            {mediaPreviews.length > 1 && (
              <div className="p-3 overflow-x-auto flex gap-2 scrollbar-hide border-b border-black/5 dark:border-white/5 px-4">
                {mediaPreviews.map((src: string, idx: number) => (
                  <div
                    key={idx}
                    onClick={() => setCurrentPreviewIndex(idx)}
                    className={`w-[60px] h-[60px] rounded-[10px] overflow-hidden shrink-0 relative cursor-pointer border-[2px] transition-colors ${
                      idx === currentPreviewIndex
                        ? 'border-[#1d1d1f] dark:border-[#f5f5f7]'
                        : 'border-transparent'
                    }`}
                  >
                    <img src={src} className="w-full h-full object-cover opacity-80" />
                    <button
                      onClick={e => {
                        e.stopPropagation();
                        removeSelectedFile(idx);
                      }}
                      className="absolute top-1 right-1 w-[18px] h-[18px] bg-white dark:bg-[#222224] rounded-full flex items-center justify-center border border-black/10 shadow-sm"
                    >
                      <X size={12} className="text-[#1d1d1f] dark:text-[#f5f5f7]" strokeWidth={2.5} />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="p-4 flex items-center gap-3">
              <input
                type="text"
                value={mediaCaption}
                onChange={e => setMediaCaption(e.target.value)}
                placeholder={t.addCaption}
                className="flex-1 bg-[#f5f5f7] dark:bg-[#161618] rounded-full px-4 text-[16px] text-[#1d1d1f] dark:text-[#f5f5f7] outline-none placeholder-[#86868b] py-2.5"
              />
              <button
                onClick={handleConfirmMediaUpload}
                disabled={isUploadingMedia}
                className="w-[42px] h-[42px] shrink-0 bg-[#1d1d1f] dark:bg-[#f5f5f7] text-[#f5f5f7] dark:text-[#1d1d1f] rounded-full flex items-center justify-center active:scale-95 transition-transform disabled:opacity-50"
              >
                {isUploadingMedia ? (
                  <Loader2 size={20} className="animate-spin" />
                ) : (
                  <ArrowUp size={22} strokeWidth={2.5} />
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* МОДАЛКА УДАЛЕНИЯ ЧАТА */}
      {isDeleteModalOpen && (
        <div
          className="fixed inset-0 z-[350] bg
