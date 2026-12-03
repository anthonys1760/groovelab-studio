/** Same integer hash the Concept C mock uses so lane shapes stay stable. */
export function mockRng(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function waveformPeaks(seed: number, bars: number, amp: number, flat = false): number[] {
  const count = flat ? 96 : Math.max(8, Math.round(bars * 13));
  const rand = mockRng(seed);
  const peaks: number[] = [];
  for (let i = 0; i < count; i += 1) {
    const pulse = 0.55 + 0.45 * Math.abs(Math.sin(i * 0.75));
    const value = Math.max(0.06, Math.min(1, amp * pulse * (0.55 + rand() * 0.45)));
    peaks.push(value);
  }
  return peaks;
}
