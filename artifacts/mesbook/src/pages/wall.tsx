import type React from 'react';
import { useState, useEffect, useRef } from 'react';
import { Link } from 'wouter';
import { MessageSquare, Users, Loader2 } from 'lucide-react';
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

  const [contextMenu, setContextMenu] = useState<{ id: number, x: number, y: number, type: 'post' | 'comment', item: any } | null>(null);

  const activeThreadRef = useRef<any>(null);
  useEffect(() => {
    activeThreadRef.current = activeThread;
  }, [activeThread]);

  const loadFeed = async (silent = false) => {
    if (!silent) setIsLoading(true);
    try {
      const res = await fetch('/api/wall/feed', { headers: { 'Authorization': 'Bearer ' + currentUserId } });
      if (res.ok) setPosts(await res.json());
    } catch (e) {}
    if (!silent) setIsLoading(false);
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
      else loadFeed();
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

  const activeThreadContent = activeThread ? parseContent(activeThread.content) : null;

  return (
    <div className="flex h-[100dvh] flex-col bg-[#f5f5f7] dark:bg-[#161618] transition-colors duration-300 font-sans relative overflow-hidden selection:bg-[#1d1d1f]/20 dark:selection:bg-[#f5f5f7]/20 animate-in fade-in duration-300 ease-out" onClick={() => setContextMenu(null)}>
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

      <header className="flex justify-between items-center px-5 pt-12 pb-3.5 bg-white/80 dark:bg-[#161618]/80 sticky top-0 z-10 border-b border-black/5 dark:border-white/5 backdrop-blur-xl">
        <button onClick={() => loadFeed(false)} className="text-[#86868b] dark:text-[#98989d] hover:text-[#1d1d1f] dark:hover:text-[#f5f5f7] text-[15px] font-medium active:scale-95 transition-all w-[80px] text-left">
          {t.refresh}
        </button>
        <h1 className="text-[#1d1d1f] dark:text-[#f5f5f7] text-[18px] font-semibold absolute left-1/2 -translate-x-1/2 tracking-tight">
          {t.wall}
        </h1>
        <div className="w-[80px]"></div>
      </header>

      <main className="flex-1 overflow-y-auto pt-5 pb-20">
        <div className="flex flex-col w-[78%] max-w-[300px] mx-auto">
          {isLoading ? (
            <div className="flex justify-center items-center py-24"><Loader2 size={32} className="animate-spin text-[#86868b] dark:text-[#98989d]" /></div>
          ) : posts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-32 px-4 text-center">
              <div className="w-16 h-16 bg-white dark:bg-[#222224] rounded-full flex items-center justify-center mb-5 shadow-[0_4px_20px_rgba(0,0,0,0.05)] border border-black/5 dark:border-white/5">
                <Users size={28} className="text-[#86868b] dark:text-[#98989d]" />
              </div>
              <p className="text-[#86868b] dark:text-[#98989d] text-[14px] font-medium leading-relaxed">
                {t.emptyDesc}
              </p>
            </div>
          ) : (
            posts.map((post) => (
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

      <nav className="border-t border-black/[0.06] dark:border-white/[0.06] px-6 pt-3 pb-6 bg-white/70 dark:bg-[#161618]/70 backdrop-blur-2xl z-20">
        <div className="max-w-[310px] mx-auto flex items-center justify-center gap-5">
          <Link href="/">
            <a className="flex-1 flex items-center justify-center gap-2 py-2.5 px-5 rounded-full bg-white/55 dark:bg-[#222224]/75 text-[#86868b] dark:text-[#98989d] hover:text-[#1d1d1f] dark:hover:text-[#f5f5f7] border border-black/[0.05] dark:border-white/[0.06] backdrop-blur-xl shadow-[0_2px_10px_rgba(0,0,0,0.03)] dark:shadow-[inset_0_1px_1px_rgba(255,255,255,0.05)] transition-all duration-300 ease-out active:scale-90">
              <MessageSquare size={19} strokeWidth={1.8} />
              <span className="text-[13px] font-medium tracking-tight">{t.chats}</span>
            </a>
          </Link>
          <Link href="/wall">
            <a className="flex-1 flex items-center justify-center gap-2 py-2.5 px-5 rounded-full bg-white/95 dark:bg-[#2c2c2e]/95 text-[#1d1d1f] dark:text-[#f5f5f7] shadow-[0_4px_16px_rgba(0,0,0,0.08)] dark:shadow-[0_4px_16px_rgba(0,0,0,0.35),inset_0_1px_1px_rgba(255,255,255,0.12)] border border-black/[0.06] dark:border-white/[0.1] backdrop-blur-xl transition-all duration-300 ease-out active:scale-90 animate-in zoom-in-95">
              <Users size={19} fill="currentColor" strokeWidth={1.8} />
              <span className="text-[13px] font-semibold tracking-tight">{t.wall}</span>
            </a>
          </Link>
        </div>
      </nav>
    </div>
  );
}
