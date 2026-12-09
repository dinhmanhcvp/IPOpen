export const vnd = (x: number, d = 0) => x.toLocaleString("vi-VN", { maximumFractionDigits: d, minimumFractionDigits: d });
export const pct = (x: number, d = 1) => (x * 100).toLocaleString("vi-VN", { maximumFractionDigits: d, minimumFractionDigits: d }) + "%";
export const ty = (trieu: number, d = 1) => (trieu / 1000).toLocaleString("vi-VN", { maximumFractionDigits: d, minimumFractionDigits: d });
