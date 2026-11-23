// D-C139：外部連結（class 有 ext）一律在新分頁開啟，並加 noopener noreferrer；報讀器的提示字寫明「在新分頁開啟」。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ui } from '../src/i18n/ui.ts';

const walk = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));

test('D-C139：每個外部連結都有 target="_blank" 與 rel="noopener noreferrer"', () => {
  const anchors = walk('src').filter((f) => f.endsWith('.astro')).flatMap((f) => (readFileSync(f, 'utf8').match(/<a\s[^>]*\bext\b[^>]*>/g) ?? []).map((a) => [f, a] as const));
  assert.ok(anchors.length >= 12, `找到 ${anchors.length} 個外部連結`);
  for (const [f, a] of anchors) {
    assert.match(a, /target=(?:"_blank"|\{[^}]*'_blank'[^}]*\})/, `${f}：${a.slice(0, 80)}`);
    assert.match(a, /rel=(?:"noopener noreferrer"|\{[^}]*'noopener noreferrer'[^}]*\})/, `${f}：${a.slice(0, 80)}`);
  }
});

test('D-C139：報讀器提示字說明會開新分頁', () => {
  assert.match(ui.zh.external, /新分頁/);
  assert.match(ui.en.external, /new tab/);
});
