// Account Fit Scorer: the scoring engine. Pure TypeScript, no dependencies, no DOM.
//
// A fictional software company, Aster Systems, sells program-operations software
// to research-intensive and industrial organizations. This file holds its
// illustrative ideal customer profile (seven weighted criteria with categories or
// numeric bands), twelve fictional accounts with the evidence behind each value,
// and the rules that turn them into an explainable fit score.
//
// The ideas it demonstrates:
// - Every point traces back to a value, the quality of its evidence and a weight.
// - Unknown is never scored as zero: an account with too little evidence is left
//   unranked, with the range it could fall in, instead of being marked poor fit.
// - Engagement, intent and qualification sit beside fit and never change it; they
//   decide the next step (the motion), not the score.
// - Presets change one assumption at a time so you can see which rankings move.
//
// Every criterion, weight, threshold, value and signal is invented for teaching.
// Live version: https://jonathanpward.com/lab/fit-scorer/
/** The notice every export carries. */
export const LAB_NOTICE = 'Fictional demonstration · synthetic data';
/** Names are plain text in this package (the website resolves them through a shared name map). */
const fillDeep = <T>(x: T): T => x;

export const NOTICE = `${LAB_NOTICE}. The company, its ideal customer profile and every account, value and signal are synthetic; the commercial roles and relationships are invented.`;
export const VERSION = '1.0';

export type Quality = 'verified' | 'reported' | 'inferred';
export const QUALITIES: Quality[] = ['verified', 'reported', 'inferred'];
export type Value = string | number | null;

interface CriterionBase { id: string; name: string; question: string; weight: number }
export interface CategoryCriterion extends CriterionBase { kind: 'category'; options: { label: string; points: number }[] }
export interface BandCriterion extends CriterionBase { kind: 'bands'; unit: string; min: number; integer: boolean; bands: { min: number; points: number }[] }
export type Criterion = CategoryCriterion | BandCriterion;

export interface Evidence { value: Value; quality: Quality; note: string }
export const ENGAGEMENT = ['None', 'Low', 'Medium', 'High'] as const;
export const INTENT = ['None observed', 'Researching', 'Active evaluation'] as const;
export const QUALIFICATION = ['Not started', 'In discovery', 'Qualified', 'Disqualified'] as const;
export interface Signals { engagement: (typeof ENGAGEMENT)[number]; intent: (typeof INTENT)[number]; qualification: (typeof QUALIFICATION)[number]; note: string }
export interface Account { id: string; name: string; values: Record<string, Evidence>; signals: Signals }

export interface Settings { coverageThreshold: number; tierStrong: number; tierModerate: number; quality: Record<Quality, number> }
export interface Model { version: 1; criteria: Criterion[]; settings: Settings; accounts: Account[] }

// ---------------------------------------------------------------- defaults
const CRITERIA: Criterion[] = [
  { id: 'operation', name: 'Operation type', question: 'What kind of operation is it?', weight: 20, kind: 'category', options: [
    { label: 'Research and engineering', points: 100 }, { label: 'Mixed research and production', points: 70 }, { label: 'Specialist services', points: 60 },
    { label: 'Field operations only', points: 40 }, { label: 'Commodity production', points: 10 }] },
  { id: 'sites', name: 'Operating sites', question: 'How many operating sites does it run?', weight: 20, kind: 'bands', unit: 'sites', min: 1, integer: true, bands: [
    { min: 1, points: 20 }, { min: 2, points: 60 }, { min: 5, points: 100 }, { min: 20, points: 80 }, { min: 50, points: 50 }] },
  { id: 'region', name: 'Region', question: 'Is it inside the region Aster Systems can support?', weight: 15, kind: 'category', options: [
    { label: 'Core market', points: 100 }, { label: 'Adjacent market', points: 60 }, { label: 'Outside coverage', points: 0 }] },
  { id: 'system', name: 'Current system', question: 'What does it run its programs on today?', weight: 15, kind: 'category', options: [
    { label: 'Legacy on-premises', points: 100 }, { label: 'Paper or spreadsheets', points: 70 }, { label: 'Built in-house', points: 50 }, { label: 'Modern cloud system', points: 20 }] },
  { id: 'teams', name: 'Program teams per site', question: 'How many program teams work at a typical site?', weight: 10, kind: 'bands', unit: 'teams', min: 0, integer: false, bands: [
    { min: 0, points: 30 }, { min: 2, points: 80 }, { min: 5, points: 100 }] },
  { id: 'ownership', name: 'Ownership', question: 'Who owns it, and who makes software decisions?', weight: 10, kind: 'category', options: [
    { label: 'Independent business unit', points: 100 }, { label: 'Investor-backed', points: 80 }, { label: 'Nonprofit or public body', points: 50 }, { label: 'Central corporate procurement', points: 30 }] },
  { id: 'expansion', name: 'Recent expansion', question: 'How many sites has it opened in the last 24 months?', weight: 10, kind: 'bands', unit: 'opened', min: 0, integer: true, bands: [
    { min: 0, points: 40 }, { min: 1, points: 70 }, { min: 2, points: 100 }] },
];

const SETTINGS: Settings = { coverageThreshold: 0.7, tierStrong: 75, tierModerate: 55, quality: { verified: 1, reported: 0.7, inferred: 0.4 } };

const V = (value: Value, quality: Quality, note: string): Evidence => ({ value, quality, note });
const U = (note = 'Not yet researched.'): Evidence => ({ value: null, quality: 'inferred', note });
const S = (engagement: Signals['engagement'], intent: Signals['intent'], qualification: Signals['qualification'], note: string): Signals => ({ engagement, intent, qualification, note });

const ACCOUNTS: Account[] = [
  { id: 'A01', name: 'Meridian Industrial · Industrial Systems', values: {
    operation: V('Research and engineering', 'verified', 'Division profile: engineering and test programs only.'),
    sites: V(8, 'verified', 'Site list shows 8 engineering sites.'),
    region: V('Core market', 'verified', 'All sites in the core market.'),
    system: V('Legacy on-premises', 'reported', 'An engineering manager mentioned a server-based planning system at a trade event.'),
    teams: V(3.5, 'reported', 'Team pages: 28 program teams across 8 sites.'),
    ownership: V('Independent business unit', 'verified', 'Annual report: the division holds its own software budget.'),
    expansion: V(2, 'verified', 'Two site openings announced in trade press.') },
    signals: S('None', 'None observed', 'Not started', 'No contact with Aster Systems yet.') },
  { id: 'A02', name: 'Civic Works · Urban Engineering', values: {
    operation: V('Research and engineering', 'verified', 'Division pages: infrastructure design and engineering programs.'),
    sites: V(26, 'verified', 'Office list shows 26 regional engineering offices.'),
    region: V('Core market', 'verified', 'Core market.'),
    system: V('Modern cloud system', 'reported', 'Job ad asks for experience with a cloud program-management system.'),
    teams: V(4, 'inferred', 'Estimated from office size; not counted.'),
    ownership: V('Investor-backed', 'verified', 'Minority investment in the division announced two years ago.'),
    expansion: V(3, 'reported', 'Press release mentions three acquisitions.') },
    signals: S('Medium', 'Researching', 'Not started', 'Two webinar attendees from head office.') },
  { id: 'A03', name: 'Nexus Biointerfaces · Interface Prototyping Lab', values: {
    operation: V('Research and engineering', 'verified', 'Single prototyping lab.'),
    sites: V(1, 'verified', 'One site.'),
    region: V('Core market', 'verified', 'Core market.'),
    system: V('Paper or spreadsheets', 'reported', 'Lab manager said so on a call.'),
    teams: V(1.5, 'reported', 'One full-time and one part-time program team.'),
    ownership: V('Independent business unit', 'verified', 'The lab holds its own budget.'),
    expansion: V(0, 'verified', 'No new sites.') },
    signals: S('High', 'Active evaluation', 'In discovery', 'Requested a demo; booked a second call.') },
  { id: 'A04', name: 'Vector Automation · Robotics Integration', values: {
    operation: V('Mixed research and production', 'reported', 'Directory listing says mixed research and production.'),
    sites: V(6, 'reported', 'Directory lists 6 sites; website not checked.'),
    region: V('Adjacent market', 'verified', 'Adjacent market.'),
    system: U(),
    teams: U(),
    ownership: V('Investor-backed', 'reported', 'Industry newsletter mentions an investor.'),
    expansion: U() },
    signals: S('Low', 'None observed', 'Not started', 'Opened one email.') },
  { id: 'A05', name: 'Verdant Biosystems · Agricultural Supply', values: {
    operation: V('Commodity production', 'verified', 'Seed and feedstock production with field operations.'),
    sites: V(3, 'verified', 'Three sites.'),
    region: V('Adjacent market', 'verified', 'All three sites in the adjacent market.'),
    system: V('Paper or spreadsheets', 'inferred', 'No system named anywhere; assumed.'),
    teams: V(1.5, 'reported', 'Team page lists 4.5 full-time-equivalent program teams across three sites.'),
    ownership: V('Independent business unit', 'verified', 'Run as a separate business.'),
    expansion: V(0, 'reported', 'No openings found.') },
    signals: S('Medium', 'Researching', 'Not started', 'Downloaded a guide on program scheduling.') },
  { id: 'A06', name: 'Civic Works · Municipal Partners Network', values: {
    operation: V('Research and engineering', 'reported', 'Directory listing.'),
    sites: V(12, 'reported', 'Directory lists 12 member offices.'),
    region: V('Core market', 'verified', 'Core market.'),
    system: V('Legacy on-premises', 'inferred', 'Inferred from the age of the client portal.'),
    teams: U(),
    ownership: V('Independent business unit', 'reported', 'Describes itself as a network of independently run offices.'),
    expansion: V(1, 'inferred', 'A new office appears on a map listing; unconfirmed.') },
    signals: S('None', 'None observed', 'Not started', 'No contact yet.') },
  { id: 'A07', name: 'Vector Automation · Field Service Robotics', values: {
    operation: V('Field operations only', 'verified', 'Field installation and service only.'),
    sites: V(4, 'verified', 'Four sites.'),
    region: V('Adjacent market', 'reported', 'Head office in the adjacent market.'),
    system: V('Built in-house', 'reported', 'Their IT lead described a custom system.'),
    teams: V(6, 'reported', 'Rota suggests about six teams per site.'),
    ownership: V('Independent business unit', 'verified', 'Run as a separate business.'),
    expansion: V(0, 'verified', 'No new sites.') },
    signals: S('Low', 'None observed', 'Disqualified', 'A previous conversation ended: their custom system meets their needs.') },
  { id: 'A08', name: 'Nexus Biointerfaces · Overseas Clinical Engineering', values: {
    operation: V('Research and engineering', 'verified', 'Clinical engineering unit.'),
    sites: V(2, 'verified', 'Two sites.'),
    region: V('Outside coverage', 'verified', 'Outside the region Aster Systems supports.'),
    system: V('Legacy on-premises', 'reported', 'Mentioned in a forum post by staff.'),
    teams: V(1.75, 'reported', 'About 3.5 full-time-equivalent teams across two sites.'),
    ownership: V('Independent business unit', 'verified', 'The unit holds its own budget.'),
    expansion: V(0, 'verified', 'No new sites.') },
    signals: S('High', 'Active evaluation', 'Not started', 'Visited pricing pages repeatedly.') },
  { id: 'A09', name: 'Lumen Data · Applied Research', values: {
    operation: V('Research and engineering', 'inferred', 'Inferred from the name only.'),
    sites: U(), region: U(), system: U(), teams: U(), ownership: U(), expansion: U() },
    signals: S('High', 'Active evaluation', 'Not started', 'Filled in the demo form; nothing else known yet.') },
  { id: 'A10', name: 'Verdant Biosystems · Genomics Research Centers', values: {
    operation: V('Specialist services', 'verified', 'Contract research: sequencing, assays, imaging.'),
    sites: V(5, 'verified', 'Five research centers.'),
    region: V('Core market', 'verified', 'Core market.'),
    system: V('Legacy on-premises', 'verified', 'Confirmed by their operations director.'),
    teams: V(7, 'verified', 'Program directory lists 35 teams.'),
    ownership: V('Investor-backed', 'reported', 'Investor named in trade press.'),
    expansion: V(1, 'reported', 'One new center announced.') },
    signals: S('Low', 'Researching', 'Not started', 'Read two articles on research program workflows.') },
  { id: 'A11', name: 'Meridian Industrial · Logistics Engineering', values: {
    operation: V('Research and engineering', 'verified', 'Network engineering and automation programs across the logistics group.'),
    sites: V(140, 'verified', 'Annual report: 140 sites.'),
    region: V('Core market', 'verified', 'Core market.'),
    system: V('Modern cloud system', 'verified', 'Annual report names a cloud platform rollout.'),
    teams: V(3, 'reported', 'Annual report: about 420 program teams.'),
    ownership: V('Central corporate procurement', 'verified', 'Listed group; central IT procurement.'),
    expansion: V(12, 'reported', 'Annual report: 12 openings.') },
    signals: S('Medium', 'Active evaluation', 'In discovery', 'Issued a request for information to several vendors.') },
  { id: 'A12', name: 'Lumen Data · Research Foundation', values: {
    operation: V('Mixed research and production', 'reported', 'Foundation lab that also publishes small data products.'),
    sites: V(2, 'reported', 'Two sites.'),
    region: V('Core market', 'verified', 'Core market.'),
    system: V('Paper or spreadsheets', 'reported', 'Program coordinator said so.'),
    teams: U(),
    ownership: V('Nonprofit or public body', 'verified', 'Registered charity.'),
    expansion: V(0, 'inferred', 'No announcements found.') },
    signals: S('Low', 'None observed', 'Not started', 'Newsletter subscriber.') },
];

const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));
/** A fresh default model with every name token resolved through the current name map. */
export const defaultModel = (): Model => ({ version: 1, criteria: fillDeep(clone(CRITERIA)), settings: clone(SETTINGS), accounts: fillDeep(clone(ACCOUNTS)) });
/** Reset: always a fresh copy of the defaults, never a shared reference. */
export const reset = defaultModel;

// ---------------------------------------------------------------- presets
export const PRESETS = [
  { id: 'baseline', label: 'Baseline', desc: 'The default profile: operation type and size lead; region and current system next.' },
  { id: 'size', label: 'Size first', desc: 'Assumes larger operations are the priority: operating sites and program teams per site carry more weight.' },
  { id: 'switching', label: 'Switching readiness', desc: 'Assumes the current system matters most: legacy and paper users first, growth second.' },
  { id: 'strict', label: 'Strict evidence', desc: 'Baseline weights, but a score needs evidence for 95% of the weight.' },
] as const;
export type PresetId = (typeof PRESETS)[number]['id'];
const PRESET_WEIGHTS: Record<Exclude<PresetId, 'baseline' | 'strict'>, Record<string, number>> = {
  size: { operation: 15, sites: 30, region: 15, system: 10, teams: 15, ownership: 10, expansion: 5 },
  switching: { operation: 15, sites: 15, region: 10, system: 30, teams: 5, ownership: 10, expansion: 15 },
};
/** A preset changes assumptions (weights, threshold) on a fresh default model; accounts are the defaults. */
export function applyPreset(id: PresetId): Model {
  const m = defaultModel();
  if (id === 'strict') m.settings.coverageThreshold = 0.95;
  if (id === 'size' || id === 'switching') for (const c of m.criteria) c.weight = PRESET_WEIGHTS[id][c.id];
  return m;
}

// ---------------------------------------------------------------- validation
const finite = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
export const MAX_WEIGHT = 1000;

/** Parse one weight typed by a visitor. Blank, negative, non-numeric and absurd values are rejected. */
export function parseWeight(raw: string): { ok: true; value: number } | { ok: false; error: string } {
  const t = raw.trim();
  if (t === '') return { ok: false, error: 'Enter a weight (0 or more).' };
  const n = Number(t);
  if (!Number.isFinite(n)) return { ok: false, error: 'Weights must be numbers.' };
  if (n < 0) return { ok: false, error: 'Weights cannot be negative.' };
  if (n > MAX_WEIGHT) return { ok: false, error: `Weights above ${MAX_WEIGHT} are not accepted.` };
  return { ok: true, value: n };
}

/** Parse a numeric account value; blank means unknown. */
export function parseNumeric(c: BandCriterion, raw: string): { ok: true; value: number | null } | { ok: false; error: string } {
  const t = raw.trim();
  if (t === '') return { ok: true, value: null };
  const n = Number(t);
  if (!Number.isFinite(n)) return { ok: false, error: `${c.name} must be a number, or blank for unknown.` };
  if (n < c.min) return { ok: false, error: `${c.name} cannot be below ${c.min}.` };
  if (c.integer && !Number.isInteger(n)) return { ok: false, error: `${c.name} must be a whole number.` };
  return { ok: true, value: n };
}

export function validateValue(c: Criterion, v: Value): string | null {
  if (v === null) return null;
  if (c.kind === 'category') return typeof v === 'string' && c.options.some((o) => o.label === v) ? null : `${c.name}: "${v}" is not one of the options.`;
  if (!finite(v)) return `${c.name}: value must be a number.`;
  if (v < c.min) return `${c.name}: value cannot be below ${c.min}.`;
  if (c.integer && !Number.isInteger(v)) return `${c.name}: value must be a whole number.`;
  return null;
}

/** Every problem with a model. An empty list means it can be scored. */
export function validateModel(m: Model): string[] {
  const e: string[] = [];
  if (!m || m.version !== 1 || !Array.isArray(m.criteria) || !Array.isArray(m.accounts) || !m.settings) return ['Not a fit-scorer model (version 1).'];
  if (m.criteria.length === 0) e.push('At least one criterion is required.');
  const ids = new Set<string>();
  for (const c of m.criteria) {
    if (ids.has(c.id)) e.push(`Duplicate criterion id "${c.id}".`);
    ids.add(c.id);
    if (!finite(c.weight) || c.weight < 0) e.push(`${c.name}: weight must be a number of 0 or more.`);
    else if (c.weight > MAX_WEIGHT) e.push(`${c.name}: weight above ${MAX_WEIGHT}.`);
    const pts = c.kind === 'category' ? c.options.map((o) => o.points) : c.kind === 'bands' ? c.bands.map((b) => b.points) : [];
    if (c.kind !== 'category' && c.kind !== 'bands') e.push(`${(c as { id: string }).id}: unknown rule type.`);
    if (pts.length === 0) e.push(`${c.name}: the rule needs at least one option or band.`);
    if (pts.some((p) => !finite(p) || p < 0 || p > 100)) e.push(`${c.name}: points must be between 0 and 100.`);
    if (c.kind === 'category' && new Set(c.options.map((o) => o.label)).size !== c.options.length) e.push(`${c.name}: option labels must be unique.`);
    if (c.kind === 'bands') {
      if (c.bands[0]?.min !== c.min) e.push(`${c.name}: the first band must start at the minimum value (${c.min}).`);
      if (c.bands.some((b, i) => i > 0 && !(b.min > c.bands[i - 1].min))) e.push(`${c.name}: band starts must increase.`);
    }
  }
  if (m.criteria.length && m.criteria.every((c) => finite(c.weight)) && m.criteria.reduce((s, c) => s + c.weight, 0) <= 0) e.push('At least one weight must be above zero.');
  const s = m.settings;
  if (!finite(s.coverageThreshold) || s.coverageThreshold <= 0 || s.coverageThreshold > 1) e.push('Coverage threshold must be above 0% and at most 100%.');
  if (!finite(s.tierStrong) || !finite(s.tierModerate) || s.tierModerate < 0 || s.tierStrong > 100 || !(s.tierModerate < s.tierStrong)) e.push('Tier cutoffs must satisfy 0 ≤ Moderate < Strong ≤ 100.');
  for (const q of QUALITIES) if (!finite(s.quality?.[q]) || s.quality[q] < 0 || s.quality[q] > 1) e.push(`Evidence factor for "${q}" must be between 0 and 1.`);
  const aids = new Set<string>();
  for (const a of m.accounts) {
    if (aids.has(a.id)) e.push(`Duplicate account id "${a.id}".`);
    aids.add(a.id);
    for (const c of m.criteria) {
      const ev = a.values?.[c.id];
      if (!ev) { e.push(`${a.name}: missing entry for ${c.name} (use null for unknown).`); continue; }
      const err = validateValue(c, ev.value);
      if (err) e.push(`${a.name}: ${err}`);
      if (!QUALITIES.includes(ev.quality)) e.push(`${a.name}: ${c.name} evidence quality must be verified, reported or inferred.`);
    }
  }
  return e;
}

// ---------------------------------------------------------------- scoring
export function pointsFor(c: Criterion, v: Value): number | null {
  if (v === null || v === undefined || v === '') return null;
  if (c.kind === 'category') { const o = c.options.find((x) => x.label === v); return o ? o.points : null; }
  if (!finite(v)) return null;
  let p: number | null = null;
  for (const b of c.bands) if (v >= b.min) p = b.points;
  return p;
}
const ptsRange = (c: Criterion) => { const p = c.kind === 'category' ? c.options.map((o) => o.points) : c.bands.map((b) => b.points); return [Math.min(...p), Math.max(...p)]; };

export type Status = 'scored' | 'insufficient' | 'invalid';
export type Tier = 'Strong fit' | 'Moderate fit' | 'Weak fit';
export type ConfidenceBand = 'High' | 'Medium' | 'Low';
export interface Line { id: string; name: string; value: Value; known: boolean; points: number | null; weight: number; normWeight: number; contribution: number | null; quality: Quality; note: string }
export interface Result {
  id: string; name: string; order: number; status: Status;
  score: number | null;        // shown fit score (scored accounts only)
  provisional: number | null;  // the same formula over known criteria, even when evidence is insufficient
  coverage: number; confidence: number; confidenceBand: ConfidenceBand;
  tier: Tier | null; min: number | null; max: number | null; rank: number | null;
  lines: Line[]; unknown: string[]; signals: Signals;
}

export const tierOf = (score: number, s: Settings): Tier => (score >= s.tierStrong ? 'Strong fit' : score >= s.tierModerate ? 'Moderate fit' : 'Weak fit');
export const bandOf = (conf: number): ConfidenceBand => (conf >= 0.75 ? 'High' : conf >= 0.5 ? 'Medium' : 'Low');
export const rankKey = (score: number) => Math.round(score * 1e6) / 1e6;
/** Coverage is compared with the threshold after rounding to 9 decimals, so 0.7 typed as a threshold matches 70 of 100 weight exactly. */
export const roundCoverage = (c: number) => Math.round(c * 1e9) / 1e9;

export function scoreAccount(m: Model, a: Account, order = 0): Result {
  const W = m.criteria.reduce((s, c) => s + (finite(c.weight) && c.weight > 0 ? c.weight : 0), 0);
  let E = 0, WP = 0, WQ = 0, lo = 0, hi = 0;
  const lines: Line[] = m.criteria.map((c) => {
    const ev = a.values[c.id] ?? { value: null, quality: 'inferred' as Quality, note: '' };
    const p = pointsFor(c, ev.value);
    const w = finite(c.weight) && c.weight > 0 ? c.weight : 0;
    if (p !== null) { E += w; WP += w * p; WQ += w * (m.settings.quality[ev.quality] ?? 0); lo += w * p; hi += w * p; }
    else { const [mn, mx] = ptsRange(c); lo += w * mn; hi += w * mx; }
    return { id: c.id, name: c.name, value: ev.value, known: p !== null, points: p, weight: w, normWeight: W > 0 ? w / W : 0, contribution: null, quality: ev.quality, note: ev.note };
  });
  const base = { id: a.id, name: a.name, order, rank: null, signals: a.signals, unknown: lines.filter((l) => !l.known).map((l) => l.name), lines };
  if (W <= 0) return { ...base, status: 'invalid', score: null, provisional: null, coverage: 0, confidence: 0, confidenceBand: 'Low', tier: null, min: null, max: null };
  const coverage = E / W, confidence = WQ / W;
  const provisional = E > 0 ? WP / E : null;
  if (E > 0) for (const l of lines) l.contribution = l.points === null ? null : (l.weight * l.points) / E;
  const scored = provisional !== null && roundCoverage(coverage) >= m.settings.coverageThreshold;
  return { ...base, status: scored ? 'scored' : 'insufficient', score: scored ? provisional : null, provisional, coverage, confidence, confidenceBand: bandOf(confidence),
    tier: scored ? tierOf(provisional!, m.settings) : null, min: lo / W, max: hi / W };
}

/** Score every account and rank the scored ones. Unscored accounts have no rank. */
export function scoreAll(m: Model): Result[] {
  const rs = m.accounts.map((a, i) => scoreAccount(m, a, i));
  rs.filter((r) => r.status === 'scored').sort((a, b) => rankKey(b.score!) - rankKey(a.score!) || a.order - b.order).forEach((r, i) => { r.rank = i + 1; });
  return rs;
}

// ---------------------------------------------------------------- comparison
export interface Movement { id: string; name: string; baseRank: number | null; rank: number | null; delta: number | null; change: 'up' | 'down' | 'same' | 'entered' | 'left' | 'unranked' }
export function compareRankings(base: Result[], current: Result[]): Movement[] {
  const b = new Map(base.map((r) => [r.id, r]));
  return current.map((r) => {
    const br = b.get(r.id)?.rank ?? null;
    const change: Movement['change'] = br === null && r.rank === null ? 'unranked' : br === null ? 'entered' : r.rank === null ? 'left' : r.rank < br ? 'up' : r.rank > br ? 'down' : 'same';
    return { id: r.id, name: r.name, baseRank: br, rank: r.rank, delta: br !== null && r.rank !== null ? br - r.rank : null, change };
  });
}
/** One sentence for the live region. */
export function summarize(mv: Movement[]): string {
  const moved = mv.filter((x) => x.change === 'up' || x.change === 'down');
  const entered = mv.filter((x) => x.change === 'entered'), left = mv.filter((x) => x.change === 'left');
  if (!moved.length && !entered.length && !left.length) return 'Ranking matches the baseline.';
  const parts: string[] = [];
  if (moved.length) {
    const top = [...moved].sort((a, b) => Math.abs(b.delta!) - Math.abs(a.delta!))[0];
    parts.push(`${moved.length} account${moved.length === 1 ? '' : 's'} changed rank; largest move: ${top.name} ${top.delta! > 0 ? 'up' : 'down'} ${Math.abs(top.delta!)} to ${top.rank}`);
  }
  if (entered.length) parts.push(`${entered.map((x) => x.name).join(', ')} now ${entered.length === 1 ? 'has' : 'have'} enough evidence to rank`);
  if (left.length) parts.push(`${left.map((x) => x.name).join(', ')} no longer ${left.length === 1 ? 'has' : 'have'} enough evidence to rank`);
  return parts.join('. ') + '.';
}

// ---------------------------------------------------------------- activation (illustrative)
// What a team might do next with each account. Fit (tier, status) and the
// separate signals decide the motion; the motion never feeds back into fit.
// No outreach is sent from this page; the motions are illustrative.
export type Motion = 'Strategic' | 'Growth' | 'Qualification' | 'Nurture' | 'None';
export const MOTIONS: { id: Motion; desc: string }[] = [
  { id: 'Strategic', desc: 'Senior-led, account-specific plan: research the business units, map who decides, tailor the case.' },
  { id: 'Growth', desc: 'Moderate fit already showing intent: a focused sequence on the problem they are researching.' },
  { id: 'Qualification', desc: 'Not enough known to invest yet: research the unknowns or qualify the need before planning a motion.' },
  { id: 'Nurture', desc: 'Low fit or no intent: light, periodic content; revisit when evidence or signals change.' },
  { id: 'None', desc: 'Disqualified in conversation: no motion until something material changes.' },
];
export const MOTION_RULE = [
  'Qualification is Disqualified → None.',
  'Insufficient evidence (or no valid score) → Qualification.',
  'Strong fit → Strategic.',
  'Moderate fit with intent Researching or Active evaluation → Growth.',
  'Weak fit with intent Active evaluation → Qualification.',
  'Otherwise → Nurture.',
];
export const MOTION_NOTE = 'No outreach is sent; motions are illustrative.';
export function motionFor(r: Result): Motion {
  if (r.signals.qualification === 'Disqualified') return 'None';
  if (r.status !== 'scored') return 'Qualification';
  if (r.tier === 'Strong fit') return 'Strategic';
  if (r.tier === 'Moderate fit' && (r.signals.intent === 'Researching' || r.signals.intent === 'Active evaluation')) return 'Growth';
  if (r.signals.intent === 'Active evaluation') return 'Qualification';
  return 'Nurture';
}

// ---------------------------------------------------------------- existing target list (illustrative)
// The accounts a fictional sales team already targets, chosen on name
// recognition and activity rather than fit. Comparing it with the scored
// priorities is a way to challenge assumptions, not a verdict on the team.
export const TARGET_LIST = ['A02', 'A07', 'A08', 'A11'];
export interface TargetCompare {
  confirmed: { id: string; name: string }[];
  questioned: { id: string; name: string; reason: string }[];
  missing: { id: string; name: string; rank: number | null }[];
}
export function compareTargets(results: Result[], list: string[] = TARGET_LIST): TargetCompare {
  const on = new Set(list);
  const out: TargetCompare = { confirmed: [], questioned: [], missing: [] };
  for (const r of results) {
    const strong = r.status === 'scored' && r.tier === 'Strong fit';
    if (on.has(r.id)) {
      if (strong && r.signals.qualification !== 'Disqualified') out.confirmed.push({ id: r.id, name: r.name });
      else out.questioned.push({ id: r.id, name: r.name, reason: r.signals.qualification === 'Disqualified' ? 'disqualified in conversation'
        : r.status === 'insufficient' ? 'insufficient evidence to score' : r.status === 'invalid' ? 'no valid score' : `${r.tier!.toLowerCase()} (${r.score!.toFixed(1)})` });
    } else if (strong && r.signals.qualification !== 'Disqualified') out.missing.push({ id: r.id, name: r.name, rank: r.rank });
  }
  out.missing.sort((a, b) => (a.rank ?? 1e9) - (b.rank ?? 1e9));
  return out;
}

// ---------------------------------------------------------------- export
/** CSV cell: quoted when needed; text that a spreadsheet would run as a formula is prefixed with '. */
export function csvCell(v: unknown): string {
  if (v === null || v === undefined) return '';
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '';
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
export const toCSV = (rows: unknown[][]) => rows.map((r) => r.map(csvCell).join(',')).join('\n') + '\n';
/** Every CSV export starts with the notice as a comment row, then the header. */
export const NOTICE_ROW = () => [`# ${LAB_NOTICE}. Every value is synthetic.`];
/** The format id of the inputs JSON (name-neutral). The pre-09C id is still recognized. */
export const INPUTS_KIND = 'lab-fit-scorer-inputs';
const r4 = (x: number | null) => (x === null ? null : Math.round(x * 1e4) / 1e4);

/** The assumptions only: criteria, rules and settings. Account rows are not
 *  exported (refinement brief, 12 Dec 2026); reading a file back scores the
 *  sample accounts against the imported assumptions. */
export function inputsJSON(m: Model): string {
  return JSON.stringify({ kind: INPUTS_KIND, version: VERSION, notice: NOTICE, model: { version: m.version, criteria: m.criteria, settings: m.settings } }, null, 2) + '\n';
}
export function criteriaCSV(m: Model): string {
  const W = m.criteria.reduce((s, c) => s + Math.max(0, c.weight), 0);
  const rows: unknown[][] = [NOTICE_ROW(), ['criterion_id', 'criterion', 'weight', 'normalized_weight', 'rule_type', 'option_or_band_min', 'points']];
  for (const c of m.criteria) {
    const nw = W > 0 ? r4(c.weight / W) : null;
    if (c.kind === 'category') for (const o of c.options) rows.push([c.id, c.name, c.weight, nw, 'category', o.label, o.points]);
    else for (const b of c.bands) rows.push([c.id, c.name, c.weight, nw, `bands (${c.unit})`, b.min, b.points]);
  }
  rows.push(['setting', 'coverage_threshold', m.settings.coverageThreshold, '', '', '', '']);
  rows.push(['setting', 'tier_strong_min', m.settings.tierStrong, '', '', '', '']);
  rows.push(['setting', 'tier_moderate_min', m.settings.tierModerate, '', '', '', '']);
  for (const q of QUALITIES) rows.push(['setting', `quality_${q}`, m.settings.quality[q], '', '', '', '']);
  return toCSV(rows);
}
export function accountsCSV(m: Model): string {
  const head = ['account_id', 'account'];
  for (const c of m.criteria) head.push(c.id, `${c.id}_evidence`, `${c.id}_note`);
  head.push('engagement', 'intent', 'qualification', 'signals_note');
  const rows: unknown[][] = [NOTICE_ROW(), head];
  for (const a of m.accounts) {
    const r: unknown[] = [a.id, a.name];
    for (const c of m.criteria) { const e = a.values[c.id]; r.push(e?.value ?? '', e && e.value !== null ? e.quality : '', e?.note ?? ''); }
    r.push(a.signals.engagement, a.signals.intent, a.signals.qualification, a.signals.note);
    rows.push(r);
  }
  return toCSV(rows);
}
export const RESULT_HEAD = (m: Model) => ['rank', 'baseline_rank', 'movement', 'account_id', 'account', 'status', 'fit_score', 'tier', 'provisional_score', 'coverage', 'confidence', 'confidence_band', 'range_min', 'range_max', 'unknown_criteria',
  ...m.criteria.flatMap((c) => [`${c.id}_points`, `${c.id}_contribution`]), 'engagement', 'intent', 'qualification', 'motion_illustrative'];
export function resultsCSV(m: Model, results: Result[], base?: Result[]): string {
  const mv = base ? new Map(compareRankings(base, results).map((x) => [x.id, x])) : null;
  const rows: unknown[][] = [NOTICE_ROW(), RESULT_HEAD(m)];
  const sorted = [...results].sort((a, b) => (a.rank ?? 1e9) - (b.rank ?? 1e9) || a.order - b.order);
  for (const r of sorted) {
    const x = mv?.get(r.id);
    rows.push([r.rank, x?.baseRank ?? null, x ? (x.delta !== null ? x.delta : x.change) : null, r.id, r.name, r.status, r4(r.score), r.tier, r4(r.provisional), r4(r.coverage), r4(r.confidence), r.confidenceBand, r4(r.min), r4(r.max), r.unknown.join('; '),
      ...r.lines.flatMap((l) => [l.points, r4(l.contribution)]), r.signals.engagement, r.signals.intent, r.signals.qualification, motionFor(r)]);
  }
  return toCSV(rows);
}

/** Restore a saved model (localStorage). Returns null for anything that does not validate, or that uses
 *  criteria other than the current defaults (e.g. a model saved under the earlier example theme). */
export function parseModel(json: string | null): Model | null {
  if (!json) return null;
  try {
    const m = JSON.parse(json);
    if (validateModel(m).length) return null;
    const ids = CRITERIA.map((c) => c.id).join();
    return (m as Model).criteria.map((c) => c.id).join() === ids ? (m as Model) : null;
  } catch { return null; }
}
/** Read an exported inputs JSON (current or legacy kind) back to a model, or null. */
export function parseInputs(json: string): Model | null {
  try {
    const j = JSON.parse(json);
    if (!j || j.kind !== INPUTS_KIND || !j.model) return null;
    return parseModel(JSON.stringify({ ...j.model, accounts: j.model.accounts ?? defaultModel().accounts }));
  } catch { return null; }
}

// ---------------------------------------------------------------- resources (the kit)
// One list for the page, the manifest endpoint and the kit. Markdown files are
// static and company-neutral (public/lab/fit-scorer/resources/); the CSVs, the
// spreadsheet and the manifest are generated at build through the name resolver.
export const RESOURCE_BASE = '/lab/fit-scorer/resources/';
export const FIT_RESOURCES: { file: string; title: string; format: string; desc: string; generated: boolean }[] = [
  { file: 'START-HERE.md', title: 'Start here', format: 'Markdown', desc: 'What is in the kit, the order to use it in, and what each file is for.', generated: false },
  { file: 'icp-framework.md', title: 'ICP framework', format: 'Markdown', desc: 'How to choose criteria, write scoring rules and set weights, with the Lab’s fictional example profile as a worked example.', generated: false },
  { file: 'scoring-model.xlsx', title: 'Configurable scoring spreadsheet', format: 'XLSX', desc: 'The working file: criteria, rules, settings, the twelve sample accounts, workings and scores, as live formulas. Tested against the prototype. No macros or external links.', generated: true },
  { file: 'scoring-model.csv', title: 'Scoring model', format: 'CSV', desc: 'Criteria, weights, rules and settings for tools other than Excel.', generated: true },
  { file: 'account-research-instructions.md', title: 'Account research instructions', format: 'Markdown', desc: 'For a researcher or an AI assistant: evidence rules, uncertainty, output format and human approval.', generated: false },
  { file: 'validation-confidence-framework.md', title: 'Validation and confidence framework', format: 'Markdown', desc: 'Evidence quality, coverage, confidence, and how to test whether the model ranks well.', generated: false },
  { file: 'implementation-guide.md', title: 'Implementation guide', format: 'Markdown', desc: 'From spreadsheet to operating process: data, ownership, refresh, review and change control.', generated: false },
  { file: 'technical-reference.md', title: 'Technical reference', format: 'Markdown', desc: 'Formulas, normalization, missing-data policy, thresholds, validation and export formats.', generated: false },
  { file: 'validation-checklist.md', title: 'Validation checklist', format: 'Markdown', desc: 'Checks to run before anyone relies on a ranking, with the sample’s expected results.', generated: false },
];
