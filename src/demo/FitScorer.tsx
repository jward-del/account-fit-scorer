// The Account Fit Scorer demo: one choice (the view) and a ranking whose rows open
// the reason behind each score. All scoring comes from ../scorer.ts. Runs in the
// browser; nothing is sent or stored. No inline styles: bars are SVG attributes.
import { useEffect, useMemo, useState } from 'preact/hooks';
import {
  defaultModel, applyPreset, PRESETS, scoreAll, compareRankings, summarize, motionFor, MOTIONS, compareTargets, TARGET_LIST,
  type Model, type PresetId, type Result, type Movement, type Criterion,
} from '../scorer.ts';

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const f0 = (x: number | null) => (x === null ? '—' : Math.round(x).toString());
const fmtValue = (c: Criterion, v: string | number | null) => (v === null ? 'Unknown' : c.kind === 'bands' ? `${v} ${c.unit}` : String(v));
const QLABEL = { verified: 'Verified', reported: 'Reported', inferred: 'Inferred' } as const;

/** Score bar: fill to the score; a thin line marks the range when criteria are unknown. */
function Bar({ r }: { r: Result }) {
  const hasRange = r.min !== null && r.max !== null && r.max - r.min > 1e-9;
  return (
    <svg class="fs-bar" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <rect class="fs-bar-track" x="0" y="4.5" width="100" height="1" />
      {r.score !== null && <rect class="fs-bar-fill" x="0" y="2" width={r.score.toFixed(2)} height="6" />}
      {hasRange && <rect class={r.score === null ? 'fs-bar-range open' : 'fs-bar-range'} x={r.min!.toFixed(2)} y="4" width={(r.max! - r.min!).toFixed(2)} height="2" />}
    </svg>
  );
}

function MoveCell({ m }: { m: Movement | undefined }) {
  if (!m) return null;
  if (m.change === 'up') return <span class="fs-mv up"><span aria-hidden="true">▲ {m.delta}</span><span class="sr-only">up {m.delta}</span></span>;
  if (m.change === 'down') return <span class="fs-mv down"><span aria-hidden="true">▼ {-m.delta!}</span><span class="sr-only">down {-m.delta!}</span></span>;
  if (m.change === 'entered') return <span class="fs-mv">now ranked</span>;
  if (m.change === 'left') return <span class="fs-mv">unresolved</span>;
  return null;
}

export default function FitScorer() {
  const [model, setModel] = useState<Model>(defaultModel);
  const [preset, setPreset] = useState<PresetId>('baseline');
  const [sel, setSel] = useState('A01');
  const [live, setLive] = useState('');

  const baseline = useMemo(() => scoreAll(defaultModel()), []);
  const results = useMemo(() => scoreAll(model), [model]);
  const moves = useMemo(() => compareRankings(baseline, results), [baseline, results]);
  const mvById = useMemo(() => new Map(moves.map((m) => [m.id, m])), [moves]);
  const ordered = useMemo(() => [...results].sort((a, b) => (a.rank ?? 1e9) - (b.rank ?? 1e9) || a.order - b.order), [results]);
  const targets = useMemo(() => compareTargets(results), [results]);
  const cur = results.find((r) => r.id === sel) ?? results[0];
  const ranked = results.filter((r) => r.rank !== null).length;
  const changed = preset !== 'baseline';
  const choose = (id: PresetId) => { setModel(applyPreset(id)); setPreset(id); };

  useEffect(() => { setLive(summarize(moves)); }, [moves]);

  const presetDesc = PRESETS.find((p) => p.id === preset)!.desc;
  const known = cur.lines.filter((l) => l.known);
  const maxC = Math.max(...known.map((l) => l.contribution ?? 0), 1);
  const motion = motionFor(cur);

  return (
    <div class="fs fs-product ix">
      <div class="fs-top">
        <div>
          <p class="ix-spec" id="fs-scn-l">View the ranking by</p>
          <div class="ix-chips" role="radiogroup" aria-labelledby="fs-scn-l">
            {PRESETS.map((p) => (
              <button type="button" role="radio" aria-checked={preset === p.id} tabIndex={preset === p.id ? 0 : -1}
                onClick={() => choose(p.id)}
                onKeyDown={(e) => {
                  const i = PRESETS.findIndex((x) => x.id === p.id);
                  const k = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
                  if (!k) return; e.preventDefault();
                  const n = PRESETS[(i + k + PRESETS.length) % PRESETS.length]; choose(n.id);
                  (e.currentTarget.parentElement?.children[PRESETS.indexOf(n)] as HTMLElement | undefined)?.focus();
                }}>{p.label}</button>
            ))}
          </div>
        </div>
      </div>
      <p class="fs-desc">{presetDesc}</p>
      <p class="fs-live" aria-live="polite" aria-atomic="true">{changed ? <><span class="fs-live-k">Against the baseline</span> {live}</> : <span class="fs-live-k">{ranked} of {results.length} accounts have enough evidence to rank</span>}</p>

      <div class="fs-prod">
        <div class="fs-scroll" role="region" aria-label="Ranking" tabIndex={0}>
          <table class="fs-table fs-rank fs-rank-p">
            <thead><tr><th scope="col">Rank</th><th scope="col">Account</th><th scope="col">Fit</th><th scope="col">Next step</th></tr></thead>
            <tbody>
              {ordered.map((r) => (
                <tr key={r.id} class={[r.id === cur.id ? 'on' : '', r.status !== 'scored' ? 'unscored' : ''].join(' ')}>
                  <td class="num">{r.rank ?? '—'}</td>
                  <th scope="row">
                    <button type="button" class="fs-acct" aria-pressed={r.id === cur.id} onClick={() => setSel(r.id)}>{r.name}</button>
                    {changed && <MoveCell m={mvById.get(r.id)} />}
                  </th>
                  <td class="fs-score">
                    {r.status === 'scored' ? <><span class="num">{f0(r.score)}</span> <span class="fs-tier">{r.tier}</span></> : <span class="fs-ins">Needs research</span>}
                    <Bar r={r} />
                  </td>
                  <td class="fs-motion">{motionFor(r)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <section class="fs-detail" aria-labelledby="fs-det-h" aria-live="polite">
          <p class="ix-spec">Why this account</p>
          <h3 class="fs-det-h" id="fs-det-h">{cur.name}</h3>
          <p class="fs-verdict">
            {cur.status === 'scored'
              ? <>Fit <b>{f0(cur.score)}</b> · {cur.tier} · rank {cur.rank} of {ranked}. Confidence {cur.confidenceBand.toLowerCase()}.{cur.unknown.length > 0 && <> Still unknown: {cur.unknown.join(', ')}.</>}</>
              : <><b>Not ranked yet.</b> Too little is known to score it fairly: it could land anywhere from {f0(cur.min)} to {f0(cur.max)}. Research {cur.unknown.join(', ')} first.</>}
          </p>
          <ul class="fs-why">
            {cur.lines.map((l) => (
              <li key={l.id} class={l.known ? '' : 'unknown'}>
                <span class="fs-why-k">{l.name}</span>
                <span class="fs-why-v">{fmtValue(model.criteria.find((c) => c.id === l.id)!, l.value)}{l.known && <span class="fs-ev"> · {QLABEL[l.quality]}</span>}</span>
                {l.known && l.contribution !== null
                  ? <svg class="fs-cbar" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false"><rect class="fs-cbar-fill" x="0" y="1" width={((l.contribution / maxC) * 100).toFixed(2)} height="6" /></svg>
                  : <span class="fs-unk">not counted</span>}
              </li>
            ))}
          </ul>
          <p class="fs-sig">
            <span class="fs-sig-k">Beside fit, never part of it</span> Engagement {cur.signals.engagement.toLowerCase()} · intent {cur.signals.intent.toLowerCase()} · {cur.signals.qualification.toLowerCase()}. Next step: <b>{motion}</b>{motion !== 'None' && <> ({MOTIONS.find((m) => m.id === motion)?.desc.split(':')[0].toLowerCase()})</>}.
          </p>
        </section>
      </div>

      <section class="fs-targets fs-targets-p" aria-labelledby="fs-tgt-h">
        <p class="ix-spec">Against today’s target list</p>
        <h3 class="fs-det-h" id="fs-tgt-h">What the ranking questions</h3>
        <p class="fs-sub">A fictional sales team already works {TARGET_LIST.length} accounts, chosen on familiarity and activity. Under this view:</p>
        <ul class="fs-tgt-p">
          <li><b>{targets.confirmed.length}</b> of them {targets.confirmed.length === 1 ? 'is' : 'are'} a strong fit{targets.confirmed.length ? `: ${targets.confirmed.map((x) => x.name).join(', ')}` : ''}.</li>
          <li><b>{targets.missing.length}</b> strong-fit {targets.missing.length === 1 ? 'account is' : 'accounts are'} not on the list{targets.missing.length ? `: ${targets.missing.map((x) => x.name).join(', ')}` : ''}.</li>
        </ul>
        <p class="ix-note">A difference is a question to discuss, not a verdict: the list may reflect relationships or timing the model cannot see.</p>
      </section>
    </div>
  );
}
