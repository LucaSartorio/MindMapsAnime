/** Notazione dei capitoli/episodi (`src/lib/mediaRefs.ts`): resa per lingua. Importato da `i18n-audit.ts`, quindi gira a ogni build. */
import assert from 'node:assert/strict';
import { formatMediaRef, formatMediaRefs, isKnownMediaRef } from '../src/lib/mediaRefs';
import type { AnimeWorld } from '../src/types';

const world = {
  config: { sourceLabels: [{ id: 'Show: Next', label: { it: 'Show: Next', en: 'Show: Next', ja: '続編' } }] },
} as unknown as AnimeWorld;

const cases: [ref: string, it: string, de: string, ja: string][] = [
  ['1', '1', '1', '第1話'],
  ['ep. 1-19', 'ep. 1-19', 'Ep. 1-19', '第1〜19話'],
  ['Show: Next ep. 3', 'Show: Next ep. 3', 'Show: Next Ep. 3', '続編 第3話'],
  ['Show: Next Part 1-2', 'Show: Next Parte 1-2', 'Show: Next Teil 1-2', '続編 パート1〜2'],
  ['Film (2018)', 'Film (2018)', 'Film (2018)', '劇場版（2018年）'],
  ['Film 10', 'Film 10', 'Film 10', '劇場版 第10作'],
  ['covers 304-339', 'copertine 304-339', 'Cover 304-339', '扉絵連載 第304〜339話'],
  ['139 (extra pages)', '139 (pagine aggiunte)', '139 (Zusatzseiten)', '第139話（加筆ページ）'],
  ['-108 → -97', '-108 → -97', '-108 → -97', '第-108〜-97話'],
  ['1126-', '1126-', '1126-', '第1126話〜'],
  ['~ep. 53+', '~ep. 53+', '~Ep. 53+', '第53話頃〜'],
  ['112-~114', '112-~114', '112-~114', '第112〜114話頃'],
  ['~ep. 132-167, 190-205', '~ep. 132-167, 190-205', '~Ep. 132-167, 190-205', '第132〜167話、第190〜205話頃'],
  ['OAD 4-5', 'OAD 4-5', 'OAD 4-5', 'OAD 第4〜5話'],
  ['0.1-0.4', '0.1-0.4', '0.1-0.4', '第0.1〜0.4話'],
];
for (const [ref, it, de, ja] of cases) {
  assert.ok(isKnownMediaRef(ref, world), ref);
  assert.deepEqual([formatMediaRef(ref, world, 'it'), formatMediaRef(ref, world, 'de'), formatMediaRef(ref, world, 'ja')], [it, de, ja], ref);
}
// Fuori notazione: mostrato com'è e segnalato dall'audit.
assert.equal(formatMediaRef('~137 (A), ~150 (B)', world, 'ja'), '~137 (A), ~150 (B)');
assert.equal(isKnownMediaRef('Unknown Show ep. 1', world), false);
assert.equal(isKnownMediaRef('12 (nota libera)', world), false);
assert.equal(formatMediaRefs(['1', 'ep. 2'], world, 'ja'), '第1話、第2話');
assert.equal(formatMediaRefs([], world, 'ja'), undefined);
console.log(`[media-refs] OK — ${cases.length} notazioni`);
