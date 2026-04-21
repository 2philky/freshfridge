import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

function formatValue(value, unit = '') {
  if (value === null || value === undefined) return '—';
  const num = Number(value);
  if (!Number.isFinite(num)) return '—';
  const display = Number.isInteger(num) ? String(num) : num.toFixed(1).replace(/\.0$/, '');
  return unit ? `${display}${unit}` : display;
}

function MacroBar({ label, value, unit, color, max }) {
  const num = Number(value) || 0;
  const pct = max > 0 ? Math.min((num / max) * 100, 100) : 0;

  return (
    <div className="flex items-center gap-2">
      <span className="w-16 text-xs font-medium text-slate-500">{label}</span>
      <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
        <div
          className={`h-full rounded-full ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="w-12 text-right text-xs font-semibold text-slate-700">
        {formatValue(value, unit)}
      </span>
    </div>
  );
}

export default function NutritionPanel({ nutritionFacts, nutritionHint, defaultExpanded = false }) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  if (!nutritionFacts && !nutritionHint) return null;

  const hasDetailedFacts = nutritionFacts && (
    nutritionFacts.calories !== null ||
    nutritionFacts.protein_g !== null ||
    nutritionFacts.carbs_g !== null ||
    nutritionFacts.fat_g !== null
  );

  // Collapsed view: show a compact summary line
  if (!expanded) {
    const summaryParts = [];
    if (nutritionFacts?.calories != null) summaryParts.push(`${Math.round(nutritionFacts.calories)} cal`);
    else if (nutritionHint?.primary) summaryParts.push(nutritionHint.primary);

    if (nutritionFacts?.protein_g != null) summaryParts.push(`${formatValue(nutritionFacts.protein_g, 'g')} protein`);
    else if (nutritionHint?.secondary) summaryParts.push(nutritionHint.secondary);

    if (summaryParts.length === 0) return null;

    return (
      <button
        type="button"
        onClick={() => hasDetailedFacts && setExpanded(true)}
        className="mt-1.5 flex items-center gap-1 text-sm text-slate-400 dark:text-slate-500 hover:text-slate-600 transition"
      >
        <span>{summaryParts.join(' · ')}</span>
        {hasDetailedFacts && <ChevronDown className="w-3.5 h-3.5" />}
      </button>
    );
  }

  // Expanded view: full nutrition panel
  const facts = nutritionFacts || {};

  return (
    <div className="mt-2 rounded-2xl border border-slate-100 bg-slate-50/80 p-3">
      <button
        type="button"
        onClick={() => setExpanded(false)}
        className="flex w-full items-center justify-between mb-2"
      >
        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Nutrition Facts</span>
        <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
      </button>

      {facts.serving_size && (
        <p className="mb-2 text-xs text-slate-500">Serving: {facts.serving_size}</p>
      )}

      {facts.calories != null && (
        <div className="mb-2 flex items-baseline gap-1">
          <span className="text-2xl font-bold text-slate-900">{Math.round(facts.calories)}</span>
          <span className="text-sm font-medium text-slate-500">cal</span>
        </div>
      )}

      <div className="space-y-1.5">
        {facts.protein_g != null && (
          <MacroBar label="Protein" value={facts.protein_g} unit="g" color="bg-blue-500" max={50} />
        )}
        {facts.carbs_g != null && (
          <MacroBar label="Carbs" value={facts.carbs_g} unit="g" color="bg-amber-500" max={80} />
        )}
        {facts.fat_g != null && (
          <MacroBar label="Fat" value={facts.fat_g} unit="g" color="bg-rose-400" max={65} />
        )}
        {facts.fiber_g != null && (
          <MacroBar label="Fiber" value={facts.fiber_g} unit="g" color="bg-green-500" max={30} />
        )}
        {facts.sugar_g != null && (
          <MacroBar label="Sugar" value={facts.sugar_g} unit="g" color="bg-purple-400" max={50} />
        )}
        {facts.sodium_mg != null && (
          <MacroBar label="Sodium" value={facts.sodium_mg} unit="mg" color="bg-slate-400" max={2300} />
        )}
      </div>

      {facts.source && (
        <p className="mt-2 text-[10px] font-medium uppercase tracking-wider text-slate-400">
          Source: {facts.source}
        </p>
      )}
    </div>
  );
}
