'use client';

import { useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import type { FoodAnalysis, MealType } from '@/lib/types';
import { saveEntry, generateId } from '@/lib/storage';
import { OverallRiskBar, RiskBadge, ImpactBadge } from '@/components/RiskBadge';

const MEAL_OPTIONS: { value: MealType; label: string; icon: string }[] = [
  { value: 'breakfast', label: 'Breakfast', icon: '🌅' },
  { value: 'lunch', label: 'Lunch', icon: '☀️' },
  { value: 'dinner', label: 'Dinner', icon: '🌙' },
  { value: 'snack', label: 'Snack', icon: '🍎' },
];

type Step = 'photo' | 'details' | 'analysing' | 'result';

export default function NewEntryPage() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<Step>('photo');
  const [imageUrl, setImageUrl] = useState<string>('');
  const [imageBase64, setImageBase64] = useState<string>('');
  const [mimeType, setMimeType] = useState<string>('image/jpeg');
  const [mealType, setMealType] = useState<MealType>('lunch');
  const [notes, setNotes] = useState('');
  const [analysis, setAnalysis] = useState<FoodAnalysis | null>(null);
  const [error, setError] = useState('');

  const handleFileSelect = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file.');
      return;
    }
    setMimeType(file.type);
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      setImageUrl(result);
      // Strip the data URL prefix to get pure base64
      const base64 = result.split(',')[1];
      setImageBase64(base64);
      setStep('details');
      setError('');
    };
    reader.readAsDataURL(file);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const file = e.dataTransfer.files[0];
      if (file) handleFileSelect(file);
    },
    [handleFileSelect]
  );

  const handleAnalyse = async () => {
    setStep('analysing');
    setError('');
    try {
      const res = await fetch('/api/analyze-food', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64, mimeType }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Analysis failed');
      }
      const data: FoodAnalysis = await res.json();
      setAnalysis(data);
      setStep('result');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
      setStep('details');
    }
  };

  const handleSave = () => {
    const entry = {
      id: generateId(),
      timestamp: new Date().toISOString(),
      imageUrl,
      mealType,
      notes,
      analysis: analysis ?? undefined,
    };
    saveEntry(entry);
    router.push(`/diary/${entry.id}`);
  };

  return (
    <main className="min-h-screen bg-stone-50 pb-24">
      {/* Header */}
      <div className="bg-white border-b border-stone-100 sticky top-0 z-40">
        <div className="max-w-lg mx-auto px-4 py-4 flex items-center gap-3">
          <button
            onClick={() => router.back()}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-stone-100"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
          </button>
          <div>
            <h1 className="text-base font-bold text-stone-900">Log a Meal</h1>
            <p className="text-xs text-stone-400">
              {step === 'photo' && 'Upload a photo of your meal'}
              {step === 'details' && 'Add meal details'}
              {step === 'analysing' && 'Analysing your meal…'}
              {step === 'result' && 'Analysis complete'}
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 pt-5 space-y-5">
        {/* Step: Photo */}
        {step === 'photo' && (
          <div className="space-y-4">
            <div
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
              onClick={() => fileRef.current?.click()}
              className="border-2 border-dashed border-stone-200 rounded-2xl p-12 text-center cursor-pointer hover:border-emerald-400 hover:bg-emerald-50 transition-colors"
            >
              <div className="text-5xl mb-3">📷</div>
              <p className="font-semibold text-stone-700">Tap to add a photo</p>
              <p className="text-sm text-stone-400 mt-1">Or drag and drop an image here</p>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileSelect(file);
              }}
            />
            {error && <p className="text-red-600 text-sm text-center">{error}</p>}
          </div>
        )}

        {/* Step: Details */}
        {step === 'details' && (
          <div className="space-y-5">
            {/* Photo preview */}
            <div className="rounded-2xl overflow-hidden bg-stone-100 aspect-video">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={imageUrl} alt="Meal" className="w-full h-full object-cover" />
            </div>

            {/* Change photo */}
            <button
              onClick={() => { setStep('photo'); setImageUrl(''); setImageBase64(''); }}
              className="text-sm text-stone-500 hover:text-stone-700 underline"
            >
              Change photo
            </button>

            {/* Meal type */}
            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-2">Meal type</label>
              <div className="flex gap-2 flex-wrap">
                {MEAL_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setMealType(opt.value)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                      mealType === opt.value
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white text-stone-600 border-stone-200 hover:border-stone-300'
                    }`}
                  >
                    {opt.icon} {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="block text-sm font-semibold text-stone-700 mb-2">
                Notes <span className="font-normal text-stone-400">(optional)</span>
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="How did you feel before? Any known ingredients? Restaurant name?"
                className="w-full border border-stone-200 rounded-xl p-3 text-sm text-stone-700 placeholder:text-stone-300 resize-none h-24 focus:outline-none focus:border-emerald-400"
              />
            </div>

            {error && <p className="text-red-600 text-sm">{error}</p>}

            {/* Buttons */}
            <div className="space-y-2">
              <button
                onClick={handleAnalyse}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 rounded-xl transition-colors"
              >
                🔍 Analyse with AI
              </button>
              <button
                onClick={handleSave}
                className="w-full bg-white border border-stone-200 text-stone-600 font-medium py-3 rounded-xl hover:bg-stone-50 transition-colors text-sm"
              >
                Save without analysis
              </button>
            </div>
          </div>
        )}

        {/* Step: Analysing */}
        {step === 'analysing' && (
          <div className="text-center py-16 space-y-4">
            <div className="w-16 h-16 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin mx-auto" />
            <div>
              <p className="font-semibold text-stone-700">Analysing your meal…</p>
              <p className="text-sm text-stone-400 mt-1">Identifying foods and Crohn&apos;s risk factors</p>
            </div>
          </div>
        )}

        {/* Step: Result */}
        {step === 'result' && analysis && (
          <div className="space-y-5">
            {/* Photo + overall risk */}
            <div className="bg-white rounded-2xl border border-stone-100 overflow-hidden">
              <div className="aspect-video bg-stone-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imageUrl} alt="Meal" className="w-full h-full object-cover" />
              </div>
              <div className="p-4">
                <OverallRiskBar level={analysis.overallRisk} />
                <p className="text-sm text-stone-600 mt-3">{analysis.summary}</p>
              </div>
            </div>

            {/* Foods identified */}
            {analysis.foods.map((food, i) => (
              <div key={i} className="bg-white rounded-2xl border border-stone-100 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-stone-800 capitalize">{food.name}</h3>
                  <RiskBadge level={food.crohnsRiskLevel} />
                </div>

                {/* Components */}
                <div className="flex flex-wrap gap-1.5">
                  {food.components.map((comp, j) => (
                    <ImpactBadge key={j} level={comp.impact} label={comp.name} />
                  ))}
                </div>

                {/* Risk factors */}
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

                {/* Serving notes */}
                {food.servingNotes && (
                  <p className="text-xs text-emerald-700 bg-emerald-50 rounded-xl p-3">
                    💡 {food.servingNotes}
                  </p>
                )}

                {/* Component explanations */}
                <div className="space-y-2">
                  {food.components.filter(c => c.impact !== 'neutral').map((comp, j) => (
                    <div key={j} className="text-xs text-stone-500">
                      <span className="font-medium text-stone-700">{comp.name}:</span> {comp.explanation}
                    </div>
                  ))}
                </div>
              </div>
            ))}

            {/* Recommendations */}
            {analysis.recommendations.length > 0 && (
              <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4 space-y-2">
                <h3 className="font-semibold text-emerald-800 text-sm">Recommendations</h3>
                {analysis.recommendations.map((rec, i) => (
                  <p key={i} className="text-sm text-emerald-700 flex gap-2">
                    <span className="shrink-0">•</span>
                    {rec}
                  </p>
                ))}
              </div>
            )}

            {/* Disclaimer */}
            <p className="text-xs text-stone-400 text-center px-4">
              This is informational only. Individual triggers vary. Always consult your IBD specialist.
            </p>

            {/* Save button */}
            <button
              onClick={handleSave}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 rounded-xl transition-colors"
            >
              Save to diary
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
