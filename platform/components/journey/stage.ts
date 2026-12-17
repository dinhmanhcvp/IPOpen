/**
 * Sân khấu 3D của trang Hành trình: một đám hạt (≈26.000 điểm) biến hình theo cuộn trang
 * cây dứa → ruộng → lá → máy tách xơ → bó xơ thô → xơ bông hóa → thùng cúi → mã QR hồ sơ lô → búp sợi.
 * Hình dạng lấy mẫu trên bề mặt các mô hình dựng bằng Blender (public/models/journey.glb, script art/build_journey_assets.py);
 * bó xơ, xơ bông và mã QR sinh bằng mã. Chỉ dùng three.js thuần, không phụ thuộc React.
 */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";
import QRCode from "qrcode";

export const TARGETS = ["plant", "field", "leaf", "decort", "strands", "cloud", "can", "qr", "cone"] as const;
export type TargetName = (typeof TARGETS)[number];

type Meta = { scale: number; tiltX: number; rotY: number; spin: number; x: number; y: number };
const META: Record<TargetName, Meta> = {
  plant: { scale: 1.0, tiltX: 0.16, rotY: 0, spin: 0.16, x: 1.55, y: 0.18 },
  field: { scale: 1.0, tiltX: 0.62, rotY: 0.2, spin: 0.025, x: 1.35, y: 0.2 },
  leaf: { scale: 1.0, tiltX: 0.85, rotY: -0.75, spin: 0, x: 1.4, y: 0.15 },
  decort: { scale: 1.0, tiltX: 0.38, rotY: -0.5, spin: 0, x: 1.35, y: 0.2 },
  strands: { scale: 1.0, tiltX: 0.25, rotY: 0.35, spin: 0, x: 1.45, y: 0.15 },
  cloud: { scale: 1.0, tiltX: 0.1, rotY: 0, spin: 0.09, x: 1.55, y: 0.15 },
  can: { scale: 1.0, tiltX: 0.72, rotY: 0, spin: 0.12, x: 1.55, y: 0.2 },
  qr: { scale: 1.0, tiltX: 0, rotY: 0, spin: 0, x: 1.62, y: 0.32 },
  cone: { scale: 1.0, tiltX: 0.24, rotY: 0, spin: 0.3, x: 1.55, y: 0.18 },
};

type Fit = { c: THREE.Vector3; k: number };
type Cloud = { pos: Float32Array; col: Float32Array; fit?: Fit };

const col = (hex: string) => new THREE.Color(hex);
const PAL = {
  leaf: ["#3C6E4E", "#4F8461", "#6A9A72", "#2F5A40"].map(col),
  leafYoung: ["#8DB27A", "#A3C08A"].map(col),
  fruit: ["#D9A048", "#B9853A", "#E8BE6E"].map(col),
  steel: ["#93A39B", "#B7C2BB", "#6F7F78"].map(col),
  belt: ["#3B4743"].map(col),
  fibre: ["#EFE5CC", "#E2D3AF", "#F7F0DE", "#D9C79E"].map(col),
  rawFibre: ["#CDBB8A", "#B9A877", "#9C9A6A", "#E0D2A8"].map(col),
  can: ["#D49A2A", "#B97A12", "#E9B949"].map(col),
  paper: ["#B0885A", "#9C7448"].map(col),
};

function mulberry(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const VERT = /* glsl */ `
  attribute vec3 aFrom; attribute vec3 aTo; attribute vec3 aColFrom; attribute vec3 aColTo; attribute float aRand;
  uniform float uT; uniform float uTime; uniform float uSize; uniform float uPR; uniform float uTurb; uniform float uIdle;
  varying vec3 vCol; varying float vA;
  vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;} vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
  vec4 permute(vec4 x){return mod289(((x*34.)+1.)*x);} vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-.85373472095314*r;}
  float snoise(vec3 v){const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
    vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
    i=mod289(i);vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
    float n_=.142857142857;vec3 ns=n_*D.wyz-D.xzx;vec4 j=p-49.*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.*x_);
    vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.-abs(x)-abs(y);vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
    vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;vec4 sh=-step(h,vec4(0.));vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
    vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
    vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
    vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;
    return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));}
  void main(){
    float d = aRand * .38;
    float t = smoothstep(d, d + .62, uT);
    vec3 p = mix(aFrom, aTo, t);
    float mid = sin(t * 3.14159265);
    vec3 q = p * 1.3 + vec3(0., uTime * .12, 0.);
    vec3 n = vec3(snoise(q), snoise(q + 19.1), snoise(q + 37.7));
    p += n * (mid * uTurb + uIdle * .009);
    vec4 mv = modelViewMatrix * vec4(p, 1.);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * uPR * (.55 + aRand * .9) / -mv.z;
    vCol = mix(aColFrom, aColTo, t);
    vA = .5 + .5 * aRand;
  }`;

const FRAG = /* glsl */ `
  varying vec3 vCol; varying float vA; uniform float uAlpha;
  void main(){
    vec2 c = gl_PointCoord - .5; float r = dot(c, c);
    if (r > .25) discard;
    float a = smoothstep(.25, .0, r);
    gl_FragColor = vec4(vCol, a * vA * uAlpha);
  }`;

export type StageOptions = { reduced: boolean; mobile: boolean; qrText: string };

export class Stage {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  private group = new THREE.Group();
  private points!: THREE.Points;
  private dust!: THREE.Points;
  private geo = new THREE.BufferGeometry();
  private mat!: THREE.ShaderMaterial;
  private targets = new Map<TargetName, Cloud>();
  /** Mô hình khối thật (từ glb) hiện khi dừng ở cảnh; hạt chỉ dùng cho đoạn chuyển cảnh. */
  private solids = new Map<TargetName, { g: THREE.Group; mats: THREE.Material[] }>();
  private solidShown: TargetName | null = null;
  private n: number;
  private seg = -1;
  private progress = 0;
  private spinAngle = 0;
  private pointer = new THREE.Vector2();
  private pointerSmooth = new THREE.Vector2();
  private clock = new THREE.Timer();
  private raf = 0;
  private visible = true;
  private intro = 0; // 0 → 1 khi hạt tụ lại thành cây lần đầu
  frames = 0;
  ready = false;

  constructor(private canvas: HTMLCanvasElement, private opts: StageOptions) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.setClearColor(0x000000, 0);
    this.n = opts.mobile ? 12_000 : 26_000;
    this.camera.position.set(0, 0.35, 7.2);
    this.scene.add(this.group);
    this.scene.add(new THREE.HemisphereLight(0xf3ead2, 0x1a2a20, 1.6));
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(3, 4, 6);
    this.scene.add(key);
    this.resize();
  }

  async load(url: string, onProgress?: (p: number) => void) {
    const gltf = await new GLTFLoader().loadAsync(url, (e) => e.total && onProgress?.(e.loaded / e.total));
    gltf.scene.updateMatrixWorld(true);
    const mesh = (name: string) => {
      const o = gltf.scene.getObjectByName(name);
      if (!o) throw new Error(`thiếu mô hình ${name}`);
      let found: THREE.Mesh | null = null;
      o.traverse((c) => { if (!found && (c as THREE.Mesh).isMesh) found = c as THREE.Mesh; });
      return found! as THREE.Mesh;
    };
    const N = this.n;
    const plant = this.sample([
      { m: mesh("plant_leaves"), w: 0.8, pal: PAL.leaf }, { m: mesh("plant_fruit"), w: 0.12, pal: PAL.fruit },
      { m: mesh("plant_crown"), w: 0.06, pal: PAL.leafYoung }, { m: mesh("plant_stalk"), w: 0.02, pal: PAL.leafYoung },
    ], N, 3.0);
    dim(plant.col, 0.8);
    this.targets.set("plant", plant);
    this.targets.set("field", this.field(plant));
    this.targets.set("leaf", this.sample([{ m: mesh("leaf"), w: 1, pal: PAL.leaf }], N, 3.0, (p, c) => {
      const k = THREE.MathUtils.clamp((p.x + 1.5) / 3.0, 0, 1); // gốc lá nhạt, ngọn thẫm
      c.lerp(PAL.leafYoung[0], (1 - k) * 0.55).multiplyScalar(0.62);
    }));
    this.targets.set("decort", this.sample([
      { m: mesh("decort_steel"), w: 0.42, pal: PAL.steel }, { m: mesh("decort_belt"), w: 0.08, pal: PAL.belt },
      { m: mesh("decort_leaves"), w: 0.2, pal: PAL.leaf }, { m: mesh("decort_fibre"), w: 0.3, pal: PAL.rawFibre },
    ], N, 3.0));
    this.targets.set("strands", this.strands());
    this.targets.set("cloud", this.cloud());
    this.targets.set("can", this.sample([{ m: mesh("can_body"), w: 0.3, pal: PAL.can }, { m: mesh("can_sliver"), w: 0.7, pal: PAL.fibre }], N, 2.4));
    this.targets.set("qr", this.qr());
    this.targets.set("cone", this.sample([{ m: mesh("cone_yarn"), w: 0.86, pal: PAL.fibre }, { m: mesh("cone_core"), w: 0.14, pal: PAL.paper }], N, 2.4));
    const solid = (t: TargetName, names: string[]) => this.solid(t, names.map(mesh), this.targets.get(t)!.fit!);
    solid("plant", ["plant_leaves", "plant_fruit", "plant_crown", "plant_stalk"]);
    solid("leaf", ["leaf"]);
    solid("decort", ["decort_steel", "decort_belt", "decort_leaves", "decort_fibre"]);
    solid("can", ["can_body", "can_sliver"]);
    solid("cone", ["cone_yarn", "cone_core"]);
    this.build();
    this.ready = true;
    this.start();
  }

  // ---------- Lấy mẫu & dựng hình ----------
  private sample(parts: { m: THREE.Mesh; w: number; pal: THREE.Color[] }[], n: number, size: number,
    tint?: (p: THREE.Vector3, c: THREE.Color) => void): Cloud {
    const rnd = mulberry(20301218 + n);
    const pos = new Float32Array(n * 3), colr = new Float32Array(n * 3);
    const v = new THREE.Vector3(), c = new THREE.Color();
    let i = 0;
    const totalW = parts.reduce((s, p) => s + p.w, 0);
    parts.forEach((part, pi) => {
      const count = pi === parts.length - 1 ? n - i : Math.round((n * part.w) / totalW);
      const sampler = new MeshSurfaceSampler(part.m);
      (sampler as unknown as { setRandomGenerator: (f: () => number) => void }).setRandomGenerator(rnd);
      sampler.build();
      for (let k = 0; k < count && i < n; k++, i++) {
        sampler.sample(v);
        v.applyMatrix4(part.m.matrixWorld);
        pos.set([v.x, v.y, v.z], i * 3);
        c.copy(part.pal[Math.floor(rnd() * part.pal.length)]).offsetHSL(0, 0, (rnd() - 0.5) * 0.06);
        colr.set([c.r, c.g, c.b], i * 3);
      }
    });
    const fit = normalize(pos, size);
    if (tint) for (let k = 0; k < n; k++) {
      v.fromArray(pos, k * 3); c.fromArray(colr, k * 3); tint(v, c); c.toArray(colr, k * 3);
    }
    return { pos, col: colr, fit };
  }

  /** Ghép các bộ phận thành một cụm khối, cùng phép chuẩn hóa với đám hạt để khớp vị trí khi chuyển. */
  private solid(t: TargetName, meshes: THREE.Mesh[], fit: Fit) {
    const g = new THREE.Group(), mats: THREE.Material[] = [];
    for (const m of meshes) {
      const geo = m.geometry.clone().applyMatrix4(m.matrixWorld).translate(-fit.c.x, -fit.c.y, -fit.c.z).scale(fit.k, fit.k, fit.k);
      const mat = (m.material as THREE.Material).clone();
      Object.assign(mat, { transparent: true, opacity: 0, side: THREE.DoubleSide });
      mats.push(mat);
      g.add(new THREE.Mesh(geo, mat));
    }
    g.visible = false;
    this.group.add(g);
    this.solids.set(t, { g, mats });
  }

  private field(plant: Cloud): Cloud {
    const n = this.n, rnd = mulberry(7);
    const pos = new Float32Array(n * 3), colr = new Float32Array(n * 3);
    const cols = 6, rows = 5, per = Math.floor(n / (cols * rows));
    let i = 0;
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
      const cx = (q - (cols - 1) / 2) * 0.95 + (r % 2) * 0.45 + (rnd() - 0.5) * 0.2;
      const cz = (r - (rows - 1) / 2) * 0.95 + (rnd() - 0.5) * 0.2;
      const s = 0.28 + rnd() * 0.06, a = rnd() * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      for (let k = 0; k < per && i < n; k++, i++) {
        const j = Math.floor(rnd() * n) * 3;
        const x = plant.pos[j] * s, y = plant.pos[j + 1] * s, z = plant.pos[j + 2] * s;
        pos.set([cx + x * ca - z * sa, y - 0.45, cz + x * sa + z * ca], i * 3);
        colr.set([plant.col[j], plant.col[j + 1], plant.col[j + 2]], i * 3);
      }
    }
    for (; i < n; i++) { // phần dư: mặt ruộng
      pos.set([(rnd() - 0.5) * 6.2, -0.62, (rnd() - 0.5) * 5], i * 3);
      colr.set([0.18, 0.24, 0.16], i * 3);
    }
    return { pos, col: colr };
  }

  private strands(): Cloud {
    const n = this.n, rnd = mulberry(11), S = 320, per = Math.ceil(n / S);
    const pos = new Float32Array(n * 3), colr = new Float32Array(n * 3), c = new THREE.Color();
    let i = 0;
    for (let s = 0; s < S && i < n; s++) {
      const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 0.16, ph = rnd() * 6.28, len = 0.75 + rnd() * 0.25;
      const pal = rnd() < 0.18 ? PAL.rawFibre[2] : PAL.rawFibre[Math.floor(rnd() * 2)];
      for (let k = 0; k < per && i < n; k++, i++) {
        const u = (rnd() * 2 - 1) * len, x = u * 1.55;
        const flare = 1 + 1.6 * Math.pow(Math.abs(u), 2.2);
        pos.set([x, Math.sin(a) * r * flare + 0.025 * Math.sin(3.2 * x + ph), Math.cos(a) * r * flare + 0.02 * Math.cos(2.4 * x + ph)], i * 3);
        c.copy(pal).offsetHSL(0, 0, (rnd() - 0.5) * 0.08); c.toArray(colr, i * 3);
      }
    }
    return { pos, col: colr };
  }

  private cloud(): Cloud {
    const n = this.n, rnd = mulberry(13), F = Math.ceil(n / 16);
    const pos = new Float32Array(n * 3), colr = new Float32Array(n * 3), c = new THREE.Color();
    const lobes = [[0, 0, 0, 0.95], [0.75, 0.2, 0.1, 0.65], [-0.7, -0.1, 0.2, 0.7], [0.15, 0.55, -0.2, 0.6], [-0.2, -0.5, -0.1, 0.6], [0.5, -0.4, 0.35, 0.5]];
    const v = new THREE.Vector3(), dir = new THREE.Vector3(), bend = new THREE.Vector3();
    let i = 0;
    for (let f = 0; f < F && i < n; f++) {
      const L = lobes[Math.floor(rnd() * lobes.length)];
      v.set(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1).normalize().multiplyScalar(Math.cbrt(rnd()) * L[3]).add(new THREE.Vector3(L[0], L[1], L[2]));
      dir.set(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1).normalize();
      bend.set(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1).multiplyScalar(0.06);
      const len = 0.12 + rnd() * 0.22;
      for (let k = 0; k < 16 && i < n; k++, i++) {
        const u = k / 15 - 0.5;
        pos.set([v.x + dir.x * u * len + bend.x * u * u * 4, v.y + dir.y * u * len + bend.y * u * u * 4, v.z + dir.z * u * len + bend.z * u * u * 4], i * 3);
        c.copy(PAL.fibre[Math.floor(rnd() * PAL.fibre.length)]).offsetHSL(0, 0, (rnd() - 0.4) * 0.06); c.toArray(colr, i * 3);
      }
    }
    normalize(pos, 2.6);
    return { pos, col: colr };
  }

  /** QR thật của hồ sơ lô: hạt lấp ô SÁNG (kể cả viền yên tĩnh), ô tối để trống → đúng chiều màu, có thể quét. */
  private qr(): Cloud {
    const n = this.n, rnd = mulberry(17);
    const q = QRCode.create(this.opts.qrText, { errorCorrectionLevel: "M" });
    const size = q.modules.size, quiet = 3, G = size + quiet * 2;
    const light: [number, number][] = [];
    for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) {
      const mx = x - quiet, my = y - quiet;
      const dark = mx >= 0 && my >= 0 && mx < size && my < size && q.modules.get(my, mx);
      if (!dark) light.push([x, y]);
    }
    const pos = new Float32Array(n * 3), colr = new Float32Array(n * 3), c = new THREE.Color();
    const cell = 2.05 / G;
    for (let i = 0; i < n; i++) {
      // rải đều theo lưới con 6×6 trong mỗi ô sáng (ít lỗ hổng hơn rải ngẫu nhiên → dễ quét hơn)
      const [x, y] = light[i % light.length];
      const sub = Math.floor(i / light.length) % 36, sx = (sub % 6 + 0.5) / 6, sy = (Math.floor(sub / 6) + 0.5) / 6;
      const jx = sx + (rnd() - 0.5) * 0.1, jy = sy + (rnd() - 0.5) * 0.1;
      pos.set([(x + jx - G / 2) * cell, (G / 2 - y - jy) * cell, (rnd() - 0.5) * 0.02], i * 3);
      c.copy(PAL.fibre[i % 3]); c.toArray(colr, i * 3);
    }
    return { pos, col: colr };
  }

  private build() {
    const n = this.n, rnd = mulberry(3);
    const from = new Float32Array(n * 3), to = this.targets.get("plant")!;
    for (let i = 0; i < n; i++) { // khởi đầu: bụi xơ tản mát
      const v = new THREE.Vector3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1).normalize().multiplyScalar(2.5 + rnd() * 3.5);
      from.set([v.x, v.y, v.z], i * 3);
    }
    const rand = new Float32Array(n).map(() => rnd());
    this.geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    this.geo.setAttribute("aFrom", new THREE.BufferAttribute(from, 3));
    this.geo.setAttribute("aTo", new THREE.BufferAttribute(to.pos.slice(), 3));
    this.geo.setAttribute("aColFrom", new THREE.BufferAttribute(to.col.slice().map((x) => x * 0.6), 3));
    this.geo.setAttribute("aColTo", new THREE.BufferAttribute(to.col.slice(), 3));
    this.geo.setAttribute("aRand", new THREE.BufferAttribute(rand, 1));
    this.geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 10);
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: {
        uT: { value: this.opts.reduced ? 1 : 0 }, uTime: { value: 0 }, uSize: { value: this.opts.mobile ? 28 : 23 },
        uPR: { value: this.renderer.getPixelRatio() }, uTurb: { value: this.opts.reduced ? 0 : 0.55 }, uIdle: { value: this.opts.reduced ? 0 : 1 }, uAlpha: { value: this.opts.mobile ? 0.42 : 0.58 },
      },
    });
    this.points = new THREE.Points(this.geo, this.mat);
    this.group.add(this.points);

    const dn = 700, dpos = new Float32Array(dn * 3);
    for (let i = 0; i < dn; i++) dpos.set([(rnd() - 0.5) * 16, (rnd() - 0.5) * 10, (rnd() - 0.5) * 8 - 2], i * 3);
    const dg = new THREE.BufferGeometry();
    dg.setAttribute("position", new THREE.BufferAttribute(dpos, 3));
    this.dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xeadfc6, size: 0.018, transparent: true, opacity: 0.35, depthWrite: false }));
    this.scene.add(this.dust);
    this.intro = this.opts.reduced ? 1 : 0;
  }

  // ---------- Điều khiển từ trang ----------
  /** P ∈ [0, TARGETS.length − 1]: vị trí liên tục trên chuỗi hình. */
  setProgress(P: number) {
    this.progress = THREE.MathUtils.clamp(P, 0, TARGETS.length - 1);
  }
  setVisible(v: boolean) {
    if (v === this.visible) return;
    this.visible = v;
    if (v) this.start(); else cancelAnimationFrame(this.raf);
  }
  setPointer(x: number, y: number) { this.pointer.set(x, y); }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  stats() {
    return { ready: this.ready, frames: this.frames, segment: this.seg, progress: this.progress, target: TARGETS[Math.round(this.progress)], solid: this.solidShown, points: this.n };
  }

  private start() {
    cancelAnimationFrame(this.raf);
    this.clock.reset?.();
    const loop = () => { this.raf = requestAnimationFrame(loop); this.tick(); };
    loop();
  }

  private swap(seg: number) {
    const a = this.targets.get(TARGETS[seg])!, b = this.targets.get(TARGETS[seg + 1])!;
    const g = this.geo.attributes;
    (g.aFrom as THREE.BufferAttribute).copyArray(a.pos).needsUpdate = true;
    (g.aTo as THREE.BufferAttribute).copyArray(b.pos).needsUpdate = true;
    (g.aColFrom as THREE.BufferAttribute).copyArray(a.col).needsUpdate = true;
    (g.aColTo as THREE.BufferAttribute).copyArray(b.col).needsUpdate = true;
    this.seg = seg;
  }

  private tick() {
    if (!this.ready || !this.visible) return;
    this.clock.update();
    const dt = Math.min(this.clock.getDelta(), 0.05), time = this.clock.getElapsed();
    const P = this.progress, last = TARGETS.length - 2;
    const seg = Math.min(Math.floor(P), last);
    const f = P - seg;
    const t = this.opts.reduced ? (f < 0.5 ? 0 : 1) : smooth(0.18, 0.82, f);

    if (this.intro < 1) {
      this.intro = Math.min(1, this.intro + dt / 2.4);
      if (seg === 0 && t === 0) { this.mat.uniforms.uT.value = easeOut(this.intro); }
      else { this.intro = 1; }
    }
    if (this.intro >= 1) {
      if (seg !== this.seg) this.swap(seg);
      this.mat.uniforms.uT.value = t;
    }
    this.mat.uniforms.uTime.value = time;

    const A = META[TARGETS[seg]], B = META[TARGETS[seg + 1]];
    const lerp = (x: number, y: number) => x + (y - x) * t;
    const spin = this.opts.reduced ? 0 : lerp(A.spin, B.spin);
    this.spinAngle += dt * spin;
    if (spin < 0.02) { // dừng xoay về mặt chính diện (cần cho mã QR)
      const goal = Math.round(this.spinAngle / (Math.PI * 2)) * Math.PI * 2;
      this.spinAngle += (goal - this.spinAngle) * Math.min(1, dt * 3);
    }
    const mobile = this.opts.mobile;
    this.pointerSmooth.lerp(this.pointer, Math.min(1, dt * 2.5));
    this.group.rotation.set(lerp(A.tiltX, B.tiltX) + this.pointerSmooth.y * 0.06, lerp(A.rotY, B.rotY) + this.spinAngle + this.pointerSmooth.x * 0.12, 0);
    const s = lerp(A.scale, B.scale) * (mobile ? 0.62 : 1);
    this.group.scale.setScalar(s);
    this.group.position.set(mobile ? 0 : lerp(A.x, B.x), lerp(A.y, B.y) + (mobile ? 1.05 : 0), 0);
    // gần đúng một cảnh có mô hình → hiện khối, mờ hạt; đang chuyển cảnh → chỉ hạt
    const k = Math.round(P), near = TARGETS[k];
    const w = this.intro < 1 ? 0 : this.opts.reduced ? 1 : 1 - smooth(0.05, 0.22, Math.abs(P - k));
    for (const [name, { g, mats }] of this.solids) {
      const o = name === near ? w : 0;
      g.visible = o > 0.01;
      for (const m of mats) { m.opacity = o; m.depthWrite = o > 0.6; }
    }
    this.solidShown = this.solids.has(near) && w > 0.5 ? near : null;
    this.mat.uniforms.uAlpha.value = (this.opts.mobile ? 0.42 : 0.58) * (this.solids.has(near) ? 1 - 0.85 * w : 1);
    this.dust.rotation.y = time * 0.01;
    this.dust.position.y = Math.sin(time * 0.1) * 0.2;
    this.renderer.render(this.scene, this.camera);
    this.frames++;
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.geo.dispose();
    for (const { g, mats } of this.solids.values()) { g.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); mats.forEach((m) => m.dispose()); }
    this.mat?.dispose();
    this.renderer.dispose();
  }
}

function dim(colr: Float32Array, k: number) {
  for (let i = 0; i < colr.length; i++) colr[i] *= k;
}

function normalize(pos: Float32Array, size: number) {
  const box = new THREE.Box3();
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.length; i += 3) box.expandByPoint(v.fromArray(pos, i));
  const c = box.getCenter(new THREE.Vector3()), d = box.getSize(new THREE.Vector3());
  const k = size / Math.max(d.x, d.y, d.z);
  for (let i = 0; i < pos.length; i += 3) {
    pos[i] = (pos[i] - c.x) * k; pos[i + 1] = (pos[i + 1] - c.y) * k; pos[i + 2] = (pos[i + 2] - c.z) * k;
  }
  return { c, k };
}
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
