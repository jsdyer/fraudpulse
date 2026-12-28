import { bills, notesFor } from './bank-model.mjs';

// A round needs comparable totals for the five denominations in both years.
// Use the displayed design totals, never the headline or police seizures.
export function comparisons(table) {
  const rounds = [];
  for (const key of Object.keys(table)) {
    const year = Number(key);
    if (!table[year - 1]) continue;
    const before = notesFor(table[year - 1]).counts;
    const after = notesFor(table[year]).counts;
    if (![...before, ...after].every(v => Number.isSafeInteger(v) && v >= 0)
        || before.includes(0)) continue;
    const lanes = bills.map((bill, i) => ({
      bill, before:before[i], after:after[i], ratio:after[i]/before[i]
    }));
    const [winner, second] = [...lanes].sort((a,b) => b.ratio - a.ratio);
    if (winner.ratio === second.ratio) continue;
    const most = Math.max(...after);
    const leaders = lanes.filter(l => l.after === most);
    const choices = year === 2025 ? [5,20,100] :
      lanes.filter(l => l !== winner).slice(year % 3, year % 3 + 2)
        .map(l => l.bill).concat(winner.bill).sort((a,b) => a-b);
    const question = year === 2025 ? 'Which bill saw counterfeit detections more than quadruple?' :
      winner.ratio < 1 ? 'Which bill’s counterfeit detections fell least by percentage?' :
      winner.ratio === 1 ? 'Which bill’s counterfeit count stayed flat?' :
      'Which bill’s counterfeit detections grew fastest by percentage?';
    rounds.push({year, lanes, winner, leaders, choices, question});
  }
  return rounds.sort((a,b) => b.year - a.year);
}

export function raceState(search,hash,rounds) {
  const params = new URLSearchParams(hash.slice(1));
  if (search || (hash && params.get('notes') !== 'race') || !rounds.length) return null;
  const round = rounds.find(r => r.year === Number(params.get('year')))
    || rounds.find(r => r.year === 2025) || rounds[0];
  const answered = params.get('view') === 'answer';
  const measure = answered && ['before','ratio'].includes(params.get('measure'))
    ? params.get('measure') : 'after';
  return {round,answered,measure};
}

export function raceHash(round,answered,measure) {
  const p = new URLSearchParams({notes:'race',view:answered ? 'answer' : 'play'});
  if (round.year !== 2025) p.set('year',round.year);
  if (answered && measure && measure !== 'after') p.set('measure',measure);
  return '#'+p;
}

export function chartScale({lanes},measure) {
  return measure === 'ratio' ? Math.max(1,...lanes.map(l => l.ratio)) :
    Math.max(1,...lanes.flatMap(l => [l.before,l.after]));
}

// In 1992 the listed $20 count fell from 2,883 to one. Never round a
// positive count down to zero, or a small change to the no-change label.
export function formatMultiple(value) {
  if (value > 0 && value < .01) return '<0.01×';
  if (value !== 1 && Math.abs(value-1) < .0005) return value < 1 ? '<1×' : '>1×';
  const places = Number.isInteger(value) ? 0 : Math.abs(value-1) < .005 ? 3 : 2;
  return value.toLocaleString('en-CA',{minimumFractionDigits:places, maximumFractionDigits:places})+'×';
}
