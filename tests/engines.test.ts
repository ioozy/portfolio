// D-T19：測試與 build 後檢查直接執行 .ts（node --test tests/*.test.ts、node scripts/check-head.ts），
// Node 22 要 22.18 起才預設支援型別剝除，不需要旗標；所以 engines 的下限不能低於 22.18，@types/node 的主版號要和下限一致。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const minOf = (range: string): [number, number] => {
  const m = range.match(/^>=\s*(\d+)\.(\d+)/);
  assert.ok(m, `engines.node 要寫成 ">=主.次"：${range}`);
  return [Number(m[1]), Number(m[2])];
};
const atLeast = ([a, b]: [number, number], [c, d]: [number, number]) => a > c || (a === c && b >= d);

test('engines.node 的下限 ≥ 22.18（不需要旗標就能執行 .ts）', () => {
  assert.ok(atLeast(minOf(pkg.engines.node), [22, 18]), `engines.node 是 ${pkg.engines.node}`);
});

test('這個檢查擋得住：舊的 >=22.12 不通過', () => {
  assert.ok(!atLeast(minOf('>=22.12'), [22, 18]));
  assert.ok(atLeast(minOf('>=22.18'), [22, 18]));
  assert.ok(atLeast(minOf('>=24.0'), [22, 18]));
});

test('目前執行測試的 Node 符合 engines 下限，@types/node 的主版號 ＝ 下限的主版號', () => {
  const [maj, min] = minOf(pkg.engines.node);
  const run = process.versions.node.split('.').map(Number) as [number, number];
  assert.ok(atLeast(run, [maj, min]), `目前是 ${process.versions.node}`);
  assert.equal(Number(pkg.devDependencies['@types/node'].split('.')[0]), maj);
});
