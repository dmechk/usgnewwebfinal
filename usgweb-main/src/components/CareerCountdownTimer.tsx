import React, { useEffect, useRef, useState } from 'react';
import { Clock } from 'lucide-react';
import { JobPosting } from '../types';
import { getCareerCountdownSnapshot } from '../utils/careerStatus';

interface CareerCountdownTimerProps {
  jobId: string;
  postedDate?: string;
  deadline?: string;
  status: JobPosting['status'];
  compact?: boolean;
  onExpire?: (jobId: string) => void;
}

const pad2 = (n: number) => String(n).padStart(2, '0');

export const CareerCountdownTimer: React.FC<CareerCountdownTimerProps> = ({
  jobId,
  postedDate,
  deadline,
  status,
  compact = false,
  onExpire,
}) => {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const firedExpireRef = useRef<string | null>(null);

  useEffect(() => {
    setNowMs(Date.now());
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [jobId, postedDate, deadline, status]);

  const snap = getCareerCountdownSnapshot(postedDate, deadline, nowMs);

  useEffect(() => {
    const expirySignature = `${jobId}|${deadline}|${status}`;
    if (
      snap.isExpired &&
      (status === 'open' || status === 'closed') &&
      firedExpireRef.current !== expirySignature
    ) {
      firedExpireRef.current = expirySignature;
      onExpire?.(jobId);
    }
  }, [snap.isExpired, status, jobId, deadline, onExpire]);

  if (!deadline) return null;

  const isManuallyPaused = status === 'closed' || status === 'hidden';
  const isUrgent = !snap.isExpired && !isManuallyPaused && snap.days < 3;

  return (
    <div
      className={`rounded-xl border transition-colors ${
        snap.isExpired || status === 'archived'
          ? 'bg-rose-50/90 border-rose-200 text-rose-800'
          : isManuallyPaused
            ? 'bg-slate-50 border-slate-200 text-slate-600'
            : isUrgent
              ? 'bg-amber-50/90 border-amber-300 text-amber-900'
              : 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
      } ${compact ? 'p-2.5' : 'p-3.5'}`}
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider">
          <Clock className={`w-3.5 h-3.5 ${isUrgent ? 'text-amber-600 animate-pulse' : ''}`} />
          <span>
            {snap.isExpired || status === 'archived'
              ? 'Deadline Reached · Archived'
              : status === 'hidden'
                ? 'Hidden from Public'
                : status === 'closed'
                  ? 'Applications Closed'
                  : snap.isScheduledFuture
                    ? 'Time Remaining Until Deadline'
                    : 'Time Remaining to Apply'}
          </span>
        </div>
        {!snap.isExpired && status === 'open' && (
          <span className="text-[10px] font-bold opacity-75 font-mono-numbers">
            {snap.progressPercent}% elapsed
          </span>
        )}
      </div>

      {/* 4-Unit Real-Time Ticker */}
      <div className="grid grid-cols-4 gap-1.5 text-center font-mono-numbers">
        {[
          { label: 'Days', value: pad2(snap.days) },
          { label: 'Hours', value: pad2(snap.hours) },
          { label: 'Mins', value: pad2(snap.minutes) },
          { label: 'Secs', value: pad2(snap.seconds) },
        ].map((unit) => (
          <div
            key={unit.label}
            className={`rounded-lg border px-1.5 ${compact ? 'py-1' : 'py-1.5'} ${
              snap.isExpired || status === 'archived'
                ? 'bg-white/80 border-rose-200 text-rose-700'
                : isManuallyPaused
                  ? 'bg-white border-slate-200 text-slate-500'
                  : 'bg-white border-emerald-200/80 text-slate-900 shadow-2xs'
            }`}
          >
            <div className={`${compact ? 'text-sm' : 'text-base sm:text-lg'} font-black leading-none`}>
              {unit.value}
            </div>
            <div className="text-[9px] font-bold uppercase tracking-wider opacity-70 mt-1">
              {unit.label}
            </div>
          </div>
        ))}
      </div>

      {/* Recruitment window progress bar */}
      <div className="mt-2 h-1.5 w-full rounded-full bg-black/5 overflow-hidden">
        <div
          className={`h-full transition-all duration-500 ${
            snap.isExpired || status === 'archived'
              ? 'bg-rose-500'
              : isUrgent
                ? 'bg-amber-500'
                : 'bg-emerald-600'
          }`}
          style={{ width: `${snap.progressPercent}%` }}
        />
      </div>
    </div>
  );
};
