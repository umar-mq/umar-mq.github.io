// The block sculptures. Built into /scene.js with:
//   npx esbuild src/scene.js --bundle --minify --outfile=scene.js   (needs: npm i three esbuild)
import {
  Color, DirectionalLight, HemisphereLight, InstancedMesh, MeshStandardMaterial, Object3D, PCFSoftShadowMap,
  PerspectiveCamera, Plane, PlaneGeometry, Mesh, Quaternion, Raycaster, Scene, ShadowMaterial, Vector2, Vector3,
  WebGLRenderer, Group, InstancedBufferAttribute, Euler,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const COLORS = { i: "#16246E", b: "#3552F0", y: "#FFB000", w: "#FFFFFF", t: "#B9CBFF" };

// One letter per block. Each drawing is given a depth in blocks.
const SHAPES = {
  enquiries: { depth: 3, rows: [
    "..iiiiiiiiiiii....",
    ".iiiiiiiiiiiiii...",
    ".iiwwwwwwwwwwii...",
    ".iiiiiiiiiiiiii...",
    ".iiwwwwwwwiiiii...",
    ".iiiiiiiiiiiiii...",
    "..iiiiiiiiiiii....",
    "..iii.............",
    "..ii....yyyyyyyyy.",
    "..i....yyyyyyyyyyy",
    ".......yywwywwywwy",
    ".......yyyyyyyyyyy",
    "........yyyyyyyyy.",
    "..............yyy.",
    "...............yy.",
  ]},
  data: { depth: 2, rows: [
    "yyyyyyyyyyyyyyyyy",
    "yyyyyyyyyyyyyyyyy",
    "iwwwwiwwwwiwwwwwi",
    "iwwwwiwwwwiwwwwwi",
    "iiiiiiiiiiiiiiiii",
    "ittttiwwwwiwwwwwi",
    "ittttiwwwwiwwwwwi",
    "iiiiiiiiiiiiiiiii",
    "iwwwwibbbbiwwwwwi",
    "iwwwwibbbbiwwwwwi",
    "iiiiiiiiiiiiiiiii",
    "iwwwwiwwwwiyyyyyi",
    "iwwwwiwwwwiyyyyyi",
    "iiiiiiiiiiiiiiiii",
  ]},
  files: { depth: 4, rows: [
    "....iiiii....",
    "...iiiiiii...",
    "..iii...iii..",
    "..ii.....ii..",
    "..ii.....ii..",
    "..ii.....ii..",
    ".yyyyyyyyyyy.",
    "yyyyyyyyyyyyy",
    "yyyyyiiiyyyyy",
    "yyyyyiiiyyyyy",
    "yyyyyyiyyyyyy",
    "yyyyyyiyyyyyy",
    "yyyyyyyyyyyyy",
    ".yyyyyyyyyyy.",
  ]},
  software: { depth: 2, rows: [
    "iiiiiiiiiiiiiiiiii",
    "iywtiiiiiiiiiiiiii",
    "iiiiiiiiiiiiiiiiii",
    "bbbbwwwwwwwwwwwwww",
    "bwwbwiiiiiiiwwwwww",
    "bbbbwwwwwwwwwwwwww",
    "bttbwttttwttttwwww",
    "bbbbwttttwttttwwww",
    "bttbwttttwttttwwww",
    "bbbbwwwwwwwwwwwwww",
    "bbbbwwwwwwwwyyyyyw",
    "bbbbwwwwwwwwyyyyyw",
    "bbbbwwwwwwwwwwwwww",
  ]},
  ask: { depth: 3, rows: [
    "..iiiiiii..",
    ".iiiiiiiii.",
    "iiii...iiii",
    "iii.....iii",
    "........iii",
    ".......iiii",
    ".....iiiii.",
    "....iiii...",
    "....iii....",
    "....iii....",
    "...........",
    "....www....",
    "....www....",
    "....www....",
  ]},
  done: { depth: 3, rows: [
    "..............ii",
    ".............iii",
    "............iiii",
    "...........iiii.",
    "..........iiii..",
    "ii.......iiii...",
    "iii.....iiii....",
    "iiii...iiii.....",
    ".iiii.iiii......",
    "..iiiiiii.......",
    "...iiiii........",
    "....iii.........",
  ]},
};

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);

function layout({ rows, depth }) {
  const w = Math.max(...rows.map((r) => r.length)), h = rows.length, out = [];
  rows.forEach((row, r) => [...row].forEach((c, x) => {
    if (c === ".") return;
    for (let z = 0; z < depth; z++) out.push({ p: new Vector3(x - (w - 1) / 2, h - 1 - r + 0.5, (depth - 1) / 2 - z), c: new Color(COLORS[c]) });
  }));
  return out.sort(() => Math.random() - 0.5);
}

export function mount(canvas, names, { calm = false, yaw = -0.5, rubble = 26 } = {}) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;

  const scene = new Scene();
  const camera = new PerspectiveCamera(26, 1, 1, 200);
  const sun = new DirectionalLight("#fff", 2.9);
  sun.position.set(-12, 26, 22);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 22, bottom: -14, near: 1, far: 80 });
  sun.shadow.normalBias = 0.05;
  sun.shadow.radius = 5;
  scene.add(sun, new HemisphereLight("#ffffff", "#9fb2ef", 2.1));

  const floor = new Mesh(new PlaneGeometry(120, 120), new ShadowMaterial({ color: "#0C1546", opacity: 0.2 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  const group = new Group();
  scene.add(floor, group);

  const sets = Object.fromEntries(names.map((n) => [n, layout(SHAPES[n])]));
  const count = Math.max(...Object.values(sets).map((s) => s.length)) + rubble;
  const mesh = new InstancedMesh(new RoundedBoxGeometry(0.94, 0.94, 0.94, 2, 0.1), new MeshStandardMaterial({ roughness: 0.5 }), count);
  mesh.instanceColor = new InstancedBufferAttribute(new Float32Array(count * 3), 3);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  group.add(mesh);

  const palette = Object.values(COLORS).map((c) => new Color(c));
  const loose = () => {
    const a = rand(0, Math.PI * 2), r = rand(6, 14);
    return { p: new Vector3(Math.cos(a) * r, 0.5, Math.sin(a) * r * 0.55 + 1), q: new Quaternion().setFromEuler(new Euler(0, rand(0, 6), 0)) };
  };
  const straight = new Quaternion();
  const blocks = Array.from({ length: count }, (_, n) => {
    const l = loose();
    const c = palette[n % palette.length].clone();
    return { p: l.p.clone(), q: l.q.clone(), s: 1, c: c.clone(), p0: l.p, q0: l.q, s0: 1, c0: c, p1: l.p, q1: l.q, s1: 1, c1: c, mid: new Vector3(), delay: 0, push: 0 };
  });

  let start = -1e9, length = 1.35, current = "";
  function build(name, first) {
    if (name === current) return;
    current = name;
    const set = sets[name];
    const top = Math.max(...set.map((b) => b.p.y));
    blocks.forEach((b, n) => {
      b.p0 = b.p.clone(); b.q0 = b.q.clone(); b.s0 = b.s; b.c0 = b.c.clone();
      const t = set[n];
      if (t) { b.p1 = t.p; b.q1 = straight; b.s1 = 1; b.c1 = t.c; }
      else { const l = loose(); b.p1 = l.p; b.q1 = l.q; b.s1 = n >= count - rubble ? 1 : 0; b.c1 = palette[n % palette.length]; }
      // Fly out and round before landing; the lowest rows land first.
      const a = rand(0, Math.PI * 2);
      b.mid.set(Math.cos(a) * rand(5, 11), rand(3, top + 6), Math.sin(a) * rand(2, 8) + 3);
      b.spin = new Quaternion().setFromEuler(new Euler(rand(-3, 3), rand(-3, 3), rand(-3, 3)));
      b.delay = (b.p1.y / top) * 0.75 + rand(0, 0.25);
    });
    start = clock + (first ? 0.35 : 0);
    if (calm) start = -1e9;
    wake();
  }

  const o = new Object3D(), a = new Vector3(), b2 = new Vector3(), qa = new Quaternion();
  const pointer = new Vector2(), aim = { x: 0, y: 0 }, tilt = { x: 0, y: 0 };
  const ray = new Raycaster(), plane = new Plane(), hit = new Vector3(), normal = new Vector3();
  let hover = 0, hovering = false, clock = 0, last = 0, raf = 0, visible = true, dirty = 2;

  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now; clock += dt;
    tilt.x += (aim.x - tilt.x) * Math.min(1, dt * 5);
    tilt.y += (aim.y - tilt.y) * Math.min(1, dt * 5);
    hover += ((hovering ? 1 : 0) - hover) * Math.min(1, dt * 7);
    group.rotation.y = yaw + tilt.x * 0.45 + (calm ? 0 : Math.sin(clock * 0.45) * 0.09);
    group.rotation.x = tilt.y * 0.08;
    group.updateMatrixWorld();

    // Where the pointer meets the front face, in the sculpture's own space.
    normal.set(0, 0, 1).applyQuaternion(group.quaternion);
    plane.setFromNormalAndCoplanarPoint(normal, group.position);
    ray.setFromCamera(pointer, camera);
    const touching = hover > 0.01 && ray.ray.intersectPlane(plane, hit);
    if (touching) group.worldToLocal(hit);

    blocks.forEach((k, n) => {
      const raw = clamp((clock - start - k.delay) / length), t = ease(raw);
      a.lerpVectors(k.p0, k.mid, t); b2.lerpVectors(k.mid, k.p1, t); k.p.lerpVectors(a, b2, t);
      if (raw >= 1) k.p.copy(k.p1);
      k.q.slerpQuaternions(k.q0, k.q1, t);
      if (raw > 0 && raw < 1) k.q.multiply(qa.identity().slerp(k.spin, Math.sin(t * Math.PI)));
      k.s = k.s0 + (k.s1 - k.s0) * t;
      k.c.lerpColors(k.c0, k.c1, t);
      let push = 0;
      if (touching && n < sets[current].length) {
        const d = Math.hypot(k.p.x - hit.x, k.p.y - hit.y);
        push = Math.exp(-(d * d) / 5) * 2.1 * hover;
      }
      k.push += (push - k.push) * Math.min(1, dt * 9);
      o.position.copy(k.p); o.position.z += k.push;
      o.quaternion.copy(k.q); o.scale.setScalar(Math.max(0.0001, k.s));
      o.updateMatrix();
      mesh.setMatrixAt(n, o.matrix); mesh.setColorAt(n, k.c);
    });
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    renderer.render(scene, camera);
    if (dirty > 0) dirty--;
    if (visible && (!calm || dirty > 0)) raf = requestAnimationFrame(frame);
  }
  function wake() { dirty = 3; if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Keep a box about 24 wide by 19.5 tall in view at any shape.
    const half = Math.tan((camera.fov * Math.PI) / 360);
    const dist = Math.max(19.5 / 2 / half, 24 / 2 / half / camera.aspect);
    camera.position.set(0, 7 + dist * 0.24, dist);
    camera.lookAt(0, 7.1, 0);
    camera.updateProjectionMatrix();
    wake();
  }
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); }).observe(canvas);

  if (!calm) {
    addEventListener("pointermove", (e) => {
      if (!visible) return;
      const r = canvas.getBoundingClientRect();
      pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      aim.x = Math.max(-1, Math.min(1, pointer.x)); aim.y = Math.max(-1, Math.min(1, -pointer.y));
      hovering = e.pointerType === "mouse" && Math.abs(pointer.x) < 1 && Math.abs(pointer.y) < 1;
    }, { passive: true });
  }
  size();
  return { build };
}

window.Blocks = { mount };
