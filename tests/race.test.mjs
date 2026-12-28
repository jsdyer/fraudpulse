import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {raceHash,raceState,comparisons,chartScale,formatMultiple} from '../web/race-model.mjs';

const {table} = JSON.parse(readFileSync('web/banknotes.json'));
const rounds = comparisons(table);

test('the fastest increase and highest detected count are different',() => {
  const r = rounds[0];
  assert.deepEqual(r.choices,[5,20,100]);
  assert.equal(r.year,2025);
  assert.equal(r.winner.bill,20);
  assert.equal(r.winner.before,2807);
  assert.equal(r.winner.after,12848);
  assert.equal(r.winner.ratio.toFixed(2),'4.58');
  assert.deepEqual(r.lanes.filter(l=>l.ratio>4),[r.winner]);
  assert.equal(r.leaders[0].bill,100);
  assert.equal(r.leaders[0].after,18933);
  assert.equal(chartScale(r,'before'),chartScale(r,'after'));
  assert.equal(chartScale(r,'ratio'),r.winner.ratio);
});

test('every playable comparison has a unique best answer and shared chart scale',() => {
  assert.equal(rounds.length,37);
  assert.equal(rounds.at(-1).year,1989);
  for (const r of rounds) {
    assert.equal(new Set(r.choices).size,3);
    assert.ok(r.choices.includes(r.winner.bill));
    assert.equal(r.lanes.length,5);
    for(const l of r.lanes){
      assert.ok(l.after<=chartScale(r,'after'));
      assert.ok(l.before<=chartScale(r,'before'));
      assert.equal(l.ratio,l.after/l.before);
      if(l!==r.winner) assert.ok(l.ratio<r.winner.ratio);
    }
    assert.equal(r.question.includes('fell least'),r.winner.ratio<1);
  }
});

test('keep missing data, zero bases and ties out of the game',()=>{
  const base=table['2024'];
  const k='CFNIC_20_TOT_AN_W';
  for(const row of [{...base,[k]:0},{...base,[k]:null},{}]) {
    assert.deepEqual(comparisons({2024:row,2025:table['2025']}),[]);
  }
  assert.deepEqual(comparisons({2024:base,2025:base}),[]);
  assert.deepEqual(comparisons({2021:base,2025:table['2025']}),[]);
});

test('share links preserve the round and measure and avoid legacy explorer links',()=>{
  assert.equal(raceState('','',rounds).answered,false);
  for (const round of rounds) {
    for(const measure of ['before','after','ratio']) {
      const url=raceHash(round,true,measure);
      assert.deepEqual(raceState('',url,rounds),{round,answered:true,measure});
    }
  }
  assert.equal(raceHash(rounds[0],true,'after'),'#notes=race&view=answer');
  assert.equal(raceHash(rounds[0],false,'before'),'#notes=race&view=play');
  assert.equal(raceState('?view=counterfeit','#notes=race&view=play',rounds),null);
  assert.equal(raceState('','#main',rounds),null);
  assert.equal(raceState('','#notes=race&year=NaN&view=answer&measure=absent',rounds).measure,'after');
});

test('growth labels distinguish one detection from none and small changes from no change',()=>{
  assert.equal(formatMultiple(1/2883),'<0.01×');
  assert.equal(formatMultiple(0),'0×');
  assert.equal(formatMultiple(3347/3345),'1.001×');
  assert.equal(formatMultiple(5776/5790),'0.998×');
  assert.equal(formatMultiple(1),'1×');
  assert.equal(formatMultiple(12848/2807),'4.58×');
});
