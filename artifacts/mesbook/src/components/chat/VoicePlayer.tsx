import { useState, useRef, useEffect } from 'react';
import { X, Square, Play, Clock, Check } from 'lucide-react';
import { formatSecTimer } from './chatUtils';

export const VoicePlayer = ({ url, isMe, timeStr, readStatus, isSaved, fixedDuration, isSending, isUploading, uploadProgress = 15, onCancel }: any) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [duration, setDuration] = useState(fixedDuration || 0);

  const isLoading = Boolean(isUploading) || url === 'loading';
  const circumference = 113.1;
  const strokeOffset = circumference - (circumference * Math.min(100, Math.max(8, uploadProgress))) / 100;

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || url === 'loading') return;
    const updateProgress = () => {
      const currentDur = fixedDuration || audio.duration;
      if (currentDur && isFinite(currentDur)) setProgress((audio.currentTime / currentDur) * 100);
    };
    const onEnd = () => { setIsPlaying(false); setProgress(0); };
    const onLoadedMetadata = () => {
      if (fixedDuration) return;
      if (audio.duration === Infinity) {
        audio.currentTime = 1e10;
        audio.addEventListener('seeked', function onLoadSeek() {
          audio.currentTime = 0; setDuration(audio.duration);
          audio.removeEventListener('seeked', onLoadSeek);
        });
      } else setDuration(audio.duration);
    };
    audio.addEventListener('timeupdate', updateProgress);
    audio.addEventListener('ended', onEnd);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    return () => {
      audio.removeEventListener('timeupdate', updateProgress);
      audio.removeEventListener('ended', onEnd);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
    };
  }, [fixedDuration, url]);

  const togglePlay = (e: any) => {
    e.stopPropagation();
    if (isLoading) {
      if (onCancel) onCancel();
      return;
    }
    if (audioRef.current) {
      if (isPlaying) audioRef.current.pause(); else audioRef.current.play();
      setIsPlaying(!isPlaying);
    }
  };

  const bars = [2, 4, 3, 5, 7, 8, 6, 4, 5, 3, 2, 4, 6, 5, 7, 8, 6, 4, 2, 3, 5, 4, 2];

  return (
    <div className="flex items-center gap-3 px-3 py-2 w-[264px] relative">
      <button
        onClick={togglePlay}
        className={`w-11 h-11 shrink-0 rounded-full flex items-center justify-center transition-transform active:scale-95 relative ${
          isMe ? 'bg-white dark:bg-[#161618] text-[#1d1d1f] dark:text-[#f5f5f7]' : 'bg-[#1d1d1f] dark:bg-[#f5f5f7] text-[#f5f5f7] dark:text-[#1d1d1f]'
        }`}
      >
        {isLoading ? (
          <>
            <svg className="absolute inset-0 w-11 h-11 -rotate-90 pointer-events-none" viewBox="0 0 44 44">
              <circle cx="22" cy="22" r="18" fill="none" stroke="currentColor" strokeWidth="2.5" className="opacity-20" />
              <circle
                cx="22" cy="22" r="18" fill="none" stroke="currentColor" strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                className="transition-all duration-200"
              />
            </svg>
            <X size={18} strokeWidth={2.5} className="relative z-10" />
          </>
        ) : isPlaying ? (
          <Square size={16} fill="currentColor" />
        ) : (
          <Play size={18} fill="currentColor" className="ml-1" />
        )}
      </button>

      <div className="flex-1 flex flex-col justify-center">
        <div className="flex items-end gap-[2px] h-6 w-full mt-1">
          {bars.map((h, i) => (
            <div
              key={i}
              className={`w-[2.5px] rounded-full ${isMe ? 'bg-white/90 dark:bg-black/90' : 'bg-black/80 dark:bg-white/80'}`}
              style={{
                height: `${(h / 8) * 100}%`,
                opacity: isLoading ? (uploadProgress > (i / bars.length) * 100 ? 0.85 : 0.3) : (progress > (i / bars.length) * 100 ? 1 : 0.4)
              }}
            />
          ))}
        </div>
        <div className="flex justify-between items-center text-[11px] mt-1.5 font-medium opacity-80">
          <span className="flex items-center gap-1">
            {formatSecTimer(isPlaying ? audioRef.current?.currentTime || 0 : (fixedDuration || duration))}
            {(isLoading || isSending) && <span className="text-[14px] leading-none">•</span>}
          </span>
          <div className="flex items-center gap-1">
            <span>{timeStr}</span>
            {isMe && (
              (isLoading || isSending)
                ? <Clock size={11} strokeWidth={2.5} />
                : <div className="flex -space-x-1"><Check size={11} strokeWidth={2.5} />{(readStatus || isSaved) && <Check size={11} strokeWidth={2.5} />}</div>
            )}
          </div>
        </div>
      </div>
      {url && url !== 'loading' && <audio ref={audioRef} src={url} preload="metadata" className="hidden" />}
    </div>
  );
};
