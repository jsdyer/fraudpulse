import { bills } from './bank-model.mjs';
import { comparisons, raceState, raceHash, chartScale } from './race-model.mjs';

const $ = id => document.getElementById('race-'+id);
const number = v => v.toLocaleString('en-CA');
const multiple = v => v.toLocaleString('en-CA',{minimumFractionDigits:Number.isInteger(v)?0:2,maximumFractionDigits:2})+'×';
const money = v => '$'+v;
function span(name, text) {
  const element = document.createElement('span');
  element.className = name;
  if (text != null) element.textContent = text;
  return element;
}

export function createRace(source) {
  const root = document.getElementById('race');
  const rounds = comparisons(JSON.parse($('data').textContent));
  let round, answered, measure;
  const tracks = new Map();
  for (const bill of bills) {
    const lane = document.createElement('div');
    lane.className = 'race-lane';
    lane.setAttribute('role','listitem');
    lane.dataset.denomination = bill;
    const badge = span('race-badge',money(bill));
    const track = span('race-track');
    const fill = span('race-fill');
    const value = span('race-value');
    track.append(fill);
    lane.append(badge,track,value);
    tracks.set(bill,{lane,fill,value});
    $('lanes').append(lane);
  }
  for (const item of rounds) {
    $('year').add(new Option(item.year-1+' → '+item.year,item.year));
  }
  $('proof').href = source;
  function link() {
    return location.origin+location.pathname+raceHash(round,answered,measure);
  }
  function save() {
    history.replaceState(null,'',link());
    $('copy').textContent = 'Copy link';
  }
  function draw() {
    const {year,lanes,winner} = round;
    const key = answered ? measure : 'before';
    const selected = key === 'before' ? year-1 : year;
    const max = chartScale(round,key);
    const growth = key === 'ratio';
    for (const k of ['before','after','ratio']) {
      $(k).setAttribute('aria-pressed',String(k===key));
    }
    $('axis').textContent = growth ? `${year} count ÷ ${year-1} count` :
      `${selected} · Detected in circulation`;
    const high = Math.max(...lanes.map(l => l[key]));
    for (const row of lanes) {
      const {lane,fill,value} = tracks.get(row.bill);
      value.textContent = growth ? multiple(row[key]) : number(row[key]);
      fill.style.width = (row[key]/max*100)+'%';
      lane.classList.toggle('race-leader',row[key]===high);
      lane.classList.toggle('race-winner',answered && row===winner);
    }
    $('scale').textContent = growth ? '1× means no change in the count.' :
      'Listed designs · Same scale for both years';
  }
  function render(guess) {
    const {year,winner,leaders,choices,question} = round;
    const bill = money(winner.bill);
    $('year').value = year;
    $('period').textContent = `Canada · ${year-1} → ${year}`;
    $('title').textContent = question;
    $('result').textContent = 'Pick a bill to see the race.';
    $('picks').hidden = answered;
    $('actions').hidden = !answered;
    $('controls').hidden = !answered;
    $('copy').textContent = 'Copy link';
    $('before').textContent = year-1;
    $('after').textContent = year;
    if (answered) {
      const outcome = guess == null ? '' : guess === winner.bill ? 'Correct! ' : `You picked ${money(guess)}. `;
      const lead = leaders.map(l=>money(l.bill)).join(' and ');
      const most = leaders.length === 1 && leaders[0] === winner ?
        'That also topped the count.' :
        `${lead} led by count at ${number(leaders[0].after)}${leaders.length>1?' each':''}.`;
      $('title').textContent = winner.ratio > 1 ?
        `${bill} bills · ${multiple(winner.ratio)} as many counterfeits` :
        winner.ratio === 1 ? `${bill} counterfeit detections held steady` :
        `${bill} counterfeit detections fell least by percentage`;
      $('result').replaceChildren(
        span('race-change',`${outcome}${number(winner.before)} in ${year-1} → ${number(winner.after)} in ${year}.`),
        span('race-count',most)
      );
      $('open').textContent = `${bill} counts by design →`;
      $('open').href = `?view=counterfeit&noteYear=${year}&noteBill=${winner.bill}`;
    } else {
      $('picks').replaceChildren(...choices.map(v => {
        const pick = document.createElement('button');
        pick.type = 'button';
        pick.dataset.denomination = v;
        pick.textContent = money(v);
        pick.onclick = () => {
          answered = true;
          measure = 'after';
          render(v);
          save();
          $('title').focus({preventScroll:true});
        };
        return pick;
      }));
    }
    draw();
  }
  for (const key of ['before','after','ratio']) {
    $(key).onclick = () => {measure = key; draw(); save();};
  }
  function play() {
    round = rounds.find(r => r.year === Number($('year').value));
    answered = false;
    measure = 'after';
    render();
    save();
    $('title').focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  $('year').onchange = play;
  $('replay').onclick = play;
  $('copy').onclick = async () => {
    save();
    try {
      await navigator.clipboard.writeText(link());
      $('copy').textContent = 'Link copied!';
    } catch { $('copy').textContent = 'Copy address above'; }
  };
  return function openRace() {
    const selection = raceState(location.search,location.hash,rounds);
    root.hidden = !selection;
    if (!selection) return false;
    ({round,answered,measure} = selection);
    render();
    return true;
  };
}
