// Account Fit Scorer tests. Run: npm test
import {
  defaultModel, reset, applyPreset, PRESETS, scoreAll, scoreAccount, pointsFor, validateModel, parseWeight, parseNumeric,
  compareRankings, summarize, inputsJSON, criteriaCSV, accountsCSV, resultsCSV, RESULT_HEAD, csvCell, parseModel, rankKey,
  motionFor, MOTIONS, MOTION_RULE, MOTION_NOTE, compareTargets, TARGET_LIST, parseInputs, NOTICE,
  type Model, type BandCriterion, type CategoryCriterion,
  LAB_NOTICE,
} from './scorer.ts';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

let failed = 0, passed = 0;
const ok = (name: string, cond: unknown, detail = '') => { if (cond) passed++; else { failed++; console.error(`FAIL ${name}${detail ? ': ' + detail : ''}`); } };
const near = (a: number | null | undefined, b: number, eps = 1e-9) => a !== null && a !== undefined && Math.abs(a - b) < eps;
const byId = (m: Model) => new Map(scoreAll(m).map((r) => [r.id, r]));
const crit = (m: Model, id: string) => m.criteria.find((c) => c.id === id)!;

// 1 Defaults are valid, fictional and complete
const d = defaultModel();
ok('default model validates', validateModel(d).length === 0, validateModel(d).join(' | '));
ok('5–8 criteria', d.criteria.length >= 5 && d.criteria.length <= 8);
ok('8–12 accounts', d.accounts.length >= 8 && d.accounts.length <= 12);
ok('every known value has an evidence note', d.accounts.every((a) => d.criteria.every((c) => a.values[c.id].value === null || a.values[c.id].note.trim().length > 0)));
ok('every account has signals', d.accounts.every((a) => a.signals.engagement && a.signals.intent && a.signals.qualification));
ok('every preset validates', PRESETS.every((p) => validateModel(applyPreset(p.id)).length === 0));

// 2 Normalization: points on 0–100, weights normalized to 1, score = weighted mean over known
ok('category points', pointsFor(crit(d, 'operation'), 'Mixed research and production') === 70);
ok('band lower edge', pointsFor(crit(d, 'sites'), 5) === 100);
ok('band just below edge', pointsFor(crit(d, 'sites'), 4) === 60);
ok('band top', pointsFor(crit(d, 'sites'), 500) === 50);
ok('band decimal', pointsFor(crit(d, 'teams'), 1.99) === 30);
ok('unknown is null, not 0', pointsFor(crit(d, 'operation'), null) === null);
ok('unrecognized option is null', pointsFor(crit(d, 'operation'), 'Zoo') === null);
const base = scoreAll(d);
const alder = base.find((r) => r.id === 'A01')!;
ok('normalized weights sum to 1', near(alder.lines.reduce((s, l) => s + l.normWeight, 0), 1));
ok('contributions sum to score', near(alder.lines.reduce((s, l) => s + (l.contribution ?? 0), 0), alder.score!));
ok('hand-calculated A01 = 98', near(alder.score, (20 * 100 + 20 * 100 + 15 * 100 + 15 * 100 + 10 * 80 + 10 * 100 + 10 * 100) / 100));
ok('scores within 0–100', base.every((r) => r.provisional === null || (r.provisional >= 0 && r.provisional <= 100)));
ok('scaling all weights leaves scores unchanged', (() => { const m = defaultModel(); m.criteria.forEach((c) => (c.weight *= 7)); const s = byId(m); return base.every((r) => r.score === null ? s.get(r.id)!.score === null : near(s.get(r.id)!.score, r.score)); })());

// 3 Missing data: excluded from the denominator, reported as coverage, never 0
const dun = base.find((r) => r.id === 'A04')!;
ok('A04 coverage 65%', near(dun.coverage, 0.65));
ok('A04 below threshold is insufficient', dun.status === 'insufficient' && dun.score === null && dun.rank === null && dun.tier === null);
ok('provisional uses known criteria only', near(dun.provisional, (20 * 70 + 20 * 100 + 15 * 60 + 10 * 80) / 65));
ok('unknown listed', dun.unknown.length === 3);
ok('range brackets provisional', dun.min! <= dun.provisional! && dun.provisional! <= dun.max!);
ok('range min uses lowest points for unknowns', near(dun.min, (20 * 70 + 20 * 100 + 15 * 60 + 15 * 20 + 10 * 30 + 10 * 80 + 10 * 40) / 100));
ok('unknown is not treated as 0 (provisional above zero-filled score)', dun.provisional! > (20 * 70 + 20 * 100 + 15 * 60 + 10 * 80) / 100);
const fs = base.find((r) => r.id === 'A06')!;
ok('A06 scored at 90% coverage', fs.status === 'scored' && near(fs.coverage, 0.9));
ok('score lies within its range', base.every((r) => r.score === null || (r.min! - 1e-9 <= r.score && r.score <= r.max! + 1e-9)));
ok('full coverage: min = max = score', base.filter((r) => r.coverage === 1).every((r) => near(r.min, r.score!) && near(r.max, r.score!)));

// 4 All-unknown account
const allU = defaultModel();
for (const c of allU.criteria) allU.accounts[0].values[c.id] = { value: null, quality: 'inferred', note: '' };
const u = scoreAccount(allU, allU.accounts[0]);
ok('all-unknown: no score, no division by zero', u.status === 'insufficient' && u.score === null && u.provisional === null && u.coverage === 0 && u.confidence === 0);
ok('all-unknown: contributions null, numbers finite', u.lines.every((l) => l.contribution === null) && Number.isFinite(u.min!) && Number.isFinite(u.max!));

// 5 Coverage threshold
const t = defaultModel(); t.settings.coverageThreshold = 0.65;
ok('threshold at exactly 65% admits A04', byId(t).get('A04')!.status === 'scored');
t.settings.coverageThreshold = 0.6500001;
ok('threshold just above 65% excludes A04', byId(t).get('A04')!.status === 'insufficient');
const strict = byId(applyPreset('strict'));
ok('strict preset withholds 90%-coverage accounts', strict.get('A06')!.status === 'insufficient' && strict.get('A12')!.status === 'insufficient');
ok('threshold 0 rejected', validateModel({ ...defaultModel(), settings: { ...defaultModel().settings, coverageThreshold: 0 } }).length > 0);
ok('threshold above 1 rejected', validateModel({ ...defaultModel(), settings: { ...defaultModel().settings, coverageThreshold: 1.2 } }).length > 0);

// 6 Weights: zero, negative, invalid
const z = defaultModel(); z.criteria.forEach((c) => (c.weight = 0));
ok('all-zero weights rejected by validation', validateModel(z).some((e) => /above zero/.test(e)));
const zr = scoreAll(z);
ok('all-zero weights: every account invalid, no NaN, no rank', zr.every((r) => r.status === 'invalid' && r.score === null && r.rank === null && !Number.isNaN(r.coverage)));
const one = defaultModel(); one.criteria.forEach((c) => (c.weight = c.id === 'region' ? 5 : 0));
const oner = byId(one);
ok('single weight: score is that criterion’s points', near(oner.get('A08')!.score, 0) && near(oner.get('A01')!.score, 100));
ok('zero-weight criterion does not affect coverage', near(oner.get('A04')!.coverage, 1));
ok('zero-weight unknown does not block a score', oner.get('A09')!.status === 'insufficient' && near(oner.get('A09')!.coverage, 0));
const neg = defaultModel(); neg.criteria[0].weight = -5;
ok('negative weight rejected by validation', validateModel(neg).some((e) => /weight/.test(e)));
ok('parseWeight negative', !parseWeight('-1').ok);
ok('parseWeight text', !parseWeight('abc').ok);
ok('parseWeight blank', !parseWeight('  ').ok);
ok('parseWeight huge', !parseWeight('1e9').ok);
ok('parseWeight Infinity', !parseWeight('Infinity').ok);
ok('parseWeight zero ok', (() => { const r = parseWeight('0'); return r.ok && r.value === 0; })());
ok('parseWeight decimal ok', (() => { const r = parseWeight(' 12.5 '); return r.ok && r.value === 12.5; })());
ok('NaN weight rejected', (() => { const m = defaultModel(); m.criteria[1].weight = NaN; return validateModel(m).length > 0; })());

// 7 Invalid input
const loc = crit(d, 'sites') as BandCriterion, vets = crit(d, 'teams') as BandCriterion;
ok('numeric blank = unknown', (() => { const r = parseNumeric(loc, ''); return r.ok && r.value === null; })());
ok('numeric below min rejected', !parseNumeric(loc, '0').ok);
ok('numeric fraction rejected for whole-number criterion', !parseNumeric(loc, '2.5').ok);
ok('numeric fraction ok for teams per site', parseNumeric(vets, '2.5').ok);
ok('numeric text rejected', !parseNumeric(vets, 'many').ok);
ok('bad category value rejected', (() => { const m = defaultModel(); m.accounts[0].values.operation.value = 'Zoo'; return validateModel(m).length > 0; })());
ok('bad quality rejected', (() => { const m = defaultModel(); (m.accounts[0].values.operation as { quality: string }).quality = 'guess'; return validateModel(m).length > 0; })());
ok('missing value entry rejected', (() => { const m = defaultModel(); delete m.accounts[0].values.teams; return validateModel(m).length > 0; })());
ok('points out of range rejected', (() => { const m = defaultModel(); (m.criteria[0] as CategoryCriterion).options[0].points = 120; return validateModel(m).length > 0; })());
ok('non-increasing bands rejected', (() => { const m = defaultModel(); (m.criteria[1] as BandCriterion).bands[2].min = 2; return validateModel(m).length > 0; })());
ok('tier cutoffs inverted rejected', (() => { const m = defaultModel(); m.settings.tierModerate = 80; return validateModel(m).length > 0; })());
ok('quality factor out of range rejected', (() => { const m = defaultModel(); m.settings.quality.inferred = 2; return validateModel(m).length > 0; })());
ok('garbage model rejected', validateModel({} as Model).length > 0);

// 8 Confidence and tiers
ok('confidence ≤ coverage', base.every((r) => r.confidence <= r.coverage + 1e-12));
ok('downgrading evidence lowers confidence only', (() => { const m = defaultModel(); Object.values(m.accounts[0].values).forEach((v) => (v.quality = 'inferred')); const r = byId(m).get('A01')!; return near(r.score, alder.score!) && r.confidence < alder.confidence && r.confidenceBand === 'Low'; })());
ok('high score can carry medium confidence (A06)', fs.tier === 'Strong fit' && fs.confidenceBand === 'Medium');
ok('tiers present: strong, moderate, weak', ['Strong fit', 'Moderate fit', 'Weak fit'].every((x) => base.some((r) => r.tier === x)));
ok('tier boundary inclusive', (() => { const m = defaultModel(); m.settings.tierStrong = 98; return byId(m).get('A01')!.tier === 'Strong fit'; })());

// 9 Fit is separate from engagement, intent and qualification
ok('signals do not change fit', (() => { const m = defaultModel(); m.accounts.forEach((a) => { a.signals.engagement = 'High'; a.signals.intent = 'Active evaluation'; a.signals.qualification = 'Disqualified'; }); const s = byId(m); return base.every((r) => r.score === s.get(r.id)!.score && r.rank === s.get(r.id)!.rank && r.confidence === s.get(r.id)!.confidence); })());
ok('high engagement, unknown fit exists (A09)', (() => { const r = base.find((x) => x.id === 'A09')!; return r.signals.engagement === 'High' && r.status === 'insufficient'; })());

// 9b Claims made in the page copy, the tour and the resources stay true
const byId0 = (id: string) => base.find((r) => r.id === id)!;
ok('copy: A09 would score 100 on one inferred value', byId0('A09').provisional === 100 && byId0('A09').lines.filter((l) => l.known).length === 1);
ok('copy: A06 ranks second, medium confidence', byId0('A06').rank === 2 && byId0('A06').confidenceBand === 'Medium');
ok('copy: A11 actively evaluating, moderate fit', byId0('A11').signals.intent === 'Active evaluation' && byId0('A11').tier === 'Moderate fit');
ok('copy: A01 best fit, no engagement', byId0('A01').rank === 1 && byId0('A01').signals.engagement === 'None');
ok('copy: A04 78.5 provisional, range 61–86', near(byId0('A04').provisional, 78.5, 0.05) && near(byId0('A04').min, 61, 0.05) && near(byId0('A04').max, 86, 0.05));
ok('copy: 10 of 12 ranked at baseline', base.filter((r) => r.rank).length === 10);
ok('copy: switching readiness moves A08 up 4 to 4', (() => { const x = compareRankings(base, scoreAll(applyPreset('switching'))).find((y) => y.id === 'A08')!; return x.change === 'up' && x.rank === 4 && x.delta === 4; })());
ok('copy: A12 is moderate fit with no intent', byId0('A12').tier === 'Moderate fit' && byId0('A12').signals.intent === 'None observed');

// 9c Accounts are business units of the six supporting organizations, two each
{
  const orgs = ['Meridian Industrial', 'Civic Works', 'Nexus Biointerfaces', 'Vector Automation', 'Verdant Biosystems', 'Lumen Data'];
  const ids: Record<string, string> = { A01: orgs[0], A02: orgs[1], A03: orgs[2], A04: orgs[3], A05: orgs[4], A06: orgs[1], A07: orgs[3], A08: orgs[2], A09: orgs[5], A10: orgs[4], A11: orgs[0], A12: orgs[5] };
  const src = readFileSync(fileURLToPath(new URL('./scorer.ts', import.meta.url)), 'utf8');
  for (const [id, org] of Object.entries(ids)) ok(`${id} belongs to ${org}`, src.includes(`id: '${id}', name: '${org} · `));
  ok('two business units per supporting organization', orgs.every((o) => Object.values(ids).filter((x) => x === o).length === 2));
  ok('no account for the seller (Aster Systems is the perspective)', !Object.values(ids).includes('Aster Systems'));
}

// 9d Activation motions (illustrative): from fit and signals, never into fit
{
  const mot = new Map(base.map((r) => [r.id, motionFor(r)]));
  ok('motion: Strong fit is Strategic', base.filter((r) => r.tier === 'Strong fit' && r.signals.qualification !== 'Disqualified').every((r) => mot.get(r.id) === 'Strategic'));
  ok('motion: disqualified is None (A07)', mot.get('A07') === 'None');
  ok('motion: insufficient evidence is Qualification (A04, A09)', mot.get('A04') === 'Qualification' && mot.get('A09') === 'Qualification');
  ok('motion: moderate fit with active evaluation is Growth (A11)', mot.get('A11') === 'Growth');
  ok('motion: moderate fit, no intent is Nurture (A12)', mot.get('A12') === 'Nurture');
  ok('motion: weak fit researching is Nurture (A05)', mot.get('A05') === 'Nurture');
  ok('motion: weak fit actively evaluating is Qualification', (() => { const m = defaultModel(); m.accounts.find((a) => a.id === 'A05')!.signals.intent = 'Active evaluation'; return motionFor(byId(m).get('A05')!) === 'Qualification'; })());
  const m = defaultModel(); m.accounts.find((a) => a.id === 'A12')!.signals.intent = 'Researching';
  const after = byId(m).get('A12')!;
  ok('tour example: A12 intent → Researching changes motion Nurture → Growth', motionFor(after) === 'Growth');
  ok('tour example: and leaves fit, rank and confidence unchanged', after.score === byId0('A12').score && after.rank === byId0('A12').rank && after.confidence === byId0('A12').confidence);
  ok('every motion has a description and the rule has six lines', MOTIONS.length === 5 && MOTION_RULE.length === 6 && /No outreach/.test(MOTION_NOTE));
  ok('results CSV carries the motion', resultsCSV(d, base).includes(',Strategic'));
}

// 9e Existing target list (illustrative)
{
  const t = compareTargets(base);
  ok('target list has four accounts', TARGET_LIST.length === 4);
  ok('target list: A02 confirmed', t.confirmed.map((x) => x.id).join() === 'A02');
  ok('target list: A07 disqualified, A08 and A11 moderate', t.questioned.map((x) => x.id).join() === 'A07,A08,A11' && /disqualified/.test(t.questioned[0].reason) && /moderate fit/.test(t.questioned[1].reason));
  ok('target list: A01, A06, A10 strong but missing, in rank order', t.missing.map((x) => x.id).join() === 'A01,A06,A10');
  ok('target list: every account accounted for once at most', new Set([...t.confirmed, ...t.questioned, ...t.missing].map((x) => x.id)).size === t.confirmed.length + t.questioned.length + t.missing.length);
  const strictT = compareTargets(scoreAll(applyPreset('strict')));
  ok('target list follows the scores (strict preset drops A06 from missing)', !strictT.missing.some((x) => x.id === 'A06'));
}

// 10 Ranking and comparison
const ranks = base.filter((r) => r.rank !== null).map((r) => r.rank!).sort((a, b) => a - b);
ok('ranks are 1..n without gaps', ranks.every((r, i) => r === i + 1));
ok('ranked in descending score', base.filter((r) => r.rank).sort((a, b) => a.rank! - b.rank!).every((r, i, a) => i === 0 || a[i - 1].score! >= r.score!));
ok('baseline compares as unchanged', summarize(compareRankings(base, base)) === 'Ranking matches the baseline.');
const sz = scoreAll(applyPreset('size'));
const mv = compareRankings(base, sz);
ok('size preset moves ranks', mv.some((x) => x.change === 'up') && mv.some((x) => x.change === 'down'));
ok('size preset brings A04 in', mv.find((x) => x.id === 'A04')!.change === 'entered');
ok('movement deltas consistent', mv.every((x) => x.delta === null || x.delta === x.baseRank! - x.rank!));
ok('strict preset: accounts leave the ranking', compareRankings(base, scoreAll(applyPreset('strict'))).filter((x) => x.change === 'left').length === 2);
ok('summary names the largest move', /largest move/.test(summarize(mv)));
ok('every non-baseline preset changes the ranking', PRESETS.filter((p) => p.id !== 'baseline').every((p) => summarize(compareRankings(base, scoreAll(applyPreset(p.id)))) !== 'Ranking matches the baseline.'));
ok('editing an account value moves it', (() => { const m = defaultModel(); m.accounts.find((a) => a.id === 'A03')!.values.sites.value = 8; const x = compareRankings(base, scoreAll(m)).find((y) => y.id === 'A03')!; return x.change === 'up' && x.rank === 4; })());
ok('ties broken by list order', (() => { const m = defaultModel(); m.accounts[1] = { ...JSON.parse(JSON.stringify(m.accounts[0])), id: 'TWIN', name: 'Twin' }; const r = byId(m); return r.get('A01')!.rank! < r.get('TWIN')!.rank! && near(r.get('A01')!.score, r.get('TWIN')!.score!); })());
ok('rank key rounds to 6 decimals', rankKey(66.66666666666) === 66.666667);

// 11 Reset
const edited = reset(); edited.criteria[0].weight = 99; edited.accounts[0].name = 'Changed';
ok('reset returns fresh defaults', JSON.stringify(reset()) === JSON.stringify(defaultModel()) && reset().criteria[0].weight === 20 && reset().accounts[0].name !== 'Changed');
ok('presets do not mutate defaults', (() => { applyPreset('size').criteria[0].weight = 1; return defaultModel().criteria[0].weight === 20; })());
ok('scoring does not mutate the model', (() => { const m = defaultModel(); const s = JSON.stringify(m); scoreAll(m); return JSON.stringify(m) === s; })());

// 12 Export shape
const j = JSON.parse(inputsJSON(d));
ok('inputs JSON carries the assumptions and no account rows', j.kind === 'lab-fit-scorer-inputs' && !('accounts' in j.model) && JSON.stringify(j.model.criteria) === JSON.stringify(d.criteria) && JSON.stringify(j.model.settings) === JSON.stringify(d.settings));
ok('inputs JSON reads back to the full valid model', JSON.stringify(parseInputs(inputsJSON(d))) === JSON.stringify(d));
ok('inputs JSON carries the notice', j.notice.startsWith(LAB_NOTICE));
ok('inputs JSON parses back', parseInputs(inputsJSON(d)) !== null && parseInputs('{"kind":"other"}') === null);
const lines = (s: string) => s.trimEnd().split('\n');
const cc = lines(criteriaCSV(d));
const ruleRows = d.criteria.reduce((s, c) => s + (c.kind === 'category' ? c.options.length : c.bands.length), 0);
ok('criteria CSV: notice + header + rules + 6 settings', cc.length === 2 + ruleRows + 6, String(cc.length));
ok('criteria CSV opens with the notice', cc[0].startsWith(`# ${LAB_NOTICE}`) && cc[1].startsWith('criterion_id,'));
ok('criteria CSV normalized weight', cc[2].includes(',0.2,'));
const ac = lines(accountsCSV(d));
ok('accounts CSV: notice + header + one row per account', ac.length === 2 + d.accounts.length && ac[0].startsWith('# '));
ok('accounts CSV header width', ac[1].split(',').length === 2 + d.criteria.length * 3 + 4);
const rc = lines(resultsCSV(d, base, base));
ok('results CSV: notice + header + one row per account', rc.length === 2 + d.accounts.length && rc[0].startsWith('# '));
ok('results CSV header matches', rc[1] === RESULT_HEAD(d).join(','));
ok('results CSV first row is rank 1', rc[2].startsWith('1,1,0,A01,'));
ok('results CSV unscored rows last and blank score', rc.slice(-2).every((r) => /,insufficient,,/.test(r)));
ok('results CSV unscored rows have motion Qualification', rc.slice(-2).every((r) => r.endsWith(',Qualification')));
ok('csv escapes quotes and commas', csvCell('a "b", c') === '"a ""b"", c"');
ok('csv neutralizes formulas', csvCell('=HYPERLINK("x")').startsWith(`"'=`) && csvCell('+1') === "'+1" && csvCell(-3) === '-3');
ok('csv null and NaN are blank', csvCell(null) === '' && csvCell(NaN) === '');

// 13 Saved state
ok('parseModel accepts a valid model', parseModel(JSON.stringify(d)) !== null);
ok('parseModel rejects junk', parseModel('{') === null && parseModel(null) === null && parseModel('{"version":2}') === null);
ok('parseModel ignores a model saved under the old criteria ids', (() => { const m = defaultModel(); m.criteria[0].id = 'practice'; Object.values(m.accounts).forEach((a) => { a.values.practice = a.values.operation; delete a.values.operation; }); return validateModel(m).length === 0 && parseModel(JSON.stringify(m)) === null; })());
ok('parseModel rejects negative weights', (() => { const m = defaultModel(); m.criteria[0].weight = -1; return parseModel(JSON.stringify(m)) === null; })());

// 14 Names are plain text: nothing is left unresolved in any export
{
  const m = defaultModel(), r = scoreAll(m);
  const all = [inputsJSON(m), criteriaCSV(m), accountsCSV(m), resultsCSV(m, r, r), summarize(compareRankings(r, scoreAll(applyPreset('size')))), JSON.stringify(compareTargets(r)), NOTICE, ...PRESETS.map((p) => p.desc)].join('\n');
  ok('no unresolved name tokens in any export', !all.includes('{{'));
  ok('account names are the neutral fictional names', m.accounts[0].name === 'Meridian Industrial · Industrial Systems' && m.accounts[8].name.startsWith('Lumen Data'));
  ok('region question names the perspective company', (m.criteria.find((c) => c.id === 'region')!.question).includes('Aster Systems'));
}

if (failed) { console.error(`FAILED: ${failed} of ${passed + failed} checks`); process.exit(1); }
console.log(`PASS: ${passed} checks`);
