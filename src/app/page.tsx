'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { FoodEntry } from '@/lib/types';
import { getEntries } from '@/lib/storage';
import FoodEntryCard from '@/components/FoodEntryCard';

function groupByDate(entries: FoodEntry[]) {
  const groups: Record<string, FoodEntry[]> = {};
  entries.forEach((e) => {
    const key = new Date(e.timestamp).toLocaleDateString([], {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    });
    if (!groups[key]) groups[key] = [];
    groups[key].push(e);
  });
  return groups;
}

export default function DiaryPage() {
  const [entries, setEntries] = useState<FoodEntry[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setEntries(getEntries());
    setLoaded(true);
  }, []);

  const groups = groupByDate(entries);
  const dateKeys = Object.keys(groups);

  const totalEntries = entries.length;
  const highRisk = entries.filter((e) => e.analysis?.overallRisk === 'high').length;
  const withSymptoms = entries.filter((e) => e.symptoms).length;

  return (
    <main className="min-h-screen bg-stone-50 pb-24">
      {/* Header */}
      <div className="bg-white border-b border-stone-100 sticky top-0 z-40">
        <div className="max-w-lg mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-stone-900">GutWise</h1>
            <p className="text-xs text-stone-400">Crohn&apos;s Food Diary</p>
          </div>
          <Link
            href="/diary/new"
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold px-4 py-2 rounded-full transition-colors"
          >
            <span className="text-base leading-none">+</span> Log Meal
          </Link>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 pt-5 space-y-6">
        {/* Stats row */}
        {loaded && totalEntries > 0 && (
          <div className="grid grid-cols-3 gap-3">
            <StatCard value={totalEntries} label="Meals logged" color="text-stone-800" />
            <StatCard value={withSymptoms} label="Symptom logs" color="text-amber-700" />
            <StatCard value={highRisk} label="High-risk meals" color="text-red-700" />
          </div>
        )}

        {/* Empty state */}
        {loaded && entries.length === 0 && (
          <div className="text-center py-16 space-y-4">
            <div className="text-6xl">🌿</div>
            <div>
              <p className="text-stone-700 font-semibold text-lg">Start your food diary</p>
              <p className="text-stone-400 text-sm mt-1 max-w-xs mx-auto">
                Take a photo of your meal and GutWise will analyse which ingredients may affect your Crohn&apos;s symptoms.
              </p>
            </div>
            <Link
              href="/diary/new"
              className="inline-flex items-center gap-2 bg-emerald-600 text-white font-semibold px-6 py-3 rounded-full hover:bg-emerald-700 transition-colors"
            >
              📷 Log your first meal
            </Link>
          </div>
        )}

        {/* Diary entries grouped by date */}
        {dateKeys.map((date) => (
          <section key={date} className="space-y-3">
            <h2 className="text-xs font-bold text-stone-400 uppercase tracking-wider">{date}</h2>
            {groups[date].map((entry) => (
              <FoodEntryCard key={entry.id} entry={entry} />
            ))}
          </section>
        ))}
      </div>
    </main>
  );
}

function StatCard({ value, label, color }: { value: number; label: string; color: string }) {
  return (
    <div className="bg-white rounded-xl border border-stone-100 p-3 text-center">
      <p className={`text-2xl font-bold ${color}`}>{value}</p>
      <p className="text-xs text-stone-400 mt-0.5">{label}</p>
    </div>
  );
}
