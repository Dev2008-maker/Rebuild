import { useEffect, useRef, useState } from 'react';

/**
 * Tracks whether the user prefers reduced motion.
 */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

/**
 * Observes when a section/element enters the viewport for one-shot reveal transitions.
 * Combines IntersectionObserver with a deterministic #root/window scroll check so fast
 * programmatic scrolls and tall mobile sections never miss a reveal.
 */
export function useRevealOnScroll<T extends HTMLElement = HTMLDivElement>(
  threshold = 0.01
) {
  const ref = useRef<T>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      const frame = requestAnimationFrame(() => setIsVisible(true));
      return () => cancelAnimationFrame(frame);
    }

    let revealed = false;
    const reveal = () => {
      if (revealed) return;
      revealed = true;
      setIsVisible(true);
    };

    const checkRect = () => {
      if (revealed) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      if (rect.top <= vh - 12 && rect.bottom >= 0) {
        reveal();
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            reveal();
            observer.disconnect();
            break;
          }
        }
      },
      { threshold, rootMargin: '0px 0px -10px 0px' }
    );

    observer.observe(el);
    const frame = requestAnimationFrame(checkRect);
    const scrollRoot = document.getElementById('root');
    scrollRoot?.addEventListener('scroll', checkRect, { passive: true });
    window.addEventListener('scroll', checkRect, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      scrollRoot?.removeEventListener('scroll', checkRect);
      window.removeEventListener('scroll', checkRect);
    };
  }, [threshold]);

  return { ref, isVisible };
}

/**
 * Drives a CSS custom property `--vf-scroll` (0..1) on the target element
 * as it travels through the viewport, listening to both `#root` (VisualForge's
 * scroll container) and `window` without triggering React re-renders per frame.
 */
export function useScrollProgressVar<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      el.style.setProperty('--vf-scroll', '0.5');
      return;
    }

    let rafId = 0;

    const update = () => {
      rafId = 0;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const progress = Math.min(1, Math.max(0, (vh - rect.top) / (vh + rect.height)));
      el.style.setProperty('--vf-scroll', progress.toFixed(4));
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(update);
      }
    };

    update();
    const scrollRoot = document.getElementById('root');
    scrollRoot?.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      scrollRoot?.removeEventListener('scroll', onScroll);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return ref;
}
