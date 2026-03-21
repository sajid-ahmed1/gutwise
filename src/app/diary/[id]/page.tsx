'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import type { FoodEntry, SymptomLog } from '@/lib/types';
import { getEntry, saveEntry, deleteEntry } from '@/lib/storage';
import { OverallRiskBar, RiskBadge, ImpactBadge } from '@/components/RiskBadge';

const SYMPTOMS: { key: keyof Omit<SymptomLog, 'loggedAt' | 'notes'>; label: string; icon: string }[] = [
  { key: 'pain', label: 'Abdominal Pain', icon: '😣' },
  { key: 'bloating', label: 'Bloating', icon: '🎈' },
  { key: 'urgency', label: 'Urgency', icon: '🚽' },
  { key: 'nausea', label: 'Nausea', icon: '🤢' },
  { key: 'fatigue', label: 'Fatigue', icon: '😴' },
];

const MEAL_ICONS: Record<string, string> = {
  breakfast: '🌅',
  lunch: '☀️',
  dinner: '🌙',
  snack: '🍎',
};

export default function EntryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [entry, setEntry] = useState<FoodEntry | null>(null);
  const [showSymptomForm, setShowSymptomForm] = useState(false);
  const [symptomValues, setSymptomValues] = useState({ pain: 0, bloating: 0, urgency: 0, nausea: 0, fatigue: 0 });
  const [symptomNotes, setSymptomNotes] = useState('');

  useEffect(() => {
    const e = getEntry(id);
    if (e) {
      setEntry(e);
      if (e.symptoms) {
        setSymptomValues({
          pain: e.symptoms.pain,
          bloating: e.symptoms.bloating,
          urgency: e.symptoms.urgency,
          nausea: e.symptoms.nausea,
          fatigue: e.symptoms.fatigue,
        });
        setSymptomNotes(e.symptoms.notes);
      }
    }
  }, [id]);

  const handleSaveSymptoms = () => {
    if (!entry) return;
    const updated: FoodEntry = {
      ...entry,
      symptoms: {
        ...symptomValues,
        loggedAt: new Date().toISOString(),
        notes: symptomNotes,
      },
    };
    saveEntry(updated);
    setEntry(updated);
    setShowSymptomForm(false);
  };

  const handleDelete = () => {
    if (!confirm('Delete this diary entry?')) return;
    deleteEntry(id);
    router.push('/');
  };

  if (!entry) {
    return (
      <main className="min-h-screen bg-stone-50 flex items-center justify-center">
        <p className="text-stone-400">Entry not found</p>
      </main>
    );
  }

  const date = new Date(entry.timestamp);
  const dateStr = date.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
  const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <main className="min-h-screen bg-stone-50 pb-24">
      {/* Header */}
      <div className="bg-white border-b border-stone-100 sticky top-0 z-40">
        <div className="max-w-lg mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.back()}
              className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-stone-100"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
            </button>
            <div>
              <p className="text-xs text-stone-400">{dateStr}</p>
              <h1 className="font-bold text-stone-900 text-sm">
                {MEAL_ICONS[entry.mealType]} {entry.mealType.charAt(0).toUpperCase() + entry.mealType.slice(1)} · {timeStr}
              </h1>
            </div>
          </div>
          <button onClick={handleDelete} className="text-red-500 hover:text-red-700 p-2">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
              <path d="M10 11v6M14 11v6" />
              <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
            </svg>
          </button>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 pt-5 space-y-5">
        {/* Photo */}
        {entry.imageUrl && (
          <div className="rounded-2xl overflow-hidden aspect-video bg-stone-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={entry.imageUrl} alt="Meal" className="w-full h-full object-cover" />
          </div>
        )}

        {/* Notes */}
        {entry.notes && (
          <div className="bg-white rounded-2xl border border-stone-100 p-4">
            <p className="text-xs font-semibold text-stone-400 uppercase tracking-wide mb-1">Your notes</p>
            <p className="text-sm text-stone-700">{entry.notes}</p>
          </div>
        )}

        {/* Analysis */}
        {entry.analysis ? (
          <>
            <div className="bg-white rounded-2xl border border-stone-100 p-4">
              <OverallRiskBar level={entry.analysis.overallRisk} />
              <p className="text-sm text-stone-600 mt-3">{entry.analysis.summary}</p>
            </div>

            {entry.analysis.foods.map((food, i) => (
              <div key={i} className="bg-white rounded-2xl border border-stone-100 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-stone-800 capitalize">{food.name}</h3>
                  <RiskBadge level={food.crohnsRiskLevel} />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {food.components.map((comp, j) => (
                    <ImpactBadge key={j} level={comp.impact} label={comp.name} />
                  ))}
                </div>

                {food.riskFactors.length > 0 && (
                  <div className="bg-stone-50 rounded-xl p-3 space-y-1">
                    {food.riskFactors.map((rf, j) => (
                      <p key={j} className="text-xs text-stone-600 flex gap-2">
                        <span className="text-amber-500 shrink-0">⚠</span>
                        {rf}
                      </p>
                    ))}
                  </div>
                )}

                {food.servingNotes && (
                  <p className="text-xs text-emerald-700 bg-emerald-50 rounded-xl p-3">
                    💡 {food.servingNotes}
                  </p>
                )}

                <div className="space-y-2">
                  {food.components.filter(c => c.impact !== 'neutral').map((comp, j) => (
                    <div key={j} className="text-xs text-stone-500">
                      <span className="font-medium text-stone-700">{comp.name}:</span> {comp.explanation}
                    </div>
                  ))}
                </div>
              </div>
            ))}

            {entry.analysis.recommendations.length > 0 && (
              <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4 space-y-2">
                <h3 className="font-semibold text-emerald-800 text-sm">Recommendations</h3>
                {entry.analysis.recommendations.map((rec, i) => (
                  <p key={i} className="text-sm text-emerald-700 flex gap-2">
                    <span className="shrink-0">•</span>
                    {rec}
                  </p>
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="bg-stone-100 rounded-2xl p-6 text-center">
            <p className="text-stone-500 text-sm">No AI analysis for this entry.</p>
          </div>
        )}

        {/* Symptoms section */}
        <div className="bg-white rounded-2xl border border-stone-100 overflow-hidden">
          <div className="p-4 flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-stone-800">Symptom Log</h2>
              <p className="text-xs text-stone-400 mt-0.5">How did you feel after this meal?</p>
            </div>
            <button
              onClick={() => setShowSymptomForm(!showSymptomForm)}
              className="text-sm font-medium text-emerald-600 hover:text-emerald-700"
            >
              {entry.symptoms ? 'Edit' : '+ Log'}
            </button>
          </div>

          {entry.symptoms && !showSymptomForm && (
            <div className="px-4 pb-4 space-y-3">
              {SYMPTOMS.map(({ key, label, icon }) => (
                <div key={key} className="flex items-center justify-between">
                  <span className="text-sm text-stone-600">{icon} {label}</span>
                  <SymptomScore value={entry.symptoms![key] as number} />
                </div>
              ))}
              {entry.symptoms.notes && (
                <p className="text-xs text-stone-500 mt-2 italic">&ldquo;{entry.symptoms.notes}&rdquo;</p>
              )}
            </div>
          )}

          {showSymptomForm && (
            <div className="px-4 pb-4 space-y-4">
              {SYMPTOMS.map(({ key, label, icon }) => (
                <div key={key}>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm font-medium text-stone-700">{icon} {label}</span>
                    <span className="text-sm text-stone-500">
                      {symptomValues[key] === 0 ? 'None' : symptomValues[key] <= 2 ? 'Mild' : symptomValues[key] <= 3 ? 'Moderate' : 'Severe'}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    {[0, 1, 2, 3, 4, 5].map((v) => (
                      <button
                        key={v}
                        onClick={() => setSymptomValues(prev => ({ ...prev, [key]: v }))}
                        className={`flex-1 h-8 rounded-lg text-xs font-bold transition-colors ${
                          symptomValues[key] === v
                            ? v === 0 ? 'bg-emerald-500 text-white' : v <= 2 ? 'bg-amber-400 text-white' : 'bg-red-500 text-white'
                            : 'bg-stone-100 text-stone-500 hover:bg-stone-200'
                        }`}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1.5">Notes</label>
                <textarea
                  value={symptomNotes}
                  onChange={(e) => setSymptomNotes(e.target.value)}
                  placeholder="Any additional notes about how you felt…"
                  className="w-full border border-stone-200 rounded-xl p-3 text-sm text-stone-700 placeholder:text-stone-300 resize-none h-20 focus:outline-none focus:border-emerald-400"
                />
              </div>
              <button
                onClick={handleSaveSymptoms}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 rounded-xl transition-colors"
              >
                Save symptoms
              </button>
            </div>
          )}
        </div>

        <p className="text-xs text-stone-400 text-center px-4 pb-4">
          This is informational only. Individual triggers vary. Always consult your IBD specialist.
        </p>
      </div>
    </main>
  );
}

function SymptomScore({ value }: { value: number }) {
  const color = value === 0 ? 'text-emerald-600' : value <= 2 ? 'text-amber-600' : 'text-red-600';
  const label = value === 0 ? 'None' : value === 1 ? 'Very mild' : value === 2 ? 'Mild' : value === 3 ? 'Moderate' : value === 4 ? 'Severe' : 'Very severe';
  return <span className={`text-sm font-semibold ${color}`}>{value}/5 · {label}</span>;
}
