'use client';

import { useEffect, useState } from 'react';
import type { FoodEntry, ComponentType } from '@/lib/types';
import { getEntries } from '@/lib/storage';

// Component type labels and icons
const COMPONENT_INFO: Partial<Record<ComponentType, { label: string; icon: string; description: string }>> = {
  fat: { label: 'High Fat', icon: '🧈', description: 'High-fat foods can trigger diarrhea and cramping' },
  dairy: { label: 'Dairy / Lactose', icon: '🥛', description: 'Many Crohn\'s patients are lactose intolerant' },
  fiber: { label: 'High Fibre', icon: '🌾', description: 'High-residue foods may cause blockages during flare-ups' },
  gluten: { label: 'Gluten', icon: '🍞', description: 'Can cause inflammation in some IBD patients' },
  spice: { label: 'Spicy', icon: '🌶️', description: 'Irritates the intestinal lining' },
  fodmap: { label: 'High-FODMAP', icon: '🧅', description: 'Fermentable carbs cause bloating and urgency' },
  processed: { label: 'Processed', icon: '🏭', description: 'Artificial additives may be pro-inflammatory' },
  caffeine: { label: 'Caffeine', icon: '☕', description: 'Stimulates gut motility, may worsen symptoms' },
  alcohol: { label: 'Alcohol', icon: '🍺', description: 'Intestinal irritant and inflammatory' },
  artificial: { label: 'Artificial Additives', icon: '🧪', description: 'May trigger inflammation' },
};

interface ComponentStat {
  type: ComponentType;
  count: number;
  avgSymptomScore: number;
  hasCorrelation: boolean;
}

function computeInsights(entries: FoodEntry[]): ComponentStat[] {
  const stats: Record<string, { count: number; symptomScores: number[] }> = {};

  entries.forEach((entry) => {
    if (!entry.analysis) return;

    const avgSymptom = entry.symptoms
      ? (entry.symptoms.pain + entry.symptoms.bloating + entry.symptoms.urgency + entry.symptoms.nausea + entry.symptoms.fatigue) / 5
      : null;

    entry.analysis.foods.forEach((food) => {
      food.components.forEach((comp) => {
        if (!stats[comp.type]) stats[comp.type] = { count: 0, symptomScores: [] };
        stats[comp.type].count++;
        if (avgSymptom !== null) {
          stats[comp.type].symptomScores.push(avgSymptom);
        }
      });
    });
  });

  return Object.entries(stats)
    .map(([type, data]) => {
      const avgScore = data.symptomScores.length > 0
        ? data.symptomScores.reduce((a, b) => a + b, 0) / data.symptomScores.length
        : 0;
      return {
        type: type as ComponentType,
        count: data.count,
        avgSymptomScore: Math.round(avgScore * 10) / 10,
        hasCorrelation: avgScore >= 2.5 && data.symptomScores.length >= 2,
      };
    })
    .sort((a, b) => b.count - a.count);
}

function getRiskMeals(entries: FoodEntry[]) {
  return entries
    .filter((e) => e.analysis?.overallRisk === 'high')
    .slice(0, 5);
}

function getSymptomTrend(entries: FoodEntry[]) {
  return entries
    .filter((e) => e.symptoms)
    .slice(0, 7)
    .reverse()
    .map((e) => ({
      date: new Date(e.timestamp).toLocaleDateString([], { weekday: 'short' }),
      score: Math.round(
        ((e.symptoms!.pain + e.symptoms!.bloating + e.symptoms!.urgency + e.symptoms!.nausea + e.symptoms!.fatigue) / 5) * 10
      ) / 10,
    }));
}

export default function InsightsPage() {
  const [entries, setEntries] = useState<FoodEntry[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setEntries(getEntries());
    setLoaded(true);
  }, []);

  const insights = computeInsights(entries);
  const correlatedComponents = insights.filter((s) => s.hasCorrelation);
  const highRiskMeals = getRiskMeals(entries);
  const trend = getSymptomTrend(entries);
  const analyzedEntries = entries.filter((e) => e.analysis).length;

  return (
    <main className="min-h-screen bg-stone-50 pb-24">
      {/* Header */}
      <div className="bg-white border-b border-stone-100 sticky top-0 z-40">
        <div className="max-w-lg mx-auto px-4 py-4">
          <h1 className="text-xl font-bold text-stone-900">Insights</h1>
          <p className="text-xs text-stone-400">Your food patterns & potential triggers</p>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 pt-5 space-y-6">
        {/* Not enough data */}
        {loaded && analyzedEntries < 3 && (
          <div className="bg-amber-50 border border-amber-100 rounded-2xl p-5 text-center space-y-2">
            <p className="text-2xl">📊</p>
            <p className="font-semibold text-amber-900">Keep logging meals</p>
            <p className="text-sm text-amber-700">
              Log at least 3 analysed meals to see patterns. You have {analyzedEntries} so far.
            </p>
          </div>
        )}

        {/* Potential triggers */}
        {correlatedComponents.length > 0 && (
          <section className="space-y-3">
            <SectionHeader
              title="Potential Triggers"
              subtitle="Components that appear alongside higher symptom scores"
              icon="🚨"
            />
            {correlatedComponents.map((stat) => {
              const info = COMPONENT_INFO[stat.type];
              if (!info) return null;
              return (
                <div key={stat.type} className="bg-white rounded-2xl border border-red-100 p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{info.icon}</span>
                      <div>
                        <p className="font-semibold text-stone-800">{info.label}</p>
                        <p className="text-xs text-stone-400">{info.description}</p>
                      </div>
                    </div>
                    <div className="text-right shrink-0 ml-3">
                      <p className="text-red-600 font-bold text-sm">{stat.avgSymptomScore.toFixed(1)}/5</p>
                      <p className="text-xs text-stone-400">avg symptoms</p>
                    </div>
                  </div>
                  <CorrelationBar score={stat.avgSymptomScore} />
                </div>
              );
            })}
          </section>
        )}

        {/* Symptom trend */}
        {trend.length >= 2 && (
          <section className="space-y-3">
            <SectionHeader title="Symptom Trend" subtitle="Last 7 logged meals with symptoms" icon="📈" />
            <div className="bg-white rounded-2xl border border-stone-100 p-4">
              <div className="flex items-end justify-between gap-1 h-20">
                {trend.map((t, i) => {
                  const pct = t.score / 5;
                  const height = Math.max(pct * 100, 8);
                  const color = t.score < 1.5 ? 'bg-emerald-400' : t.score < 3 ? 'bg-amber-400' : 'bg-red-400';
                  return (
                    <div key={i} className="flex-1 flex flex-col items-center gap-1">
                      <span className="text-xs text-stone-400 font-medium">{t.score}</span>
                      <div
                        className={`w-full rounded-t-md ${color} transition-all`}
                        style={{ height: `${height}%` }}
                      />
                      <span className="text-xs text-stone-400">{t.date}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Most common food components */}
        {insights.length > 0 && (
          <section className="space-y-3">
            <SectionHeader title="Most Eaten Components" subtitle="What's most common in your diet" icon="🍽️" />
            <div className="bg-white rounded-2xl border border-stone-100 divide-y divide-stone-50">
              {insights.slice(0, 8).map((stat) => {
                const info = COMPONENT_INFO[stat.type];
                if (!info) return null;
                const maxCount = insights[0].count;
                return (
                  <div key={stat.type} className="px-4 py-3 flex items-center gap-3">
                    <span className="text-lg w-6 text-center">{info.icon}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-stone-700">{info.label}</p>
                      <div className="w-full bg-stone-100 rounded-full h-1.5 mt-1">
                        <div
                          className="h-1.5 rounded-full bg-stone-400 transition-all"
                          style={{ width: `${(stat.count / maxCount) * 100}%` }}
                        />
                      </div>
                    </div>
                    <span className="text-xs text-stone-400 font-medium shrink-0">{stat.count}×</span>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* High risk meals */}
        {highRiskMeals.length > 0 && (
          <section className="space-y-3">
            <SectionHeader title="High-Risk Meals" subtitle="Meals flagged as high Crohn's risk" icon="⚠️" />
            <div className="space-y-2">
              {highRiskMeals.map((entry) => (
                <a key={entry.id} href={`/diary/${entry.id}`} className="block">
                  <div className="bg-white rounded-2xl border border-red-100 p-3 flex gap-3 items-center hover:shadow-sm transition-shadow">
                    {entry.imageUrl && (
                      <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 bg-stone-100">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={entry.imageUrl} alt="" className="w-full h-full object-cover" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-stone-800 truncate">
                        {entry.analysis?.foods.map((f) => f.name).join(', ')}
                      </p>
                      <p className="text-xs text-stone-400">
                        {new Date(entry.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-red-600 shrink-0">High risk</span>
                  </div>
                </a>
              ))}
            </div>
          </section>
        )}

        <p className="text-xs text-stone-400 text-center px-4 pb-4">
          Correlations are based on your personal data. Triggers vary between individuals. Consult your IBD team for medical advice.
        </p>
      </div>
    </main>
  );
}

function SectionHeader({ title, subtitle, icon }: { title: string; subtitle: string; icon: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-lg">{icon}</span>
      <div>
        <h2 className="font-bold text-stone-800 text-sm">{title}</h2>
        <p className="text-xs text-stone-400">{subtitle}</p>
      </div>
    </div>
  );
}

function CorrelationBar({ score }: { score: number }) {
  const pct = (score / 5) * 100;
  const color = score < 2 ? 'bg-emerald-400' : score < 3.5 ? 'bg-amber-400' : 'bg-red-500';
  return (
    <div className="mt-3 w-full bg-stone-100 rounded-full h-1.5">
      <div className={`h-1.5 rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} />
    </div>
  );
}
