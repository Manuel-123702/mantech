'use client';

import { Globe } from 'lucide-react';
import { useI18n, type Lang } from '@/lib/i18n/context';
import { cn } from '@/lib/utils';

function UkFlagIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn('w-4 h-4 rounded-full shrink-0', className)} aria-hidden="true">
      <clipPath id="uk-circle">
        <circle cx="12" cy="12" r="11" />
      </clipPath>
      <g clipPath="url(#uk-circle)">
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
  return (
    <svg viewBox="0 0 24 24" className={cn('w-4 h-4 rounded-full shrink-0', className)} aria-hidden="true">
      <clipPath id="fr-circle">
        <circle cx="12" cy="12" r="11" />
      </clipPath>
      <g clipPath="url(#fr-circle)">
        <rect x="0" y="0" width="8" height="24" fill="#002395" />
        <rect x="8" y="0" width="8" height="24" fill="#FFFFFF" />
        <rect x="16" y="0" width="8" height="24" fill="#ED2939" />
      </g>
    </svg>
  );
}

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
      <span className="pl-1.5 pr-0.5 text-cyan-400 hidden sm:inline-flex" aria-hidden="true">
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
