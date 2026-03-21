import type { RiskLevel, ImpactLevel } from '@/lib/types';

const RISK_STYLES: Record<RiskLevel, string> = {
  low: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  moderate: 'bg-amber-100 text-amber-800 border-amber-200',
  high: 'bg-red-100 text-red-800 border-red-200',
};

const RISK_LABELS: Record<RiskLevel, string> = {
  low: 'Low Risk',
  moderate: 'Moderate',
  high: 'High Risk',
};

const IMPACT_STYLES: Record<ImpactLevel, string> = {
  beneficial: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  neutral: 'bg-stone-50 text-stone-600 border-stone-200',
  caution: 'bg-amber-50 text-amber-700 border-amber-200',
  avoid: 'bg-red-50 text-red-700 border-red-200',
};

const IMPACT_DOTS: Record<ImpactLevel, string> = {
  beneficial: 'bg-emerald-500',
  neutral: 'bg-stone-400',
  caution: 'bg-amber-500',
  avoid: 'bg-red-500',
};

export function RiskBadge({ level }: { level: RiskLevel }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${RISK_STYLES[level]}`}>
      {RISK_LABELS[level]}
    </span>
  );
}

export function ImpactBadge({ level, label }: { level: ImpactLevel; label: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${IMPACT_STYLES[level]}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${IMPACT_DOTS[level]}`} />
      {label}
    </span>
  );
}

export function OverallRiskBar({ level }: { level: RiskLevel }) {
  const pct = level === 'low' ? 25 : level === 'moderate' ? 60 : 90;
  const color = level === 'low' ? 'bg-emerald-500' : level === 'moderate' ? 'bg-amber-500' : 'bg-red-500';
  const text = level === 'low' ? 'text-emerald-700' : level === 'moderate' ? 'text-amber-700' : 'text-red-700';

  return (
    <div className="space-y-1.5">
      <div className="flex justify-between items-center">
        <span className="text-xs text-stone-500 font-medium">Overall Crohn&apos;s Risk</span>
        <span className={`text-xs font-bold uppercase tracking-wide ${text}`}>{RISK_LABELS[level]}</span>
      </div>
      <div className="w-full bg-stone-100 rounded-full h-2">
        <div
          className={`h-2 rounded-full transition-all duration-500 ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
