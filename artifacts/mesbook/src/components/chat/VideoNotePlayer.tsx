import type React from 'react';
import { useState, useRef, useEffect } from 'react';
import { X, Check, Clock, VolumeX } from 'lucide-react';
import { formatSecTimer } from './chatUtils';

interface VideoNotePlayerProps {
  msgId: number;
  url: string;
  isMe: boolean;
  isChannel: boolean;
  isOnlyVideoNote: boolean;
  timeStr: string;
  readStatus: boolean;
  isSaved: boolean;
  fixedDuration: number;
  isSending?: boolean;
  isUploading?: boolean;
  uploadProgress?: number;
  isExpanded: boolean;
  onToggleExpand: (expanded: boolean) => void;
  onCancel?: () => void;
}

export const VideoNotePlayer = ({
  msgId,
  url,
  isMe,
  isChannel,
  isOnlyVideoNote,
  timeStr,
  readStatus,
  isSaved,
  fixedDuration,
  isSending,
  isUploading,
  uploadProgress = 15,
  isExpanded,
  onToggleExpand,
  onCancel
}: VideoNotePlayerProps) => {
  const playerId = `video-${msgId}`;
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const rafRef = useRef<number | null>(null);

  const [isVisible, setIsVisible] = useState(true);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(fixedDuration || 0);

  useEffect(() => {
    if (fixedDuration > 0 && duration === 0) {
      setDuration(fixedDuration);
    }
  }, [fixedDuration]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries[0]?.isIntersecting ?? true;
        setIsVisible(visible);
        const vid = videoRef.current;
        if (!vid) return;
        if (!visible) {
          vid.pause();
          if (isExpanded) onToggleExpand(false);
        } else if (!isExpanded) {
          vid.muted = true;
          vid.play().catch(() => {});
        }
      },
      { rootMargin: '120px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [isExpanded, onToggleExpand]);

  useEffect(() => {
    const handleOtherPlay = (e: Event) => {
      const custom = e as CustomEvent<{ id: string }>;
      if (custom.detail?.id !== playerId && isExpanded) {
        if (videoRef.current) {
          videoRef.current.muted = true;
          videoRef.current.loop = true;
          if (isVisible) videoRef.current.play().catch(() => {});
        }
        setProgress(0);
        onToggleExpand(false);
      }
    };
    window.addEventListener('meso_media_play', handleOtherPlay);
    return () => window.removeEventListener('meso_media_play', handleOtherPlay);
  }, [playerId, isExpanded, isVisible, onToggleExpand]);

  useEffect(() => {
    if (!isExpanded) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (videoRef.current) {
        videoRef.current.muted = true;
        videoRef.current.loop = true;
        if (isVisible) videoRef.current.play().catch(() => {});
        else videoRef.current.pause();
      }
      setProgress(0);
      setCurrentTime(0);
      return;
    }

    const tick = () => {
      const vid = videoRef.current;
      if (vid) {
        const dur = isFinite(vid.duration) && vid.duration > 0 ? vid.duration : (duration || fixedDuration || 1);
        setDuration(dur);
        setCurrentTime(vid.currentTime || 0);
        setProgress(Math.min(1, Math.max(0, (vid.currentTime || 0) / dur)));
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isExpanded, isVisible, duration, fixedDuration]);

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isUploading) return;
    const vid = videoRef.current;

    if (!isExpanded) {
      window.dispatchEvent(new CustomEvent('meso_media_play', { detail: { id: playerId } }));
      if (vid) {
        vid.currentTime = 0;
        vid.muted = false;
        vid.loop = false;
        vid.play().catch(() => {});
      }
      onToggleExpand(true);
    } else {
      if (vid) {
        vid.muted = true;
        vid.loop = true;
        vid.play().catch(() => {});
      }
      onToggleExpand(false);
    }
  };

  const handleEnded = () => {
    if (isExpanded) {
      const vid = videoRef.current;
      if (vid) {
        vid.muted = true;
        vid.loop = true;
        vid.currentTime = 0;
        vid.play().catch(() => {});
      }
      setProgress(0);
      onToggleExpand(false);
    }
  };

  const uploadCirc = 150.8;
  const uploadOffset = uploadCirc - (uploadCirc * Math.min(100, Math.max(8, uploadProgress))) / 100;

  const ringR = 48.2;
  const ringCirc = 2 * Math.PI * ringR;
  const ringOffset = ringCirc * (1 - progress);

  const displaySec = isExpanded ? currentTime : (duration || fixedDuration || 0);

  return (
    <div ref={containerRef} className={`${isOnlyVideoNote ? '' : 'p-1.5'} flex justify-center`}>
      <div
        className={`relative inline-block transition-[width,height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer select-none ${
          isExpanded
            ? 'w-[min(325px,84vw)] h-[min(325px,84vw)] z-50'
            : 'w-[225px] h-[225px] z-10'
        }`}
        onClick={handleToggle}
      >
        <div className={`w-full h-full rounded-full overflow-hidden bg-black relative ${isExpanded ? 'shadow-2xl' : 'shadow-sm'}`}>
          {url && url !== 'loading' && (
            <video
              ref={videoRef}
              src={url}
              autoPlay
              loop={!isExpanded}
              muted={!isExpanded}
              playsInline
              preload="metadata"
              onLoadedMetadata={() => {
                if (videoRef.current && isFinite(videoRef.current.duration) && videoRef.current.duration > 0) {
                  setDuration(videoRef.current.duration);
                }
              }}
              onEnded={handleEnded}
              className="w-full h-full rounded-full object-cover"
            />
          )}

          {isUploading && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/30">
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onCancel?.(); }}
                className="w-14 h-14 rounded-full bg-black/65 flex items-center justify-center text-white relative active:scale-90 transition-transform"
              >
                <svg className="absolute inset-0 w-14 h-14 -rotate-90 pointer-events-none" viewBox="0 0 56 56">
                  <circle cx="28" cy="28" r="24" fill="none" stroke="white" strokeWidth="2.5" className="opacity-20" />
                  <circle
                    cx="28"
                    cy="28"
                    r="24"
                    fill="none"
                    stroke="white"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeDasharray={uploadCirc}
                    strokeDashoffset={uploadOffset}
                  />
                </svg>
                <X size={22} strokeWidth={2.5} className="relative z-10" />
              </button>
            </div>
          )}
        </div>

        {isExpanded && !isUploading && (
          <svg
            className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none z-20"
            viewBox="0 0 100 100"
          >
            <circle cx="50" cy="50" r={ringR} fill="none" stroke="white" strokeWidth="2.2" className="opacity-25" />
            <circle
              cx="50"
              cy="50"
              r={ringR}
              fill="none"
              stroke="white"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeDasharray={ringCirc}
              strokeDashoffset={ringOffset}
            />
          </svg>
        )}

        <div className="absolute bottom-1 left-1 z-20 bg-black/65 text-white px-2.5 py-0.5 rounded-full text-[11px] font-medium tabular-nums flex items-center gap-1 pointer-events-none">
          <span>{formatSecTimer(displaySec)}</span>
          {!isExpanded && <VolumeX size={11} strokeWidth={2.4} className="opacity-85" />}
        </div>

        <div className="absolute bottom-1 right-1 z-20 bg-black/65 text-white px-2.5 py-0.5 rounded-full text-[11px] font-medium flex items-center gap-1 pointer-events-none">
          <span>{timeStr}</span>
          {isMe && !isChannel && (
            (isUploading || isSending)
              ? <Clock size={11} strokeWidth={2.5} className="ml-0.5" />
              : <div className="flex -space-x-1 ml-0.5"><Check size={10} strokeWidth={3} />{(readStatus || isSaved) ? <Check size={10} strokeWidth={3} /> : null}</div>
          )}
        </div>
      </div>
    </div>
  );
};
