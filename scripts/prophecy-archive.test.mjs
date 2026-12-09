import test from 'node:test'
import assert from 'node:assert/strict'
import { archiveFilters, filterArchive, sampleRecords } from '../src/lib/prophecy-archive.mjs'

test('archive combines topic, type, year and inclusive date filters', () => {
  const results = filterArchive(sampleRecords, archiveFilters({topic:'church',type:'intercession',year:'2026',from:'2026-12-01',to:'2026-12-01'}))
  assert.deepEqual(results.map(r=>r.id),['01'])
  assert.equal(filterArchive(sampleRecords,archiveFilters({from:'2026-12-02',to:'2026-01-01'})).length,0)
})
test('search recognizes bilingual accents, words and years', () => {
  for(const q of ['oracion 2026','intercesión']) {
    assert.ok(filterArchive(sampleRecords,archiveFilters({q})).some(r=>r.id==='01'),q)
  }
  assert.equal(filterArchive(sampleRecords,archiveFilters({q:'nonexistentzz'})).length,0)
})
test('sort is chronological and input parameters are bounded', () => {
  assert.equal(filterArchive(sampleRecords,archiveFilters())[0].id,'01')
  assert.equal(filterArchive(sampleRecords,archiveFilters({sort:'oldest'}))[0].id,'07')
  const f=archiveFilters({q:['bad','input'],topic:'__proto__',type:'invalid',group:'wrong',year:'2026evil'})
  assert.equal(f.q,''); assert.equal(f.topic,'__proto__'); assert.equal(f.type,''); assert.equal(f.group,'topic'); assert.equal(f.year,'')
})
