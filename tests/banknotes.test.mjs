import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {notesFor,seriesFor} from '../web/bank-model.mjs'
import {stateFromSearch,searchFromState} from '../web/model.mjs'
const {table,labels}=JSON.parse(readFileSync('web/banknotes.json'))
test('B4 headline versus displayed series and police seizures',()=>{
  const n=notesFor(table['2025'])
  assert.equal(n.detected,42186)
  assert.equal(n.seized,154609)
  assert.equal(n.gap,53)
  assert.equal(seriesFor(table['2025'],labels,20)[0].count,12505)
  assert.equal(notesFor(table['1988']).counts[0],24)
  const q='view=counterfeit&noteYear=2024&noteBill=20'
  assert.equal(searchFromState(stateFromSearch(q)),q)
})
