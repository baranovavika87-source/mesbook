import type React from 'react';
import { useRef, useEffect } from 'react';
import { ChatsUnderlay } from './ChatsUnderlay';

interface EdgeSwipeBackProps {
  disabled?: boolean;
  onBack: () => void;
  children: React.ReactNode;
}

const PARALLAX_SHIFT = 26;

export const EdgeSwipeBack = ({ disabled = false, onBack, children }: EdgeSwipeBackProps) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const underlayRef = useRef<HTMLDivElement>(null);
  const dimRef = useRef<HTMLDivElement>(null);

  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;

  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;

  const touchRef = useRef<{
    startX: number;
    startY: number;
    isEdge: boolean;
    lastX: number;
    lastTime: number;
    velocity: number;
    offset: number;
    locked: 'swipe' | 'ignore' | null;
  } | null>(null);

  const timerRef = useRef<number | null>(null);
  const isCommittingRef = useRef(false);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    const clearInlineStyles = () => {
      const content = contentRef.current;
      const underlay = underlayRef.current;
      const dim = dimRef.current;

      if (content) {
        content.style.transition = '';
        content.style.transform = '';
        content.style.boxShadow = '';
        content.style.willChange = '';
      }
      if (underlay) {
        underlay.style.transition = '';
        underlay.style.transform = `translate3d(-${PARALLAX_SHIFT}%, 0, 0)`;
        underlay.style.visibility = 'hidden';
        underlay.style.willChange = '';
      }
      if (dim) {
        dim.style.transition = '';
        dim.style.opacity = '0';
        dim.style.visibility = 'hidden';
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      if (disabledRef.current || isCommittingRef.current || e.touches.length !== 1) return;

      const target = e.target as HTMLElement | null;
      if (target?.closest('input, textarea, video, .touch-none')) return;

      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
        clearInlineStyles();
      }

      const x = e.touches[0].clientX;
      const y = e.touches[0].clientY;
      const now = performance.now();

      touchRef.current = {
        startX: x,
        startY: y,
        isEdge: x <= 48,
        lastX: x,
        lastTime: now,
        velocity: 0,
        offset: 0,
        locked: null
      };
    };

    const onTouchMove = (e: TouchEvent) => {
      const st = touchRef.current;
      if (!st || disabledRef.current || isCommittingRef.current || e.touches.length !== 1) return;

      const x = e.touches[0].clientX;
      const y = e.touches[0].clientY;
      const dx = x - st.startX;
      const dy = y - st.startY;

      if (!st.locked) {
        const minDx = st.isEdge ? 5 : 12;
        const slope = st.isEdge ? 1.0 : 1.55;

        if (dx > minDx && dx > Math.abs(dy) * slope) {
          st.locked = 'swipe';
          if (contentRef.current) {
            contentRef.current.style.transition = 'none';
            contentRef.current.style.willChange = 'transform';
          }
          if (underlayRef.current) {
            underlayRef.current.style.transition = 'none';
            underlayRef.current.style.visibility = 'visible';
            underlayRef.current.style.willChange = 'transform';
          }
          if (dimRef.current) {
            dimRef.current.style.transition = 'none';
            dimRef.current.style.visibility = 'visible';
          }
        } else if (Math.abs(dy) > 7 || dx < -7) {
          st.locked = 'ignore';
          return;
        } else {
          return;
        }
      }

      if (st.locked !== 'swipe') return;
      if (e.cancelable) e.preventDefault();

      const now = performance.now();
      const dt = now - st.lastTime;
      if (dt > 0) {
        const instantVel = (x - st.lastX) / dt;
        st.velocity = st.velocity * 0.4 + instantVel * 0.6;
      }
      st.lastX = x;
      st.lastTime = now;

      const width = window.innerWidth || 375;
      const offset = Math.max(0, Math.min(width, dx));
      st.offset = offset;

      const progress = offset / width;

      if (contentRef.current) {
        contentRef.current.style.transform = `translate3d(${offset}px, 0, 0)`;
        contentRef.current.style.boxShadow = '-8px 0 28px rgba(0, 0, 0, 0.18)';
      }

      if (underlayRef.current) {
        const parallax = -PARALLAX_SHIFT * (1 - progress);
        underlayRef.current.style.transform = `translate3d(${parallax}%, 0, 0)`;
      }

      if (dimRef.current) {
        dimRef.current.style.opacity = String(Math.max(0, 0.24 * (1 - progress)));
      }
    };

    const finishGesture = () => {
      const st = touchRef.current;
      touchRef.current = null;
      if (!st || st.locked !== 'swipe') return;

      const width = window.innerWidth || 375;
      const shouldCommit = st.offset > width * 0.24 || (st.offset > 24 && st.velocity > 0.28);

      const content = contentRef.current;
      const underlay = underlayRef.current;
      const dim = dimRef.current;

      if (shouldCommit) {
        isCommittingRef.current = true;
        const remaining = Math.max(0, width - st.offset);
        const speed = Math.max(1.2, st.velocity);
        const duration = Math.max(95, Math.min(165, Math.round((remaining / speed) * 0.55)));
        const ease = `cubic-bezier(0.22, 1, 0.36, 1)`;

        if (content) {
          content.style.transition = `transform ${duration}ms ${ease}`;
          content.style.transform = 'translate3d(100%, 0, 0)';
        }
        if (underlay) {
          underlay.style.transition = `transform ${duration}ms ${ease}`;
          underlay.style.transform = 'translate3d(0, 0, 0)';
        }
        if (dim) {
          dim.style.transition = `opacity ${duration}ms ease-out`;
          dim.style.opacity = '0';
        }

        timerRef.current = window.setTimeout(() => {
          onBackRef.current();
        }, Math.max(85, duration - 10));
      } else {
        const duration = 170;
        const ease = `cubic-bezier(0.22, 1, 0.36, 1)`;

        if (content) {
          content.style.transition = `transform ${duration}ms ${ease}`;
          content.style.transform = 'translate3d(0, 0, 0)';
        }
        if (underlay) {
          underlay.style.transition = `transform ${duration}ms ${ease}`;
          underlay.style.transform = `translate3d(-${PARALLAX_SHIFT}%, 0, 0)`;
        }
        if (dim) {
          dim.style.transition = `opacity ${duration}ms ease-out`;
          dim.style.opacity = '0.24';
        }

        timerRef.current = window.setTimeout(() => {
          clearInlineStyles();
        }, duration + 10);
      }
    };

    wrapper.addEventListener('touchstart', onTouchStart, { passive: true });
    wrapper.addEventListener('touchmove', onTouchMove, { passive: false });
    wrapper.addEventListener('touchend', finishGesture, { passive: true });
    wrapper.addEventListener('touchcancel', finishGesture, { passive: true });

    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      wrapper.removeEventListener('touchstart', onTouchStart);
      wrapper.removeEventListener('touchmove', onTouchMove);
      wrapper.removeEventListener('touchend', finishGesture);
      wrapper.removeEventListener('touchcancel', finishGesture);
    };
  }, []);

  return (
    <div
      ref={wrapperRef}
      className="relative w-full h-[100dvh] overflow-hidden bg-[#f5f5f7] dark:bg-[#161618]"
    >
      <div
        ref={underlayRef}
        style={{ visibility: 'hidden', transform: `translate3d(-${PARALLAX_SHIFT}%, 0, 0)` }}
        className="absolute inset-0 pointer-events-none"
      >
        <ChatsUnderlay />
        <div
          ref={dimRef}
          style={{ visibility: 'hidden', opacity: 0 }}
          className="absolute inset-0 bg-black pointer-events-none"
        />
      </div>

      <div ref={contentRef} className="relative w-full h-full">
        {children}
      </div>
    </div>
  );
};
