import { useEffect, useRef, useState } from 'react';

/**
 * Counts a numeric value from 0 up to `value` with easeOutExpo physics
 * when entering the viewport. Respects prefers-reduced-motion.
 */
export function AnimatedNumber({
  value = 0,
  prefix = '',
  suffix = '',
  decimals = 0,
  locale = 'en-IN',
  duration = 900,
  className = '',
}) {
  const numericTarget = Number(value) || 0;
  const [display, setDisplay] = useState(numericTarget);
  const elRef = useRef(null);
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

    if (prefersReduced || numericTarget === 0) {
      setDisplay(numericTarget);
      return;
    }

    const startAnimation = () => {
      let frameId;
      const startTime = performance.now();
      const fromVal = hasAnimatedRef.current ? 0 : 0;
      hasAnimatedRef.current = true;

      const tick = (now) => {
        const progress = Math.min(1, (now - startTime) / duration);
        const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
        const current = fromVal + (numericTarget - fromVal) * eased;
        setDisplay(current);
        if (progress < 1) {
          frameId = requestAnimationFrame(tick);
        }
      };

      frameId = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(frameId);
    };

    const node = elRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      return startAnimation();
    }

    let cleanupAnim;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          observer.disconnect();
          cleanupAnim = startAnimation();
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(node);

    return () => {
      observer.disconnect();
      cleanupAnim?.();
    };
  }, [numericTarget, duration]);

  const rounded =
    decimals > 0
      ? Number(display.toFixed(decimals))
      : Math.round(display);

  const formatted =
    decimals > 0
      ? rounded.toLocaleString(locale, {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        })
      : rounded.toLocaleString(locale);

  return (
    <span ref={elRef} className={`nums ${className}`}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

/**
 * Interactive card wrapper with GPU cursor-tracking Electric Blue radial spotlight
 * and spring elevation. Zero React state updates on pointermove.
 */
export function SpotlightCard({ children, className = '', style }) {
  const cardRef = useRef(null);

  const handlePointerMove = (e) => {
    const el = cardRef.current;
    if (!el || e.pointerType === 'touch') return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      style={style}
      className={`iq-spotlight-card ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Scroll-triggered spring reveal wrapper with configurable stagger delay (ms).
 */
export function ScrollReveal({ children, delay = 0, className = '' }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px -30px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`iq-scroll-reveal ${visible ? 'iq-in' : ''} ${className}`}
    >
      {children}
    </div>
  );
}

const DEFAULT_WORDS = ['Forecaster', 'Autopilot', 'Reorder Hub', 'Margin Guard'];

/**
 * Kinetic rotating headline word wrapped in InventIQ's Electric Blue selection frame
 * with animated scan beam and corner handles.
 */
export function HeroKineticSelection({
  words = DEFAULT_WORDS,
  intervalMs = 2800,
  className = '',
}) {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (prefersReduced || words.length <= 1) return;

    const timer = setInterval(() => {
      setIdx((prev) => (prev + 1) % words.length);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [words.length, intervalMs]);

  return (
    <span
      className={`relative inline-flex items-center text-[#007AFF] border-[1.5px] border-[#007AFF] px-2.5 sm:px-3.5 py-0.5 bg-[#EEF5FF]/55 shadow-[0_4px_20px_rgba(0,122,255,0.12)] ${className}`}
    >
      {/* Subtle diagonal light sweep across bounding box */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <span className="iq-bbox-beam block w-1/2 h-full bg-gradient-to-r from-transparent via-white/75 to-transparent skew-x-[-20deg]" />
      </span>

      <span key={words[idx]} className="relative z-10 iq-word-morph whitespace-nowrap">
        {words[idx]}
      </span>
      <span
        aria-hidden="true"
        className="relative z-10 ml-1 inline-block w-[2px] h-[0.82em] bg-[#007AFF] iq-caret-blink rounded-full"
      />

      {/* Crisp Selection Handles */}
      <span className="absolute -top-[4px] -left-[4px] w-2 h-2 bg-white border-[1.5px] border-[#007AFF]" />
      <span className="absolute -top-[4px] -right-[4px] w-2 h-2 bg-white border-[1.5px] border-[#007AFF]" />
      <span className="absolute -bottom-[4px] -left-[4px] w-2 h-2 bg-white border-[1.5px] border-[#007AFF]" />
      <span className="absolute -bottom-[4px] -right-[4px] w-2 h-2 bg-white border-[1.5px] border-[#007AFF]" />
    </span>
  );
}

const DEFAULT_TICKER_ITEMS = [
  '60-Sec Quick-Tap & Hinglish Voice Sales Logging',
  'Wholesale Bill OCR with Batch # & Expiry Alerts',
  '1-Click WhatsApp Carton Reorders & MOV Guard',
  'Supplier Reliability Scorecard & Delay Buffers',
];

/**
 * Animated status ticker pill showing rotating real capabilities with radar beacon dot.
 */
export function HeroLiveTicker({ items = DEFAULT_TICKER_ITEMS, intervalMs = 3000, className = '' }) {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (prefersReduced || items.length <= 1) return;

    const timer = setInterval(() => {
      setIdx((prev) => (prev + 1) % items.length);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [items.length, intervalMs]);

  return (
    <div
      className={`inline-flex items-center rounded-full border border-slate-200/90 bg-white/90 px-3.5 py-1.5 text-[11px] sm:text-xs font-semibold text-[#041C3A] shadow-2xs backdrop-blur-xs ${className}`}
    >
      <span key={items[idx]} className="iq-word-morph truncate">
        {items[idx]}
      </span>
    </div>
  );
}
