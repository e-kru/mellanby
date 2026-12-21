import { readFileSync, readdirSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { runInNewContext } from 'node:vm';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Dependency-free structural check. The lightweight DOM shim executes the real renderer;
// it is not a browser, layout engine, accessibility scanner or visual test.
const here = dirname(fileURLToPath(import.meta.url));
const html = readFileSync(join(here, 'index.html'), 'utf8');
assert(!/(?:src|href)\s*=\s*["']https?:/i.test(html), 'No external asset requests');
const script = html.match(/<script>([\s\S]+)<\/script>/)?.[1];
assert.ok(script, 'Comparison renderer present');

class El {
  constructor() {
    this.events = Object.create(null);
    this.attrs = Object.create(null);
    this.dataset = Object.create(null);
    this.tabIndex = -1;
    this.textContent = '';
    this.markup = '';
    this.buttons = [];
  }
  set innerHTML(markup) {
    this.markup = markup;
    this.buttons = [...markup.matchAll(/data-k="([^"]+)"/g)].map((m) => {
      const button = new El();
      button.dataset.k = m[1];
      return button;
    });
  }
  get innerHTML() { return this.markup; }
  addEventListener(type, cb) { this.events[type] = cb; }
  setAttribute(name, value) { this.attrs[name] = value; }
  querySelectorAll(sel) { assert.equal(sel, 'button'); return this.buttons; }
  focus() { this.focused = true; }
}
const tabs = new El(), views = new El(), theme = new El(), comparison = new El();
comparison.dataset.dark = 'false';
const elements = { '#tabs': tabs, '#views': views, '#theme': theme, '#comparison': comparison };
const document = {
  querySelector: (id) => elements[id],
  getElementById: (id) => elements['#' + id],
};
runInNewContext(script, { document, location: { hash: '' } });
function counts(text) {
  assert.equal((views.innerHTML.match(/class="phone /g) ?? []).length, 3);
  assert.equal((views.innerHTML.match(/class="screen"/g) ?? []).length, 3);
  assert.equal((views.innerHTML.match(new RegExp(text, 'g')) ?? []).length, 3);
}
counts('Guten Morgen,');
const examples = {
  weight: 'Gewichtsverlauf',
  meals: 'Haferflocken, Joghurt und Apfel',
  bp: 'Letzte Messung · 08:30',
  quick: 'Was möchtest du',
  home: 'Guten Morgen,',
};
for (const [view, text] of Object.entries(examples)) {
  tabs.events.click({ target: { dataset: { k: view } } });
  counts(text);
  assert.equal(views.attrs['aria-labelledby'], 'tab-' + view);
  assert.equal(tabs.buttons.filter((b) => b.attrs['aria-selected'] === 'true').length, 1);
}
let prevented = false;
tabs.events.keydown({ key: 'ArrowRight', preventDefault() { prevented = true; } });
assert(prevented);
assert.equal(views.attrs['aria-labelledby'], 'tab-weight');
assert(tabs.buttons.find(b => b.dataset.k === 'weight').focused);
assert.ok(views.innerHTML.includes('Messwerte') || views.innerHTML.includes('Messungen'));
theme.events.click({ currentTarget: theme });
assert.equal(comparison.dataset.dark, 'true');
assert.equal(theme.attrs['aria-pressed'], 'true');
theme.events.click({ currentTarget: theme });
assert.equal(comparison.dataset.dark, 'false');
const logos = readdirSync(join(here, 'assets')).filter(f => f.endsWith('.svg'));
assert(logos.length >= 9);
for (const logo of logos) {
  const svg = readFileSync(join(here, 'assets', logo), 'utf8');
  assert.match(svg, /<svg [^>]+viewBox=/i);
  assert.match(svg, /<title>mellanby/i);
  assert(!/<script|<foreignObject|<image\b/i.test(svg));
}
console.log('OK: 5 synchronized mockup screens × 3 directions, tab interaction, keyboard navigation, theme and 9 assets.');

const lumen = h => [...h.slice(1).matchAll(/../g)].map(m => {
  const x = parseInt(m[0], 16) / 255;
  return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4;
}).reduce((sum, x, i) => sum + x * [.2126,.7152,.0722][i], 0);
const coreTextPairs = [
  ['#252728','#FAF9F6'],['#4059AD','#FFFFFF'],['#4059AD','#FAF9F6'],
  ['#4059AD','#F5E7A8'],['#252728','#F5E7A8'],['#626766','#FAF9F6'],
  ['#345748','#E8E8D8'],['#252728','#A9BCA5'],['#FFFFFF','#345748'],
  ['#F4F1EB','#21252A'],['#A7B9FF','#21252A'],['#1D294F','#A7B9FF'],
  ['#C0C3C7','#2C3037'],
];
for (const [a,b] of coreTextPairs) {
  const hi = Math.max(lumen(a),lumen(b)), lo = Math.min(lumen(a),lumen(b));
  assert((hi+.05)/(lo+.05) >= 4.5, 'Text pair below 4.5:1: '+a+' '+b);
}
console.log('OK: 13 documented core text color pairs ≥ 4.5:1.');
