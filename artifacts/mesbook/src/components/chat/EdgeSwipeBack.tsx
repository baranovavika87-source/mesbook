import type React from 'react';
import { useRef, useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';

interface EdgeSwipeBackProps {
  disabled?: boolean;
  onBack: () => void;
  children: React.ReactNode;
}

const EDGE_ZONE_PX = 34;

export const EdgeSwipeBack = ({ disabled = false, onBack, children }: EdgeSwipeBackProps) => {
  const contentRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLDivElement>(null);

  const touchRef = useRef<{
    startX: number;
    startY: number;
    lastX: number;
    lastTime: number;
    velocity: number;
    offset: number;
    locked: 'swipe' | 'ignore' | null;
    vibrated: boolean;
  } | null>(null);

  const timerRef = useRef<number | null>(null);
  const isCommittingRef = useRef(false);

  const clearInlineStyles = () => {
    const content = contentRef.current;
    const backdrop = backdropRef.current;
    const indicator = indicatorRef.current;

    if (content) {
      content.style.transition = '';
      content.style.transform = '';
      content.style.boxShadow = '';
      content.style.borderRadius = '';
      content.style.willChange = '';
    }
    if (backdrop) {
      backdrop.style.transition = '';
      backdrop.style.opacity = '0';
      backdrop.style.display = 'none';
    }
    if (indicator) {
      indicator.style.transition = '';
      indicator.style.opacity = '0';
      indicator.style.transform = 'translate3d(-16px, -50%, 0) scale(0.75)';
      indicator.style.display = 'none';
    }
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (disabled || isCommittingRef.current || e.touches.length !== 1) return;
    const x = e.touches[0].clientX;
    if (x > EDGE_ZONE_PX) return;

    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    const now = performance.now();
    touchRef.current = {
      startX: x,
      startY: e.touches[0].clientY,
      lastX: x,
      lastTime: now,
      velocity: 0,
      offset: 0,
      locked: null,
      vibrated: false
    };
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const st = touchRef.current;
    if (!st || disabled || isCommittingRef.current || e.touches.length !== 1) return;

    const x = e.touches[0].clientX;
    const y = e.touches[0].clientY;
    const dx = x - st.startX;
    const dy = y - st.startY;

    if (!st.locked) {
      if (dx > 6 && dx > Math.abs(dy) * 1.15) {
        st.locked = 'swipe';
        if (contentRef.current) {
          contentRef.current.style.transition = 'none';
          contentRef.current.style.willChange = 'transform';
        }
        if (backdropRef.current) {
          backdropRef.current.style.transition = 'none';
          backdropRef.current.style.display = 'block';
        }
        if (indicatorRef.current) {
          indicatorRef.current.style.transition = 'none';
          indicatorRef.current.style.display = 'flex';
        }
      } else if (Math.abs(dy) > 6 || dx < -6) {
        st.locked = 'ignore';
        return;
      } else {
        return;
      }
    }

    if (st.locked !== 'swipe') return;

    const now = performance.now();
    const dt = now - st.lastTime;
    if (dt > 0) {
      st.velocity = (x - st.lastX) / dt;
    }
    st.lastX = x;
    st.lastTime = now;

    const width = window.innerWidth || 375;
    const offset = Math.max(0, Math.min(width, dx));
    st.offset = offset;

    const progress = offset / width;
    const thresholdProgress = Math.min(1, offset / (width * 0.32));

    if (thresholdProgress >= 1 && !st.vibrated) {
      st.vibrated = true;
      if (window.navigator?.vibrate) window.navigator.vibrate(14);
    } else if (thresholdProgress < 0.9 && st.vibrated) {
      st.vibrated = false;
    }

    if (contentRef.current) {
      contentRef.current.style.transform = `translate3d(${offset}px, 0, 0)`;
      contentRef.current.style.boxShadow = '-12px 0 38px rgba(0, 0, 0, 0.22)';
      contentRef.current.style.borderRadius = offset > 4 ? '20px 0 0 20px' : '';
    }

    if (backdropRef.current) {
      backdropRef.current.style.opacity = String(Math.max(0, 0.32 * (1 - progress)));
    }

    if (indicatorRef.current) {
      const scale = thresholdProgress >= 1 ? 1.08 : 0.78 + thresholdProgress * 0.24;
      const shiftX = Math.min(12, offset * 0.14 - 8);
      indicatorRef.current.style.opacity = String(Math.min(1, thresholdProgress * 1.15));
      indicatorRef.current.style.transform = `translate3d(${shiftX}px, -50%, 0) scale(${scale})`;
    }
  };

  const finishGesture = () => {
    const st = touchRef.current;
    touchRef.current = null;
    if (!st || st.locked !== 'swipe') return;

    const width = window.innerWidth || 375;
    const shouldCommit = st.offset > width * 0.32 || (st.offset > 55 && st.velocity > 0.45);

    const content = contentRef.current;
    const backdrop = backdropRef.current;
    const indicator = indicatorRef.current;

    if (shouldCommit) {
      isCommittingRef.current = true;
      if (content) {
        content.style.transition = 'transform 0.24s cubic-bezier(0.22, 1, 0.36, 1)';
        content.style.transform = 'translate3d(100%, 0, 0)';
      }
      if (backdrop) {
        backdrop.style.transition = 'opacity 0.22s ease-out';
        backdrop.style.opacity = '0';
      }
      if (indicator) {
        indicator.style.transition = 'opacity 0.18s ease-out, transform 0.22s ease-out';
        indicator.style.opacity = '0';
        indicator.style.transform = 'translate3d(20px, -50%, 0) scale(0.9)';
      }
      timerRef.current = window.setTimeout(() => {
        onBack();
      }, 215);
    } else {
      if (content) {
        content.style.transition = 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), border-radius 0.24s ease-out';
        content.style.transform = 'translate3d(0, 0, 0)';
        content.style.borderRadius = '0px';
      }
      if (backdrop) {
        backdrop.style.transition = 'opacity 0.24s ease-out';
        backdrop.style.opacity = '0';
      }
      if (indicator) {
        indicator.style.transition = 'opacity 0.2s ease-out, transform 0.24s ease-out';
        indicator.style.opacity = '0';
        indicator.style.transform = 'translate3d(-16px, -50%, 0) scale(0.75)';
      }
      timerRef.current = window.setTimeout(() => {
        clearInlineStyles();
      }, 290);
    }
  };

  return (
    <div
      className="relative w-full h-[100dvh] overflow-hidden bg-[#f5f5f7] dark:bg-[#161618]"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={finishGesture}
      onTouchCancel={finishGesture}
    >
      <div
        ref={backdropRef}
        style={{ display: 'none', opacity: 0 }}
        className="absolute inset-0 bg-black pointer-events-none"
      />

      <div
        ref={indicatorRef}
        style={{ display: 'none', opacity: 0 }}
        className="absolute left-3 top-1/2 w-[42px] h-[42px] rounded-full bg-white/95 dark:bg-[#222224]/95 border border-black/[0.06] dark:border-white/[0.1] shadow-xl items-center justify-center text-[#1d1d1f] dark:text-[#f5f5f7] pointer-events-none"
      >
        <ArrowLeft size={20} strokeWidth={2.4} />
      </div>

      <div ref={contentRef} className="relative w-full h-full">
        {children}
      </div>
    </div>
  );
};
