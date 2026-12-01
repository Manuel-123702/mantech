'use client';

import { useState, useEffect, useRef, useId } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Globe, Check, ChevronLeft } from 'lucide-react';
import { useI18n, type Lang } from '@/lib/i18n/context';
import { cn } from '@/lib/utils';

function UkFlagIcon({ className }: { className?: string }) {
  const clipId = useId();
  return (
    <svg viewBox="0 0 24 24" className={cn('w-4 h-4 rounded-full shrink-0', className)} aria-hidden="true">
      <clipPath id={clipId}>
        <circle cx="12" cy="12" r="11" />
      </clipPath>
      <g clipPath={`url(#${clipId})`}>
        <rect width="24" height="24" fill="#012169" />
        <path d="M0,0 L24,24 M24,0 L0,24" stroke="#FFFFFF" strokeWidth="4.2" />
        <path d="M0,0 L24,24 M24,0 L0,24" stroke="#C8102E" strokeWidth="2.2" />
        <path d="M12,0 V24 M0,12 H24" stroke="#FFFFFF" strokeWidth="6.4" />
        <path d="M12,0 V24 M0,12 H24" stroke="#C8102E" strokeWidth="3.8" />
      </g>
    </svg>
  );
}

function FrFlagIcon({ className }: { className?: string }) {
  const clipId = useId();
  return (
    <svg viewBox="0 0 24 24" className={cn('w-4 h-4 rounded-full shrink-0', className)} aria-hidden="true">
      <clipPath id={clipId}>
        <circle cx="12" cy="12" r="11" />
      </clipPath>
      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width="8" height="24" fill="#002395" />
        <rect x="8" y="0" width="8" height="24" fill="#FFFFFF" />
        <rect x="16" y="0" width="8" height="24" fill="#ED2939" />
      </g>
    </svg>
  );
}

const LANGUAGES: Array<{ code: Lang; name: string; subtitle: string }> = [
  { code: 'en', name: 'English', subtitle: 'International' },
  { code: 'fr', name: 'Français', subtitle: 'Cameroun FR' },
];

export function LangToggle({ className }: { className?: string }) {
  const { lang, setLang } = useI18n();

  return (
    <div
      data-no-translate="true"
      className={cn(
        'inline-flex items-center gap-1 rounded-full p-1 border border-cyan-500/30 bg-slate-900/95 backdrop-blur-md shadow-lg shadow-cyan-950/30',
        className
      )}
      role="group"
      aria-label="Language switcher"
    >
      <span className="pl-1.5 pr-0.5 text-cyan-400 inline-flex" aria-hidden="true">
        <Globe className="w-3.5 h-3.5" />
      </span>

      <div className="relative flex items-center rounded-full bg-slate-950/80 p-0.5">
        <span
          className={cn(
            'absolute top-0.5 bottom-0.5 w-[calc(50%-2px)] rounded-full bg-gradient-to-r from-blue-600 via-cyan-500 to-teal-500 shadow-md shadow-cyan-500/30 transition-all duration-300 ease-out pointer-events-none',
            lang === 'en' ? 'left-0.5' : 'left-[calc(50%+1px)]'
          )}
        />

        {(['en', 'fr'] as Lang[]).map((code) => {
          const active = lang === code;
          return (
            <button
              key={code}
              type="button"
              onClick={() => setLang(code)}
              aria-pressed={active}
              title={code === 'en' ? 'Switch to English' : 'Passer en Français'}
              className={cn(
                'relative z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold tracking-wide transition-colors duration-200 cursor-pointer select-none',
                active ? 'text-white' : 'text-slate-400 hover:text-slate-100'
              )}
            >
              {code === 'en' ? <UkFlagIcon /> : <FrFlagIcon />}
              <span>{code.toUpperCase()}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Edge-docked floating language capsule.
 * Sits discreetly on the right edge of the viewport so the top navbar stays uncluttered,
 * expanding on click into a bilingual selector card.
 */
export function FloatingLangDock() {
  const { lang, setLang } = useI18n();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const handleSelect = (code: Lang) => {
    setLang(code);
    setOpen(false);
  };

  return (
    <div
      ref={containerRef}
      data-no-translate="true"
      className="fixed right-0 top-[44%] -translate-y-1/2 z-40 flex items-center"
    >
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, x: 18, scale: 0.94 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 18, scale: 0.94 }}
            transition={{ type: 'spring', damping: 24, stiffness: 320 }}
            className="mr-2 w-56 rounded-2xl border border-cyan-500/35 bg-slate-950/95 p-2.5 shadow-2xl shadow-cyan-950/50 backdrop-blur-2xl ring-1 ring-white/5"
            role="dialog"
            aria-label="Choose language"
          >
            <div className="flex items-center justify-between px-2 pb-2 mb-2 border-b border-slate-800/80">
              <div className="flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-cyan-400" />
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-200">
                  Language • Langue
                </span>
              </div>
              <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">
                EN / FR
              </span>
            </div>

            <div className="space-y-1.5">
              {LANGUAGES.map((item) => {
                const active = lang === item.code;
                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => handleSelect(item.code)}
                    aria-pressed={active}
                    className={cn(
                      'w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-all cursor-pointer',
                      active
                        ? 'bg-gradient-to-r from-blue-600/25 via-cyan-500/20 to-teal-500/20 border border-cyan-400/50 text-white shadow-sm'
                        : 'border border-transparent text-slate-300 hover:bg-slate-900 hover:text-white'
                    )}
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-900 border border-slate-700/80">
                      {item.code === 'en' ? (
                        <UkFlagIcon className="w-5 h-5" />
                      ) : (
                        <FrFlagIcon className="w-5 h-5" />
                      )}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-xs font-bold leading-tight">{item.name}</span>
                      <span className="block text-[10px] text-slate-400">{item.subtitle}</span>
                    </span>
                    {active && (
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cyan-500 text-slate-950">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edge Tab Handle */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={open ? 'Close language selector' : 'Switch language (EN / FR)'}
        title={lang === 'en' ? 'Language: English (Click to switch)' : 'Langue : Français (Cliquer pour changer)'}
        className={cn(
          'group relative flex flex-col items-center gap-1.5 rounded-l-2xl border-y border-l py-3 px-2 backdrop-blur-xl transition-all duration-200 cursor-pointer select-none shadow-xl',
          open
            ? 'border-cyan-400 bg-slate-900 text-white shadow-cyan-500/25'
            : 'border-cyan-500/35 bg-slate-950/88 text-slate-200 hover:bg-slate-900 hover:border-cyan-400/70 hover:pr-3 shadow-black/50'
        )}
      >
        {/* Bilingual top indicator dot */}
        <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 animate-pulse" />

        {lang === 'en' ? (
          <UkFlagIcon className="w-5 h-5 ring-1 ring-white/20" />
        ) : (
          <FrFlagIcon className="w-5 h-5 ring-1 ring-white/20" />
        )}

        <span className="text-[10px] font-black tracking-widest text-cyan-300 group-hover:text-white">
          {lang.toUpperCase()}
        </span>

        <ChevronLeft
          className={cn(
            'w-3 h-3 text-slate-400 group-hover:text-cyan-300 transition-transform duration-200',
            open && 'rotate-180 text-cyan-300'
          )}
        />
      </button>
    </div>
  );
}
