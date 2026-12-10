// V5.4 performance monitor: samples system CPU % (all cores, from os.cpus() deltas) and RAM every second while a
// render runs; calls onLowMemory once when free RAM stays below minFreeGB for 3 samples (memory guard).
// Measures the whole machine (Chrome + Node + everything else), not Chrome alone - stated in the report.
import os from 'node:os';

const cpuTimes = () => os.cpus().reduce((a, c) => {const t = c.times; a.idle += t.idle; a.total += t.user + t.nice + t.sys + t.idle + t.irq; return a;}, {idle: 0, total: 0});
export function startMonitor({intervalMs = 1000, minFreeGB = 1.0, onLowMemory} = {}) {
  let prev = cpuTimes(), low = 0, tripped = false;
  const base = {usedGB: (os.totalmem() - os.freemem()) / 2 ** 30, freeGB: os.freemem() / 2 ** 30};
  const samples = [];
  const timer = setInterval(() => {
    const now = cpuTimes(), idle = now.idle - prev.idle, tot = now.total - prev.total; prev = now;
    const s = {cpu: tot ? 100 * (1 - idle / tot) : 0, usedGB: (os.totalmem() - os.freemem()) / 2 ** 30, freeGB: os.freemem() / 2 ** 30, rssGB: process.memoryUsage().rss / 2 ** 30};
    samples.push(s);
    if (s.freeGB < minFreeGB) {if (++low >= 3 && !tripped) {tripped = true; onLowMemory?.(s.freeGB);}} else low = 0;
  }, intervalMs);
  return {
    stop() {
      clearInterval(timer);
      const r = (k, f) => +f(...samples.map(s => s[k])).toFixed(2), avg = k => samples.length ? +(samples.reduce((a, s) => a + s[k], 0) / samples.length).toFixed(1) : 0;
      return {samples: samples.length, cpuAvgPct: avg('cpu'), cpuPeakPct: samples.length ? r('cpu', Math.max) : 0, ramBaselineGB: +base.usedGB.toFixed(2),
        ramPeakGB: samples.length ? r('usedGB', Math.max) : 0, ramAddedPeakGB: samples.length ? +(Math.max(...samples.map(s => s.usedGB)) - base.usedGB).toFixed(2) : 0,
        freeMinGB: samples.length ? r('freeGB', Math.min) : +base.freeGB.toFixed(2), nodeRssPeakGB: samples.length ? r('rssGB', Math.max) : 0, totalGB: +(os.totalmem() / 2 ** 30).toFixed(1),
        cores: os.cpus().length, cpu: os.cpus()[0].model.trim(), memoryGuardTripped: tripped};
    },
  };
}
