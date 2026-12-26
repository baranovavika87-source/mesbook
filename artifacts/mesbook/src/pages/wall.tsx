import type React from 'react';
import { useState, useEffect, useRef } from 'react';
import { Link } from 'wouter';
import { MessageSquare, Users, Loader2, RefreshCw } from 'lucide-react';
import { io } from 'socket.io-client';
import { translations } from '../components/wall/wallTranslations';
import { DOUBLE_NL, getUserId, stripQuotedPrefix, parseContent } from '../components/wall/wallUtils';
import { WallPostCard } from '../components/wall/WallPostCard';
import { WallCommentsModal } from '../components/wall/WallCommentsModal';
import { WallModals } from '../components/wall/WallModals';

let socket: any = null;

export default function WallPage() {
  const [posts, setPosts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedChannelId, setSelectedChannelId] = useState<string>('all');
  const currentUserId = getUserId();

  const [lang] = useState<'ru' | 'en'>((localStorage.getItem('mesbook_lang') as 'ru' | 'en') || 'ru');
  const t = translations[lang] || translations.ru;

  const [editingPost, setEditingPost] = useState<any>(null);
  const [editContent, setEditContent] = useState("");

  const [activeThread, setActiveThread] = useState<any>(null);
  const [threadComments, setThreadComments] = useState<any[]>([]);
  const [commentContent, setCommentContent] = useState('');
  const [isCommentUploading, setIsCommentUploading] = useState(false);
  const [commentReplyingTo, setCommentReplyingTo] = useState<any>(null);

  const [fullScreenImage, setFullScreenImage] = useState<string | null>(null);
  const [fullScreenGallery, setFullScreenGallery] = useState<{ urls: string[], currentIndex: number } | null>(null);
  const [galleryZoom, setGalleryZoom] = useState(1);
  const [galleryPan, setGalleryPan] = useState({ x: 0, y: 0 });
  const galleryTouchStartRef = useRef({ x: 0, y: 0, distance: 0 });

  const commentFileInputRef = useRef<HTMLInputElement>(null);
  const commentsScrollRef = useRef<HTMLDivElement>(null);
  const mainScrollRef = useRef<HTMLDivElement>(null);

  const [contextMenu, setContextMenu] = useState<{ id: number, x: number, y: number, type: 'post' | 'comment', item: any } | null>(null);

  const activeThreadRef = useRef<any>(null);
  useEffect(() => {
    activeThreadRef.current = activeThread;
  }, [activeThread]);

  const loadFeed = async (silent = false) => {
    const startedAt = Date.now();
    if (!silent) {
      if (posts.length === 0) setIsLoading(true);
      setIsRefreshing(true);
    }
    try {
      const res = await fetch('/api/wall/feed', { headers: { 'Authorization': 'Bearer ' + currentUserId } });
      if (res.ok) setPosts(await res.json());
    } catch (e) {}

    if (!silent) {
      const elapsed = Date.now() - startedAt;
      const delay = Math.max(0, 380 - elapsed);
      setTimeout(() => {
        setIsLoading(false);
        setIsRefreshing(false);
      }, delay);
    }
  };

  const loadComments = async (chatId: number, messageId: number) => {
    try {
      const commRes = await fetch(`/api/chats/${chatId}/messages/${messageId}/comments`, { headers: { 'Authorization': 'Bearer ' + currentUserId } });
      if (commRes.ok) setThreadComments(await commRes.json());
    } catch (e) {}
  };

  useEffect(() => {
    loadFeed();
    if (!socket) socket = io(window.location.origin, { path: '/socket.io' });

    const handleUpdate = () => {
      loadFeed(true);
      if (activeThreadRef.current) {
        loadComments(activeThreadRef.current.chatId, activeThreadRef.current.id);
      }
    };

    socket.on('global_update', handleUpdate);
    socket.on('wall:post', handleUpdate);

    return () => {
      socket.off('global_update', handleUpdate);
      socket.off('wall:post', handleUpdate);
    };
  }, [currentUserId]);

  useEffect(() => {
    if (activeThread) {
      loadComments(activeThread.chatId, activeThread.id);
    }
  }, [activeThread]);

  useEffect(() => {
    if (commentsScrollRef.current && threadComments.length > 0) {
      commentsScrollRef.current.scrollTop = commentsScrollRef.current.scrollHeight;
    }
  }, [threadComments]);

  const startEditingPost = (post: any) => {
    setEditingPost(post);
    setEditContent(post.content);
  };

  const saveEditedPost = async () => {
    if (!editContent.trim()) return;
    try {
      await fetch(`/api/chats/${editingPost.chatId}/messages/${editingPost.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + currentUserId },
        body: JSON.stringify({ content: editContent })
      });
      loadFeed(true);
    } catch (e) {}
    setEditingPost(null);
  };

  const deleteItem = async (id: number, isComment = false) => {
    try {
      const targetChatId = isComment && activeThread ? activeThread.chatId : posts.find(p => p.id === id)?.chatId;
      if (!targetChatId) return;

      await fetch(`/api/chats/${targetChatId}/messages/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': 'Bearer ' + currentUserId }
      });

      if (isComment) loadComments(activeThread.chatId, activeThread.id);
      else loadFeed(true);
    } catch (e) {}
  };

  const toggleReaction = async (id: number, reaction: string, isComment = false) => {
    setContextMenu(null);

    const updateFn = (item: any) => {
      const newR = { ...(item.reactions || {}) };
      if (item.myReaction === reaction) {
        if (newR[reaction]) {
          newR[reaction].count = Math.max(0, (newR[reaction].count || 1) - 1);
          newR[reaction].users = (newR[reaction].users || []).filter((u: any) => String(u.id) !== String(currentUserId));
        }
        if (!newR[reaction] || newR[reaction].count === 0) delete newR[reaction];
        return { ...item, reactions: newR, myReaction: null };
      } else {
        if (item.myReaction && newR[item.myReaction]) {
          newR[item.myReaction].count = Math.max(0, (newR[item.myReaction].count || 1) - 1);
          newR[item.myReaction].users = (newR[item.myReaction].users || []).filter((u: any) => String(u.id) !== String(currentUserId));
          if (newR[item.myReaction].count === 0) delete newR[item.myReaction];
        }
        if (!newR[reaction]) newR[reaction] = { count: 0, users: [] };
        newR[reaction].count = (newR[reaction].count || 0) + 1;
        const userObj = { id: currentUserId, name: 'U', avatar: '' };
        newR[reaction].users = [userObj, ...(newR[reaction].users || []).filter((u: any) => String(u.id) !== String(currentUserId))];
        return { ...item, reactions: newR, myReaction: reaction };
      }
    };

    if (isComment) {
      setThreadComments(prev => prev.map(c => c.id === id ? updateFn(c) : c));
    } else {
      setPosts(prev => prev.map(p => p.id === id ? updateFn(p) : p));
    }

    try {
      const targetChatId = isComment && activeThread ? activeThread.chatId : posts.find(p => p.id === id)?.chatId;
      if (!targetChatId) return;

      await fetch(`/api/chats/${targetChatId}/messages/${id}/reaction`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + currentUserId },
        body: JSON.stringify({ reaction })
      });

      if (isComment) {
        loadComments(activeThread.chatId, activeThread.id);
      } else {
        loadFeed(true);
      }
    } catch (e) {}
  };

  const handleSendComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentContent.trim() || !activeThread) return;

    const tempContent = commentContent.trim();
    const finalContent = commentReplyingTo
      ? `> ${stripQuotedPrefix(commentReplyingTo.content)}${DOUBLE_NL}${tempContent}`
      : tempContent;

    setCommentContent('');
    setCommentReplyingTo(null);

    try {
      await fetch(`/api/chats/${activeThread.chatId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + currentUserId },
        body: JSON.stringify({ content: finalContent, parentId: activeThread.id })
      });
      loadComments(activeThread.chatId, activeThread.id);
    } catch (error) {}
  };

  const handleCommentFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeThread) return;

    setIsCommentUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', 'mesogram-cloud');

    try {
      const res = await fetch('https://api.cloudinary.com/v1_1/wrwmuyjl/auto/upload', { method: 'POST', body: formData });
      const data = await res.json();

      if (data.secure_url) {
        await fetch(`/api/chats/${activeThread.chatId}/messages`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + currentUserId },
          body: JSON.stringify({ content: `[MEDIA] ${data.secure_url}`, parentId: activeThread.id })
        });
        loadComments(activeThread.chatId, activeThread.id);
      }
    } catch (err: any) {}
    finally {
      setIsCommentUploading(false);
      if (commentFileInputRef.current) commentFileInputRef.current.value = '';
    }
  };

  const downloadImage = async (url: string) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const objectUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = `mesogram_photo_${Date.now()}.jpg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(objectUrl);
    } catch (e) {
      window.open(url, '_blank');
    }
  };

  const openGlobalMenu = (e: React.MouseEvent | React.TouchEvent, item: any, type: 'post' | 'comment') => {
    e.stopPropagation();
    e.preventDefault();

    let clientX, clientY;
    if ('touches' in e && e.touches.length > 0) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = (e as React.MouseEvent).clientX;
      clientY = (e as React.MouseEvent).clientY;
    }

    setContextMenu({ id: item.id, x: clientX, y: clientY, type, item });
  };

  const openImageGallery = (urls: string[], currentIndex: number = 0) => {
    setFullScreenGallery({ urls, currentIndex });
    setGalleryZoom(1);
    setGalleryPan({ x: 0, y: 0 });
  };

  const handleGalleryTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const touch1 = e.touches[0];
      const touch2 = e.touches[1];
      const distance = Math.hypot(
        touch2.clientX - touch1.clientX,
        touch2.clientY - touch1.clientY
      );
      galleryTouchStartRef.current = {
        x: (touch1.clientX + touch2.clientX) / 2,
        y: (touch1.clientY + touch2.clientY) / 2,
        distance
      };
    } else if (e.touches.length === 1) {
      galleryTouchStartRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
        distance: 0
      };
    }
  };

  const handleGalleryTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && fullScreenGallery) {
      const touch1 = e.touches[0];
      const touch2 = e.touches[1];
      const distance = Math.hypot(
        touch2.clientX - touch1.clientX,
        touch2.clientY - touch1.clientY
      );
      const newZoom = Math.max(1, Math.min(4, (distance / galleryTouchStartRef.current.distance) * galleryZoom));
      setGalleryZoom(newZoom);
    }
  };

  const nextGalleryImage = () => {
    if (fullScreenGallery && fullScreenGallery.currentIndex < fullScreenGallery.urls.length - 1) {
      setFullScreenGallery({
        ...fullScreenGallery,
        currentIndex: fullScreenGallery.currentIndex + 1
      });
      setGalleryZoom(1);
      setGalleryPan({ x: 0, y: 0 });
    }
  };

  const prevGalleryImage = () => {
    if (fullScreenGallery && fullScreenGallery.currentIndex > 0) {
      setFullScreenGallery({
        ...fullScreenGallery,
        currentIndex: fullScreenGallery.currentIndex - 1
      });
      setGalleryZoom(1);
      setGalleryPan({ x: 0, y: 0 });
    }
  };

  const uniqueChannels = Array.from(
    new Map(
      posts
        .filter(p => p.chatId && p.channelName)
        .map(p => [String(p.chatId), { id: String(p.chatId), name: p.channelName }])
    ).values()
  );

  const visiblePosts =
    selectedChannelId === 'all'
      ? posts
      : posts.filter(p => String(p.chatId) === selectedChannelId);

  const activeThreadContent = activeThread ? parseContent(activeThread.content) : null;

  const handleHeaderTap = () => {
    if (mainScrollRef.current && mainScrollRef.current.scrollTop > 40) {
      mainScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      loadFeed(false);
    }
  };

  return (
    <div
      className="flex h-[100dvh] flex-col bg-[#f5f5f7] dark:bg-[#161618] transition-colors duration-300 font-sans relative overflow-hidden selection:bg-[#1d1d1f]/20 dark:selection:bg-[#f5f5f7]/20 animate-in fade-in duration-300 ease-out"
      onClick={() => setContextMenu(null)}
    >
      <WallModals
        t={t}
        currentUserId={currentUserId}
        fullScreenGallery={fullScreenGallery}
        setFullScreenGallery={setFullScreenGallery}
        galleryZoom={galleryZoom}
        galleryPan={galleryPan}
        handleGalleryTouchStart={handleGalleryTouchStart}
        handleGalleryTouchMove={handleGalleryTouchMove}
        nextGalleryImage={nextGalleryImage}
        prevGalleryImage={prevGalleryImage}
        fullScreenImage={fullScreenImage}
        setFullScreenImage={setFullScreenImage}
        downloadImage={downloadImage}
        editingPost={editingPost}
        setEditingPost={setEditingPost}
        editContent={editContent}
        setEditContent={setEditContent}
        saveEditedPost={saveEditedPost}
        contextMenu={contextMenu}
        setContextMenu={setContextMenu}
        toggleReaction={toggleReaction}
        setCommentReplyingTo={setCommentReplyingTo}
        startEditingPost={startEditingPost}
        deleteItem={deleteItem}
      />

      {/* ЛЕТАЮЩАЯ ШАПКА-ОСТРОВ */}
      <header className="fixed top-0 left-0 right-0 px-4 pt-12 pb-5 bg-gradient-to-b from-[#f5f5f7] via-[#f5f5f7]/85 to-transparent dark:from-[#161618] dark:via-[#161618]/85 dark:to-transparent z-20 pointer-events-none flex flex-col gap-3">
        <div className="flex justify-between items-center relative pointer-events-auto">
          <button
            type="button"
            onClick={() => loadFeed(false)}
            className="w-[38px] h-[38px] shrink-0 rounded-full bg-white/85 dark:bg-[#222224]/85 border border-black/[0.06] dark:border-white/[0.08] backdrop-blur-xl shadow-[0_4px_16px_rgba(0,0,0,0.06)] dark:shadow-[0_4px_16px_rgba(0,0,0,0.35)] flex items-center justify-center text-[#1d1d1f] dark:text-[#f5f5f7] active:scale-90 transition-transform"
            aria-label={t.refresh}
          >
            <RefreshCw size={17} strokeWidth={2.2} className={isRefreshing ? 'animate-spin' : ''} />
          </button>

          <button
            type="button"
            onClick={handleHeaderTap}
            className="absolute left-1/2 -translate-x-1/2 h-[38px] px-4 rounded-full bg-white/85 dark:bg-[#222224]/85 border border-black/[0.06] dark:border-white/[0.08] backdrop-blur-xl shadow-[0_4px_16px_rgba(0,0,0,0.06)] dark:shadow-[0_4px_16px_rgba(0,0,0,0.35)] flex items-center justify-center active:scale-95 transition-transform select-none"
          >
            {isRefreshing ? (
              <div key="updating" className="flex items-center gap-2 animate-in fade-in duration-200">
                <Loader2 size={14} strokeWidth={2.4} className="animate-spin text-[#1d1d1f] dark:text-[#f5f5f7] opacity-80" />
                <span className="text-[14px] font-semibold tracking-tight text-[#1d1d1f] dark:text-[#f5f5f7]">
                  {t.updating}
                </span>
              </div>
            ) : (
              <div key="ready" className="flex items-center gap-1.5 animate-in fade-in zoom-in-95 duration-200">
                <span className="w-[5px] h-[5px] rounded-full bg-[#1d1d1f] dark:bg-[#f5f5f7] opacity-90" />
                <span className="text-[14px] font-bold uppercase tracking-[0.2em] pl-[0.06em] bg-gradient-to-b from-[#1d1d1f] to-[#1d1d1f]/65 dark:from-[#ffffff] dark:to-[#ffffff]/65 bg-clip-text text-transparent">
                  {t.wall}
                </span>
              </div>
            )}
          </button>

          <div className="w-[38px] h-[38px] shrink-0" />
        </div>

        {/* ПАРЯЩИЕ ФИЛЬТРЫ КАНАЛОВ */}
        {uniqueChannels.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 pointer-events-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={() => {
                setSelectedChannelId('all');
                mainScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium whitespace-nowrap backdrop-blur-xl transition-all active:scale-95 ${
                selectedChannelId === 'all'
                  ? 'bg-[#1d1d1f] dark:bg-[#f5f5f7] text-[#f5f5f7] dark:text-[#1d1d1f] shadow-sm'
                  : 'bg-white/80 dark:bg-[#222224]/85 text-[#86868b] dark:text-[#98989d] border border-black/[0.05] dark:border-white/[0.06]'
              }`}
            >
              {t.filterAll}
            </button>
            {uniqueChannels.map(ch => {
              const isActive = selectedChannelId === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => {
                    setSelectedChannelId(ch.id);
                    mainScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium whitespace-nowrap backdrop-blur-xl transition-all active:scale-95 ${
                    isActive
                      ? 'bg-[#1d1d1f] dark:bg-[#f5f5f7] text-[#f5f5f7] dark:text-[#1d1d1f] shadow-sm'
                      : 'bg-white/80 dark:bg-[#222224]/85 text-[#86868b] dark:text-[#98989d] border border-black/[0.05] dark:border-white/[0.06]'
                  }`}
                >
                  {ch.name}
                </button>
              );
            })}
          </div>
        )}
      </header>

      {/* ВОЗДУШНАЯ ЛЕНТА ПОСТОВ */}
      <main
        ref={mainScrollRef}
        className={`flex-1 overflow-y-auto scroll-smooth px-3 pb-28 ${
          uniqueChannels.length > 1 ? 'pt-[148px]' : 'pt-[108px]'
        }`}
      >
        <div className="flex flex-col gap-4 w-full max-w-[520px] mx-auto">
          {isLoading ? (
            <div className="flex justify-center items-center py-24">
              <Loader2 size={30} className="animate-spin text-[#86868b] dark:text-[#98989d]" />
            </div>
          ) : visiblePosts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-28 px-6 text-center">
              <div className="w-16 h-16 bg-white dark:bg-[#222224] rounded-full flex items-center justify-center mb-5 shadow-[0_6px_24px_rgba(0,0,0,0.05)] border border-black/5 dark:border-white/5">
                <Users size={28} className="text-[#86868b] dark:text-[#98989d]" />
              </div>
              <p className="text-[#86868b] dark:text-[#98989d] text-[14px] font-medium leading-relaxed max-w-[260px]">
                {t.emptyDesc}
              </p>
            </div>
          ) : (
            visiblePosts.map((post) => (
              <WallPostCard
                key={post.id}
                post={post}
                lang={lang}
                t={t}
                openImageGallery={openImageGallery}
                setFullScreenImage={setFullScreenImage}
                openGlobalMenu={openGlobalMenu}
                toggleReaction={toggleReaction}
                setActiveThread={setActiveThread}
                loadComments={loadComments}
              />
            ))
          )}
        </div>
      </main>

      <WallCommentsModal
        activeThread={activeThread}
        setActiveThread={setActiveThread}
        activeThreadContent={activeThreadContent}
        t={t}
        commentsScrollRef={commentsScrollRef}
        threadComments={threadComments}
        setContextMenu={setContextMenu}
        openImageGallery={openImageGallery}
        openGlobalMenu={openGlobalMenu}
        toggleReaction={toggleReaction}
        commentReplyingTo={commentReplyingTo}
        setCommentReplyingTo={setCommentReplyingTo}
        handleSendComment={handleSendComment}
        commentFileInputRef={commentFileInputRef}
        handleCommentFileUpload={handleCommentFileUpload}
        isCommentUploading={isCommentUploading}
        commentContent={commentContent}
        setCommentContent={setCommentContent}
      />

      {/* ЛЕТАЮЩАЯ НИЖНЯЯ НАВИГАЦИЯ (КАК В ЧАТАХ) */}
      <nav className="fixed bottom-0 left-0 right-0 px-6 pt-6 pb-6 bg-gradient-to-t from-[#f5f5f7] via-[#f5f5f7]/80 to-transparent dark:from-[#161618] dark:via-[#161618]/80 dark:to-transparent pointer-events-none z-20">
        <div className="max-w-[310px] mx-auto flex items-center justify-center gap-4 pointer-events-auto">
          <Link href="/">
            <a className="flex-1 flex items-center justify-center gap-2 py-2.5 px-5 rounded-full bg-white/80 dark:bg-[#222224]/85 text-[#86868b] dark:text-[#98989d] hover:text-[#1d1d1f] dark:hover:text-[#f5f5f7] border border-black/[0.05] dark:border-white/[0.06] backdrop-blur-xl shadow-[0_4px_16px_rgba(0,0,0,0.06)] dark:shadow-[0_4px_16px_rgba(0,0,0,0.35),inset_0_1px_1px_rgba(255,255,255,0.05)] transition-all duration-300 ease-out active:scale-90">
              <MessageSquare size={19} strokeWidth={1.8} />
              <span className="text-[13px] font-medium tracking-tight">{t.chats}</span>
            </a>
          </Link>
          <Link href="/wall">
            <a className="flex-1 flex items-center justify-center gap-2 py-2.5 px-5 rounded-full bg-white/95 dark:bg-[#2c2c2e]/95 text-[#1d1d1f] dark:text-[#f5f5f7] shadow-[0_8px_24px_rgba(0,0,0,0.1)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.45),inset_0_1px_1px_rgba(255,255,255,0.12)] border border-black/[0.06] dark:border-white/[0.1] backdrop-blur-xl transition-all duration-300 ease-out active:scale-90 animate-in zoom-in-95">
              <Users size={19} fill="currentColor" strokeWidth={1.8} />
              <span className="text-[13px] font-semibold tracking-tight">{t.wall}</span>
            </a>
          </Link>
        </div>
      </nav>
    </div>
  );
}
