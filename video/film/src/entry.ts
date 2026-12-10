// Gói sân khấu hạt 3D của trang Hành trình cho phim; điều khiển từng khung hình (không dùng requestAnimationFrame).
import { Stage } from "../../../platform/components/journey/stage";
(window as any).makeStage = async (canvas: HTMLCanvasElement, glb: string) => {
  const s: any = new Stage(canvas, { reduced: false, mobile: false, qrText: "https://duatex.vn/lot/TC-A-08-03-01" });
  await s.load(glb);
  s.setVisible(false); // dừng vòng rAF
  s.visible = true;
  let t = 0;
  s.clock = { update() {}, reset() {}, getDelta: () => 1 / 30, getElapsed: () => t };
  return { step(P: number, time: number) { t = time; s.setProgress(P); s.tick(); }, group: s.group, camera: s.camera };
};
