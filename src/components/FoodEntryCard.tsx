'use client';

import Link from 'next/link';
import type { FoodEntry } from '@/lib/types';
import { RiskBadge } from './RiskBadge';

const MEAL_ICONS: Record<string, string> = {
  breakfast: '🌅',
  lunch: '☀️',
  dinner: '🌙',
  snack: '🍎',
};

export default function FoodEntryCard({ entry }: { entry: FoodEntry }) {
  const date = new Date(entry.timestamp);
  const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const dateStr = date.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });

  return (
    <Link href={`/diary/${entry.id}`}>
      <div className="bg-white rounded-2xl border border-stone-100 shadow-sm overflow-hidden hover:shadow-md transition-shadow active:scale-[0.99]">
        <div className="flex gap-3 p-4">
          {/* Food photo thumbnail */}
          <div className="w-20 h-20 rounded-xl overflow-hidden bg-stone-100 shrink-0">
            {entry.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={entry.imageUrl} alt="Meal" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-2xl">🍽️</div>
            )}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs text-stone-400 font-medium">
                  {MEAL_ICONS[entry.mealType]} {dateStr} · {timeStr}
                </p>
                {entry.analysis ? (
                  <p className="font-semibold text-stone-800 mt-0.5 truncate">
                    {entry.analysis.foods.map((f) => f.name).join(', ')}
                  </p>
                ) : (
                  <p className="text-stone-400 text-sm mt-0.5 italic">Tap to analyse</p>
                )}
              </div>
              {entry.analysis && (
                <RiskBadge level={entry.analysis.overallRisk} />
              )}
            </div>

            {entry.analysis && (
              <p className="text-xs text-stone-500 mt-1.5 line-clamp-2">{entry.analysis.summary}</p>
            )}

            {entry.symptoms && (
              <div className="flex items-center gap-1 mt-2">
                <SymptomDots symptoms={entry.symptoms} />
              </div>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}

function SymptomDots({ symptoms }: { symptoms: { pain: number; bloating: number; urgency: number } }) {
  const avg = Math.round((symptoms.pain + symptoms.bloating + symptoms.urgency) / 3);
  const label = avg === 0 ? 'No symptoms' : avg <= 2 ? 'Mild symptoms' : avg <= 3 ? 'Moderate' : 'Severe symptoms';
  const color = avg === 0 ? 'text-emerald-600' : avg <= 2 ? 'text-amber-600' : 'text-red-600';

  return (
    <span className={`text-xs font-medium ${color}`}>
      Symptoms: {label}
    </span>
  );
}
