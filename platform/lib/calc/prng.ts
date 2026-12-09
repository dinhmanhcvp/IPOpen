/** Bộ sinh số giả ngẫu nhiên có seed (mulberry32): chạy lại seed luôn ra cùng dữ liệu. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Nhiễu đều trong [−amp, +amp] (tỷ lệ). */
export const jitter = (rnd: () => number, amp: number) => (rnd() * 2 - 1) * amp;
