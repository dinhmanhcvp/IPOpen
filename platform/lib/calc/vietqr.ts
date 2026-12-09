/**
 * Chuỗi VietQR (chuẩn EMVCo/NAPAS) để MÔ PHỎNG trả tiền lá. Không gọi ngân hàng thật.
 */
const tlv = (id: string, value: string) => id + String(value.length).padStart(2, "0") + value;

/** CRC-16/CCITT-FALSE (poly 0x1021, init 0xFFFF) – checksum của EMVCo QR. */
export function crc16(s: string): string {
  let crc = 0xffff;
  for (const b of new TextEncoder().encode(s)) {
    crc ^= b << 8;
    for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export function buildVietQR({ bankBin, account, amount, message }: { bankBin: string; account: string; amount: number; message: string }): string {
  if (!/^\d{6}$/.test(bankBin)) throw new Error("Mã BIN ngân hàng gồm 6 chữ số");
  if (!/^[0-9A-Za-z]{4,19}$/.test(account)) throw new Error("Số tài khoản không hợp lệ");
  if (!Number.isInteger(amount) || amount <= 0) throw new Error("Số tiền phải là số nguyên dương");
  const ascii = message.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").replace(/[^ -~]/g, "").slice(0, 25);
  const merchant = tlv("00", "A000000727") + tlv("01", tlv("00", bankBin) + tlv("01", account)) + tlv("02", "QRIBFTTA");
  const body = tlv("00", "01") + tlv("01", "12") + tlv("38", merchant) + tlv("53", "704") + tlv("54", String(amount)) + tlv("58", "VN") + tlv("62", tlv("08", ascii)) + "6304";
  return body + crc16(body);
}

/** Đọc lại TLV phẳng – dùng để kiểm thử. */
export function parseTLV(s: string): Record<string, string> {
  const out: Record<string, string> = {};
  let i = 0;
  while (i < s.length) {
    const id = s.slice(i, i + 2), len = Number(s.slice(i + 2, i + 4));
    out[id] = s.slice(i + 4, i + 4 + len);
    i += 4 + len;
  }
  return out;
}
