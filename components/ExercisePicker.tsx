import React, { useMemo, useState } from 'react';
import { clips, type MoveKitClip } from 'virtual:movekit-clips';
import { MoveKitPlayer } from './MoveKitPlayer';

const ALL = 'All';

const uniqueSorted = (values: (string | null)[]) =>
  [ALL, ...Array.from(new Set(values.filter((v): v is string => !!v))).sort()];

const titleCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const difficultyStyle: Record<string, string> = {
  beginner: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
  intermediate: 'bg-amber-500/15 text-amber-300 ring-amber-500/30',
  advanced: 'bg-rose-500/15 text-rose-300 ring-rose-500/30',
};

function Chip({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${className}`}>
      {children}
    </span>
  );
}

function Select({ label, value, options, onChange }: {
  label: string; value: string; options: string[]; onChange: (v: string) => void;
}) {
  return (
    <label className="flex flex-col gap-1 text-xs font-medium text-gray-400">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-md bg-base-200 border border-base-300 px-3 py-2 text-sm text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-primary"
      >
        {options.map((o) => <option key={o} value={o}>{o === ALL ? o : titleCase(o)}</option>)}
      </select>
    </label>
  );
}

function ExerciseDetail({ clip }: { clip: MoveKitClip }) {
  return (
    <div className="rounded-xl border border-base-300 bg-base-200/60 overflow-hidden">
      <MoveKitPlayer clip={clip} />
      <div className="p-5 space-y-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-xl font-bold text-gray-100">{clip.name}</h3>
            {clip.difficulty && (
              <Chip className={difficultyStyle[clip.difficulty] ?? 'bg-base-300 text-gray-300 ring-base-300'}>
                {titleCase(clip.difficulty)}
              </Chip>
            )}
          </div>
          {clip.aliases.length > 0 && (
            <p className="mt-1 text-xs text-gray-500">Also called: {clip.aliases.join(', ')}</p>
          )}
          {clip.description && <p className="mt-3 text-sm text-gray-300">{clip.description}</p>}
        </div>

        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-xs uppercase tracking-wide text-gray-500">Primary</dt>
            <dd className="text-gray-200">{clip.primaryMuscles.join(', ') || '—'}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-gray-500">Secondary</dt>
            <dd className="text-gray-200">{clip.secondaryMuscles.join(', ') || '—'}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-gray-500">Equipment</dt>
            <dd className="text-gray-200">{clip.equipment.join(', ') || 'None'}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-gray-500">Pattern</dt>
            <dd className="text-gray-200">{clip.movementPattern.join(', ') || '—'}</dd>
          </div>
        </dl>

        {clip.instructions.length > 0 && (
          <div>
            <h4 className="text-sm font-semibold text-gray-100 mb-2">How to do it</h4>
            <ol className="list-decimal list-inside space-y-1 text-sm text-gray-300">
              {clip.instructions.map((step, i) => <li key={i}>{step}</li>)}
            </ol>
          </div>
        )}

        {clip.commonMistakes.length > 0 && (
          <div>
            <h4 className="text-sm font-semibold text-gray-100 mb-2">Common mistakes</h4>
            <ul className="space-y-1 text-sm text-gray-300">
              {clip.commonMistakes.map((m, i) => (
                <li key={i} className="flex gap-2"><span className="text-rose-400">✕</span>{m}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ExercisePicker() {
  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState(ALL);
  const [equipment, setEquipment] = useState(ALL);
  const [difficulty, setDifficulty] = useState(ALL);
  const [activeId, setActiveId] = useState<string | null>(clips[0]?.id ?? null);

  const muscles = useMemo(() => uniqueSorted(clips.flatMap((c) => c.primaryMuscles)), []);
  const equipments = useMemo(() => uniqueSorted(clips.flatMap((c) => c.equipment)), []);
  const difficulties = useMemo(() => uniqueSorted(clips.map((c) => c.difficulty)), []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return clips.filter((c) =>
      (muscle === ALL || c.primaryMuscles.includes(muscle)) &&
      (equipment === ALL || c.equipment.includes(equipment)) &&
      (difficulty === ALL || c.difficulty === difficulty) &&
      (!q || [c.name, ...c.aliases, ...c.primaryMuscles, ...c.secondaryMuscles]
        .some((s) => s.toLowerCase().includes(q))),
    );
  }, [query, muscle, equipment, difficulty]);

  const active = filtered.find((c) => c.id === activeId) ?? filtered[0] ?? null;
  const hasFilters = query || muscle !== ALL || equipment !== ALL || difficulty !== ALL;

  if (clips.length === 0) {
    return (
      <div className="max-w-xl mx-auto text-center rounded-xl border border-base-300 bg-base-200/60 p-8">
        <h2 className="text-xl font-bold text-gray-100">No exercises imported yet</h2>
        <p className="mt-2 text-sm text-gray-400">Run the MoveKit importer from the project root, then restart the dev server:</p>
        <code className="mt-4 block rounded-md bg-black/40 px-3 py-2 text-left text-xs text-gray-200">
          MOVEKIT_ASSETS_DIR=public/movekit node movekit/import.mjs
        </code>
      </div>
    );
  }

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-100">Exercise Library</h2>
        <p className="text-sm text-gray-400">{clips.length} exercises with looping 3D demonstrations.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 items-end">
        <label className="flex flex-col gap-1 text-xs font-medium text-gray-400 lg:col-span-2">
          Search
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Name, alias or muscle…"
            className="rounded-md bg-base-200 border border-base-300 px-3 py-2 text-sm text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-brand-primary"
          />
        </label>
        <Select label="Muscle" value={muscle} options={muscles} onChange={setMuscle} />
        <Select label="Equipment" value={equipment} options={equipments} onChange={setEquipment} />
        <Select label="Difficulty" value={difficulty} options={difficulties} onChange={setDifficulty} />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <div className="mb-2 flex items-center justify-between text-xs text-gray-500">
            <span>{filtered.length} of {clips.length} shown</span>
            {hasFilters && (
              <button
                type="button"
                onClick={() => { setQuery(''); setMuscle(ALL); setEquipment(ALL); setDifficulty(ALL); }}
                className="text-brand-primary hover:text-brand-secondary font-medium"
              >
                Clear filters
              </button>
            )}
          </div>
          {filtered.length === 0 ? (
            <p className="rounded-xl border border-dashed border-base-300 p-8 text-center text-sm text-gray-400">
              No exercises match these filters.
            </p>
          ) : (
            <ul className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {filtered.map((c) => {
                const selected = active?.id === c.id;
                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => setActiveId(c.id)}
                      aria-pressed={selected}
                      className={`group w-full text-left rounded-lg overflow-hidden border transition focus:outline-none focus:ring-2 focus:ring-brand-primary ${
                        selected ? 'border-brand-primary ring-1 ring-brand-primary' : 'border-base-300 hover:border-gray-500'
                      }`}
                    >
                      {c.poster
                        ? <img src={c.poster} alt="" loading="lazy" className="aspect-video w-full object-contain bg-black" />
                        : <span className="flex aspect-video w-full items-center justify-center bg-black text-xs text-gray-500">No preview</span>}
                      <span className="block px-2.5 py-2 bg-base-200/80">
                        <span className="block text-sm font-medium text-gray-100 truncate">{c.name}</span>
                        <span className="block text-xs text-gray-500 truncate">{c.primaryMuscles.join(', ')}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="lg:col-span-2">
          <div className="lg:sticky lg:top-24">
            {active && <ExerciseDetail clip={active} />}
          </div>
        </div>
      </div>

      <p className="text-xs text-gray-600">Exercise animations by MoveKit.</p>
    </section>
  );
}
