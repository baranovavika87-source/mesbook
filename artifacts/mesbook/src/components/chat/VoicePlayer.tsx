import type React from 'react';
import { useState, useRef, useEffect, useMemo } from 'react';
import { Play, Pause, Check, Clock, X } from 'lucide-react';
import { formatSecTimer } from './chatUtils';

interface VoicePlayerProps {
  msgId?: number;
  url: string;
  isMe: boolean;
  timeStr: string;
  readStatus: boolean;
  isSaved: boolean;
  fixedDuration: number;
  isSending?: boolean;
  isUploading?: boolean;
  uploadProgress?: number;
  onCancel?: () => void;
}

const BARS_COUNT = 30;
const SPEEDS = [1, 1.5, 2] as const;

const generateWaveform = (seedStr: string) => {
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const bars: number[] = [];
  for (let i = 0; i < BARS_COUNT; i++) {
    hash ^= hash << 13;
    hash ^= hash >>> 17;
    hash ^= hash << 5;
    const val = (Math.abs(hash) % 75) + 22;
    bars.push(val);
  }
  return bars;
};

export const VoicePlayer = ({
  msgId,
  url,
  isMe,
  timeStr,
  readStatus,
  isSaved,
  fixedDuration,
  isSending,
  isUploading,
  uploadProgress = 15,
  onCancel
}: VoicePlayerProps) => {
  const playerId = `voice-${msgId || url}`;
  const audioRef = useRef<HTMLAudioElement>(null);
  const waveRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const isScrubbingRef = useRef(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState<number>(fixedDuration || 0);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [speedIdx, setSpeedIdx] = useState<number>(0);

  const bars = useMemo(() => generateWaveform(url || String(msgId || 'voice')), [url, msgId]);

  useEffect(() => {
    if (fixedDuration > 0 && duration === 0) {
      setDuration(fixedDuration);
    }
  }, [fixedDuration]);

  useEffect(() => {
    const handleOtherPlay = (e: Event) => {
      const custom = e as CustomEvent<{ id: string }>;
      if (custom.detail?.id !== playerId && audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
        setIsPlaying(false);
      }
    };
    window.addEventListener('meso_media_play', handleOtherPlay);
    return () => {
      window.removeEventListener('meso_media_play', handleOtherPlay);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [playerId]);

  useEffect(() => {
    if (!isPlaying) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }
    const tick = () => {
      if (audioRef.current && !isScrubbingRef.current) {
        setCurrentTime(audioRef.current.currentTime || 0);
        if (audioRef.current.duration && isFinite(audioRef.current.duration)) {
          setDuration(audioRef.current.duration);
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying]);

  const togglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isUploading) {
      onCancel?.();
      return;
    }
    const audio = audioRef.current;
    if (!audio || !url || url === 'loading') return;

    if (audio.paused) {
      window.dispatchEvent(new CustomEvent('meso_media_play', { detail: { id: playerId } }));
      audio.playbackRate = SPEEDS[speedIdx];
      audio.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  };

  const cycleSpeed = (e: React.MouseEvent) => {
    e.stopPropagation();
    const nextIdx = (speedIdx + 1) % SPEEDS.length;
    setSpeedIdx(nextIdx);
    if (audioRef.current) {
      audioRef.current.playbackRate = SPEEDS[nextIdx];
    }
  };

  const seekAtClientX = (clientX: number) => {
    const waveEl = waveRef.current;
    const audio = audioRef.current;
    const total = (audio && isFinite(audio.duration) && audio.duration > 0) ? audio.duration : duration;
    if (!waveEl || !total) return;

    const rect = waveEl.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const targetTime = ratio * total;
    setCurrentTime(targetTime);
    if (audio && url && url !== 'loading') {
      try {
        audio.currentTime = targetTime;
      } catch (err) {}
    }
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    if (isUploading) return;
    isScrubbingRef.current = true;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    seekAtClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isScrubbingRef.current) return;
    e.stopPropagation();
    seekAtClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!isScrubbingRef.current) return;
    e.stopPropagation();
    isScrubbingRef.current = false;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch (err) {}
  };

  const totalDuration = duration || fixedDuration || 0;
  const progress = totalDuration > 0 ? Math.min(1, currentTime / totalDuration) : 0;
  const displaySec = isPlaying || currentTime > 0 ? currentTime : totalDuration;

  const circ = 113.1;
  const dashOffset = circ - (circ * Math.min(100, Math.max(8, uploadProgress))) / 100;

  return (
    <div
      className="flex items-center gap-2.5 px-3 py-2.5 min-w-[235px] max-w-[295px] select-none"
      onClick={(e) => e.stopPropagation()}
    >
      {url && url !== 'loading' && (
        <audio
          ref={audioRef}
          src={url}
          preload="metadata"
          onLoadedMetadata={() => {
            if (audioRef.current && isFinite(audioRef.current.duration) && audioRef.current.duration > 0) {
              setDuration(audioRef.current.duration);
            }
          }}
          onEnded={() => {
            setIsPlaying(false);
            setCurrentTime(0);
          }}
          onPause={() => setIsPlaying(false)}
          onPlay={() => setIsPlaying(true)}
        />
      )}

      <button
        type="button"
        onClick={togglePlay}
        className={`relative w-[42px] h-[42px] rounded-full shrink-0 flex items-center justify-center active:scale-90 transition-transform ${
          isMe
            ? 'bg-[#f5f5f7] text-[#1d1d1f] dark:bg-[#161618] dark:text-[#f5f5f7]'
            : 'bg-[#1d1d1f] text-[#f5f5f7] dark:bg-[#f5f5f7] dark:text-[#1d1d1f]'
        }`}
      >
        {isUploading ? (
          <>
            <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none" viewBox="0 0 42 42">
              <circle cx="21" cy="21" r="18" fill="none" stroke="currentColor" strokeWidth="2.5" className="opacity-20" />
              <circle
                cx="21"
                cy="21"
                r="18"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray={circ}
                strokeDashoffset={dashOffset}
                className="transition-all duration-150"
              />
            </svg>
            <X size={18} strokeWidth={2.5} className="relative z-10" />
          </>
        ) : isPlaying ? (
          <Pause size={18} fill="currentColor" strokeWidth={0} />
        ) : (
          <Play size={18} fill="currentColor" strokeWidth={0} className="ml-0.5" />
        )}
      </button>

      <div className="flex flex-col flex-1 min-w-0 gap-1.5">
        <div
          ref={waveRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="flex items-center gap-[2.5px] h-[24px] cursor-pointer touch-none"
        >
          {bars.map((height, idx) => {
            const barPos = (idx + 0.5) / BARS_COUNT;
            const isFilled = barPos <= progress;
            return (
              <div
                key={idx}
                className={`flex-1 rounded-full transition-colors duration-75 ${
                  isFilled
                    ? (isMe ? 'bg-[#f5f5f7] dark:bg-[#1d1d1f]' : 'bg-[#1d1d1f] dark:bg-[#f5f5f7]')
                    : (isMe ? 'bg-[#f5f5f7]/30 dark:bg-[#1d1d1f]/25' : 'bg-[#1d1d1f]/20 dark:bg-[#f5f5f7]/25')
                }`}
                style={{ height: `${height}%` }}
              />
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px] leading-none">
          <div className="flex items-center gap-1.5">
            <span className={`font-medium tabular-nums ${isMe ? 'opacity-80' : 'text-[#86868b] dark:text-[#98989d]'}`}>
              {formatSecTimer(displaySec)}
            </span>
            {(isPlaying || speedIdx > 0) && !isUploading && (
              <button
                type="button"
                onClick={cycleSpeed}
                className={`px-1.5 py-[2px] rounded-full text-[10px] font-bold tracking-tight active:scale-90 transition-transform ${
                  isMe
                    ? 'bg-white/20 dark:bg-black/15 text-current'
                    : 'bg-black/10 dark:bg-white/15 text-[#1d1d1f] dark:text-[#f5f5f7]'
                }`}
              >
                {SPEEDS[speedIdx]}x
              </button>
            )}
          </div>

          <span className={`inline-flex items-center gap-1 text-[10px] pointer-events-none select-none ${isMe ? 'opacity-65 text-current' : 'text-[#86868b] dark:text-[#98989d]'}`}>
            {timeStr}
            {isMe && (
              (isUploading || isSending)
                ? <Clock size={10} strokeWidth={2.5} className="ml-0.5" />
                : <span className="flex -space-x-1 ml-0.5"><Check size={11} strokeWidth={2.5} />{(readStatus || isSaved) ? <Check size={11} strokeWidth={2.5} /> : null}</span>
            )}
          </span>
        </div>
      </div>
    </div>
  );
};
