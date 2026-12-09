import { ENV_DEFAULTS } from "./constants";

export type LotEnvInput = {
  outKg: number; // khối lượng cúi của lô
  factoryKwh: number; // điện đo tại nhà máy cho lô
  stationKwh: number; // điện tại trạm cho phần xơ thô của lô
  transportKm: number; // km chở xơ thô trạm → nhà máy
  transportKg: number; // khối lượng xơ thô được chở
  processWaterM3?: number; // nước dùng trong chế biến (công nghệ khô: 0)
};
export type EnvParams = { gridEfKgPerKwh: number; truckKgCo2PerTkm: number };

export type LotEnv = {
  kgCo2: number;
  kgCo2PerT: number;
  breakdown: { factory: number; station: number; transport: number };
  waterM3: number;
  waterM3PerT: number;
  vsVietfiberAvg: number; // tỷ số so với 246 kg/t
  avoidedVsCottonKg: number; // trồng bông 3.000 kg/t (VietFiber) – tham khảo
  avoidedBurningKg: number; // đốt lá 1.500 kg/t (VietFiber) – tham khảo
  cottonWaterM3: number; // 8.920 m³/t – tham khảo
  method: string;
};

/** CO₂ và nước theo lô: từ kWh thực đo × hệ số lưới + vận chuyển. Phương pháp v0, tham số là giả định. */
export function lotFootprint(i: LotEnvInput, p: EnvParams = ENV_DEFAULTS): LotEnv {
  if (!(i.outKg > 0)) throw new Error("outKg phải dương");
  if ([i.factoryKwh, i.stationKwh, i.transportKm, i.transportKg].some((x) => x < 0)) throw new Error("Số đo không được âm");
  const t = i.outKg / 1000;
  const factory = i.factoryKwh * p.gridEfKgPerKwh;
  const station = i.stationKwh * p.gridEfKgPerKwh;
  const transport = (i.transportKg / 1000) * i.transportKm * p.truckKgCo2PerTkm;
  const kgCo2 = factory + station + transport;
  const waterM3 = i.processWaterM3 ?? 0;
  return {
    kgCo2, kgCo2PerT: kgCo2 / t, breakdown: { factory, station, transport },
    waterM3, waterM3PerT: waterM3 / t,
    vsVietfiberAvg: kgCo2 / t / ENV_DEFAULTS.vietfiberKgCo2PerT,
    avoidedVsCottonKg: ENV_DEFAULTS.cottonKgCo2PerT * t,
    avoidedBurningKg: ENV_DEFAULTS.burningKgCo2PerT * t,
    cottonWaterM3: ENV_DEFAULTS.cottonWaterM3PerT * t,
    method: `kWh lô × ${String(p.gridEfKgPerKwh).replace(".", ",")} kg CO₂/kWh (hệ số lưới – giả định) + t·km × ${String(p.truckKgCo2PerTkm).replace(".", ",")} kg CO₂/t·km (giả định)`,
  };
}
