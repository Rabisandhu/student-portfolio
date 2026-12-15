/**
 * Reads a JMeter .jtl results file and decides whether the load test passed.
 *
 * JMeter's non-GUI run always exits 0, even when requests fail, so the
 * pipeline needs this step to turn the results into a pass/fail signal.
 *
 * Thresholds (deliberately generous - this runs against a free Vercel tier):
 *   - error rate must be 0%
 *   - 95th percentile response time under 3000 ms
 *
 * Usage: node scripts/check-load-results.mjs <path-to-results.jtl>
 */

import { readFileSync, appendFileSync } from 'node:fs';

const MAX_ERROR_RATE = 0;      // percent
const MAX_P95_MS = 3000;

const file = process.argv[2];
if (!file) {
  console.error('Usage: node scripts/check-load-results.mjs <results.jtl>');
  process.exit(1);
}

const lines = readFileSync(file, 'utf8').trim().split('\n');
if (lines.length < 2) {
  console.error('No samples found in the results file.');
  process.exit(1);
}

const header = lines[0].split(',');
const iElapsed = header.indexOf('elapsed');
const iSuccess = header.indexOf('success');
const iLabel = header.indexOf('label');
const iCode = header.indexOf('responseCode');

const samples = lines.slice(1).map((line) => {
  const c = line.split(',');
  return {
    elapsed: Number(c[iElapsed]),
    success: c[iSuccess] === 'true',
    label: c[iLabel],
    code: c[iCode],
  };
});

const total = samples.length;
const failures = samples.filter((s) => !s.success);
const errorRate = (failures.length / total) * 100;

const times = samples.map((s) => s.elapsed).sort((a, b) => a - b);
const pct = (p) => times[Math.min(times.length - 1, Math.ceil((p / 100) * times.length) - 1)];
const avg = Math.round(times.reduce((a, b) => a + b, 0) / total);

// Per-page breakdown
const byLabel = new Map();
for (const s of samples) {
  if (!byLabel.has(s.label)) byLabel.set(s.label, []);
  byLabel.get(s.label).push(s.elapsed);
}

console.log('='.repeat(62));
console.log('JMeter Load Test Results');
console.log('='.repeat(62));
console.log(`Total requests : ${total}`);
console.log(`Failed         : ${failures.length}`);
console.log(`Error rate     : ${errorRate.toFixed(2)}%`);
console.log(`Average        : ${avg} ms`);
console.log(`Median (p50)   : ${pct(50)} ms`);
console.log(`p95            : ${pct(95)} ms`);
console.log(`Max            : ${times[times.length - 1]} ms`);
console.log('-'.repeat(62));
for (const [label, values] of byLabel) {
  const a = Math.round(values.reduce((x, y) => x + y, 0) / values.length);
  console.log(`${label.padEnd(28)} ${String(values.length).padStart(4)} reqs   avg ${a} ms`);
}
console.log('='.repeat(62));

if (failures.length) {
  console.log('\nFailed samples (first 10):');
  for (const f of failures.slice(0, 10)) {
    console.log(`  ${f.label} -> HTTP ${f.code}`);
  }
}

// Write a summary into the GitHub Actions run page
if (process.env.GITHUB_STEP_SUMMARY) {
  const rows = [...byLabel]
    .map(([label, values]) => {
      const a = Math.round(values.reduce((x, y) => x + y, 0) / values.length);
      return `| ${label} | ${values.length} | ${a} ms |`;
    })
    .join('\n');

  appendFileSync(
    process.env.GITHUB_STEP_SUMMARY,
    [
      '### Load test results (JMeter)',
      '',
      `**${total} requests** · error rate **${errorRate.toFixed(2)}%** · avg **${avg} ms** · p95 **${pct(95)} ms**`,
      '',
      '| Page | Requests | Avg response |',
      '|---|---|---|',
      rows,
      '',
    ].join('\n')
  );
}

let failed = false;
if (errorRate > MAX_ERROR_RATE) {
  console.error(`\nFAIL: error rate ${errorRate.toFixed(2)}% exceeds ${MAX_ERROR_RATE}%`);
  failed = true;
}
if (pct(95) > MAX_P95_MS) {
  console.error(`\nFAIL: p95 ${pct(95)} ms exceeds ${MAX_P95_MS} ms`);
  failed = true;
}

if (failed) process.exit(1);
console.log('\nPASS: all thresholds met.');
