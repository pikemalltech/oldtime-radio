#!/usr/bin/env node
// Builds docs/holiday/listings.json: the evening listings (6 pm to midnight) for every holiday night,
// worked out by the radio's own scheduler. Holiday specials start at the listener's local midnight,
// so these times are the same on every clock. Needs Playwright and a local server on docs/:
//   npm run serve   (in another terminal)
//   node scripts/build-holiday-guide.cjs [http://localhost:8080/]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const URL = process.argv[2] || 'http://localhost:8080/';
const FIRST = [2026, 11, 14], DAYS = 19;                 // Dec 14 to Jan 1

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ timezoneId: 'America/Chicago' });
  const pg = await ctx.newPage();
  await pg.route(/archive\.org/, (r) => r.abort());
  await pg.goto(URL + '?tour=0', { waitUntil: 'domcontentloaded' });
  await pg.waitForFunction(() => window.__otr && window.__otr.state.channels.length);
  const data = await pg.evaluate(([y, m, d, days]) => {
    const o = window.__otr, out = [];
    const hm = (t) => { const x = new Date(t); return `${x.getHours()}:${String(x.getMinutes()).padStart(2, '0')}`; };
    for (let k = 0; k < days; k++) {
      const day = new Date(y, m, d + k), from = new Date(y, m, d + k, 18).getTime(), to = new Date(y, m, d + k + 1).getTime();
      const stations = [];
      o.state.channels.forEach((ch, i) => {
        const rows = [];
        for (let t = from; t < to;) {
          const n = o.scheduleAt(i, t);
          if (n.special && !(rows.length && rows[rows.length - 1].start === n.start)) rows.push({ start: n.start, cont: n.start < from, at: hm(Math.max(n.start, from)), sp: n.special.title, s: n.ep.s, t: n.ep.t, y: n.ep.y || null, mins: Math.round(n.ep.d / 60) });
          t = Math.max(n.end, t + 1000) + 500;
        }
        if (rows.length) stations.push({ id: ch.id, name: ch.name, kc: ch.kc, rows });
      });
      out.push({ date: `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`, stations });
    }
    const bear = o.state.specials.find((s) => s.id === 'cinnamon-bear');
    return { nights: out, bear: bear.nights.map(([a, c]) => bear.episodes.slice(a, a + c).map((e) => e.t)) };
  }, [...FIRST, DAYS]);
  await b.close();
  const file = path.join(__dirname, '..', 'docs', 'holiday', 'listings.json');
  fs.writeFileSync(file, JSON.stringify({ built: new Date().toISOString(), ...data }));
  console.log('wrote', file, data.nights.map((n) => `${n.date}:${n.stations.length}`).join(' '));
})();
