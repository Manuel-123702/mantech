'use client';

import Link from 'next/link';
import { CheckCircle2, Circle, ChevronRight, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ReadinessChecklistProps {
  score: number;
  hasPhoto: boolean;
  hasCv: boolean;
  hasBio: boolean;
  hasPhone: boolean;
  hasField: boolean;
  hasRegion: boolean;
  hasSkills: boolean;
  hasCareerGoals: boolean;
  hasExperiences: boolean;
}

export function ReadinessChecklist({
  score,
  hasPhoto,
  hasCv,
  hasBio,
  hasPhone,
  hasField,
  hasRegion,
  hasSkills,
  hasCareerGoals,
  hasExperiences,
}: ReadinessChecklistProps) {
  const items = [
    { label: 'Upload a profile photo', done: hasPhoto, points: 10, href: '/dashboard/intern/settings', action: 'Add photo' },
    { label: 'Upload your CV / Resume', done: hasCv, points: 20, href: '/dashboard/intern/settings', action: 'Upload CV' },
    { label: 'Write a professional summary', done: hasBio, points: 15, href: '/dashboard/intern/passport/edit', action: 'Add summary' },
    { label: 'Add a phone number', done: hasPhone, points: 10, href: '/dashboard/intern/settings', action: 'Add phone' },
    { label: 'Select your field of study', done: hasField, points: 15, href: '/dashboard/intern/passport/edit', action: 'Select field' },
    { label: 'Set your region / location', done: hasRegion, points: 10, href: '/dashboard/intern/passport/edit', action: 'Set region' },
    { label: 'Add skills to your profile', done: hasSkills, points: 10, href: '/dashboard/intern/passport/edit', action: 'Add skills' },
    { label: 'Define your career goals', done: hasCareerGoals, points: 5, href: '/dashboard/intern/settings', action: 'Add goals' },
    { label: 'Add work / internship experience', done: hasExperiences, points: 5, href: '/dashboard/intern/passport/edit', action: 'Add experience' },
  ];
  const remaining = items.filter((i) => !i.done);
  const pointsLeft = remaining.reduce((sum, i) => sum + i.points, 0);

  return (
    <div className="rounded-2xl border border-blue-500/20 bg-slate-900/75 p-4 sm:p-5">
      <div className="flex items-center justify-between mb-4 gap-3">
        <div className="min-w-0">
          <h3 className="text-base font-bold text-white flex items-center gap-2 break-words">
            <Zap className="h-4 w-4 text-amber-400 shrink-0" />
            Profile Readiness
          </h3>
          <p className="text-xs text-slate-400 mt-0.5 break-words">
            {remaining.length === 0
              ? 'Your profile is complete — employers can find you easily!'
              : `${remaining.length} step${remaining.length > 1 ? 's' : ''} left · +${pointsLeft}% potential`}
          </p>
        </div>
        <div className="text-right shrink-0">
          <span className="text-2xl font-extrabold text-white">{score}%</span>
          <div className="mt-1 w-16 h-1.5 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-500 to-emerald-500 transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
            />
          </div>
        </div>
      </div>

      <ul className="space-y-2">
        {items.map((item) => (
          <li
            key={item.label}
            className={`flex flex-wrap sm:flex-nowrap items-center gap-2.5 p-2.5 rounded-xl text-xs transition-all ${
              item.done
                ? 'bg-emerald-950/30 border border-emerald-500/20'
                : 'bg-slate-800/60 border border-slate-700/40'
            }`}
          >
            {item.done ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            ) : (
              <Circle className="h-4 w-4 text-slate-500 shrink-0" />
            )}
            <span
              className={`flex-1 min-w-0 break-words ${
                item.done ? 'text-slate-400 line-through' : 'text-slate-200'
              }`}
            >
              {item.label}
            </span>
            {!item.done && (
              <span className="text-[10px] text-amber-400 font-bold shrink-0">
                +{item.points}%
              </span>
            )}
            {!item.done && (
              <Link href={item.href} className="shrink-0">
                <Button
                  size="sm"
                  className="h-7 px-2.5 bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold rounded-lg shrink-0"
                >
                  {item.action}
                  <ChevronRight className="h-3 w-3 ml-0.5" />
                </Button>
              </Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
