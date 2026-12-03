import React, { useRef, useEffect, useState } from "react";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { List, RotateCcw, Move, Hand, X, Plus } from "lucide-react";
import { product } from "./models";
import "./buffet.css";

const pi = Math.PI,
  clamp = T.MathUtils.clamp;
function shop(scene, wake) {
  const store = new T.Group();
  scene.add(store);
  const colors = {};
  function mesh(geo, c, x, y, z) {
    const mat = c.isMaterial
      ? c
      : (colors[c] ??= new T.MeshStandardMaterial({ color: c }));
    const obj = new T.Mesh(geo, mat);
    obj.position.set(x, y, z);
    obj.castShadow = obj.receiveShadow = true;
    store.add(obj);
    return obj;
  }
  const box = (x, y, z, w, h, d, c, r = 0) =>
    mesh(
      r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
      c,
      x,
      y,
      z,
    );
  const cyl = (x, y, z, w, v, h, c) =>
    mesh(new T.CylinderGeometry(w, v, h, 32), c, x, y, z);
  function artwork(draw, w = 512, h = w) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    draw(canvas.getContext("2d"));
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }
  let seed = 25;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const cream = 0xffebc8,
    ink = 0x352620,
    orange = 0xe94313,
    wood = 0x99522c;
  function terrazzo(color, rx, ry, tile) {
    const map = artwork((g) => {
      g.fillStyle = color;
      g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 9000; i++) {
        g.fillStyle = i % 2 ? "#46201233" : "#ffffff66";
        g.fillRect(random() * 512, random() * 512, random() * 5, random() * 4);
      }
      if (tile) {
        g.strokeStyle = "#80635580";
        g.lineWidth = 4;
        g.strokeRect(0, 0, 512, 512);
      }
    });
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(rx, ry);
    return new T.MeshStandardMaterial({ map });
  }
  box(0, -0.06, 0, 22, 0.12, 22, terrazzo("#d2b59a", 30, 30, true));
  box(0, 3, -2.6, 16, 6, 0.2, terrazzo("#e4c593", 50, 20, true));
  for (const s of [-1, 1]) {
    box(s * 4.8, 3, -0.64, 4.8, 6, 0.38, 0xbe361a);
    box(s * 2.24, 1.2, -0.43, 0.42, 2.4, 0.42, orange);
    // Extruded quarter-circle corners of the serving hatch
    let arch = new T.Shape();
    arch.moveTo(1.25, 3.18);
    arch.absarc(1.25, 2.4, 0.78, pi / 2, 0, true);
    arch.lineTo(2.45, 2.4);
    arch.lineTo(2.45, 3.18);
    arch.closePath();
    const part = mesh(
      new T.ExtrudeGeometry(arch, {
        depth: 0.42,
        bevelEnabled: false,
        curveSegments: 40,
      }),
      orange,
      0,
      0,
      s > 0 ? -0.64 : -0.22,
    );
    part.rotation.y = s > 0 ? 0 : pi;
    box(s * 3.23, 1.95, -0.37, 1.18, 1.49, 0.09, cream, 0.02);
    const map = new T.TextureLoader().load(
      s > 0 ? "./4.webp" : "./8.webp",
      wake,
    );
    map.colorSpace = T.SRGBColorSpace;
    mesh(
      new T.PlaneGeometry(1.07, 1.38),
      new T.MeshStandardMaterial({ map }),
      s * 3.23,
      1.95,
      -0.318,
    );
  }
  box(0, 4.59, -0.43, 4.9, 2.82, 0.42, orange);
  box(0, 3.49, -0.07, 5.3, 0.17, 1.25, 0xcd3310, 0.04);
  for (let i = -7; i <= 7; i++) {
    box(i * 0.35, 3.4, 0.54, 0.35, 0.21, 0.034, i % 2 ? orange : cream, 0.01);
    cyl(
      i * 0.35,
      3.305,
      0.54,
      0.174,
      0.174,
      0.034,
      i % 2 ? orange : cream,
    ).rotation.x = pi / 2;
  }
  box(0, 0.52, -0.12, 4.24, 1.04, 1, orange, 0.03);
  for (let i = -29; i <= 29; i++)
    box(i * 0.07, 0.53, 0.387, 0.059, 0.91, 0.031, orange, 0.013);
  box(0, 1.07, -0.06, 4.37, 0.095, 1.18, terrazzo("#fff2d8", 5, 1), 0.028);
  box(0, 0.065, 0.383, 4.23, 0.11, 0.05, 0xac300f);
  box(0, 0.61, -2.11, 4.86, 1.22, 0.76, wood);
  box(0, 1.24, -2.11, 4.92, 0.07, 0.8, ink, 0.02);
  function mark(y, z, h) {
    const map = artwork(
      (g) => {
        g.scale(2, 2);
        g.translate(8, 8);
        g.strokeStyle = g.fillStyle = "#fff2d8";
        g.lineWidth = 28;
        g.beginPath();
        g.ellipse(120, 116, 106, 102, 0, 0, 2 * pi);
        g.stroke();
        g.stroke(new Path2D("M19 279V222A101 101 0 0 1 221 222V279Z"));
        g.font = "900 98px Arial";
        g.fillText("IND", 2, 395);
        g.fillText("O", 153, 395);
      },
      512,
      832,
    );
    mesh(
      new T.PlaneGeometry((h * 512) / 832, h),
      new T.MeshBasicMaterial({ map, transparent: true, toneMapped: false }),
      0,
      y,
      z,
    ).castShadow = false;
  }
  box(0, 2.31, -2.39, 1.35, 1.87, 0.15, orange, 0.06);
  mark(2.31, -2.31, 1.33);
  mark(0.53, 0.416, 0.69);
  const fascia = artwork(
    (g) => {
      g.textAlign = "center";
      g.fillStyle = "#fff9e8";
      g.shadowColor = "#7c260d";
      g.shadowOffsetX = 4;
      g.shadowOffsetY = 6;
      g.shadowBlur = 7;
      g.font = 'bold 100px "Yekan", sans-serif';
      g.fillText("کافه بوفه ایندو", 512, 105);
      g.font = "bold 42px Arial";
      g.fillText("I N D O    B U F F E T", 512, 190);
    },
    1024,
    224,
  );
  mesh(
    new T.PlaneGeometry(3.87, 0.847),
    new T.MeshBasicMaterial({
      map: fascia,
      transparent: true,
      toneMapped: false,
    }),
    0,
    4.48,
    -0.215,
  ).castShadow = false;
  // Back bar
  box(-1.43, 1.57, -2.05, 1.07, 0.58, 0.54, cream, 0.055);
  box(-1.43, 1.48, -1.782, 0.96, 0.31, 0.08, 0x554c44, 0.015);
  for (let i = 0; i < 6; i++) {
    cyl(-1.82 + i * 0.15, 1.92, -2, 0.052, 0.068, 0.13, orange);
    cyl(-1.82 + i * 0.15, 1.71, -1.78, 0.023, 0.023, 0.043, ink).rotation.x =
      pi / 2;
  }
  for (let k = 0; k < 2; k++) {
    cyl(-1.67 + k * 0.44, 1.61, -1.71, 0.085, 0.061, 0.1, ink);
    cyl(-1.67 + k * 0.44, 1.59, -1.63, 0.023, 0.023, 0.2, ink).rotation.x =
      pi / 2;
    const y = 1.93 + k * 0.54;
    box(1.51, y, -2.27, 1.34, 0.05, 0.42, wood, 0.01);
    for (let i = 0; i < 5; i++) {
      let x = 1 + i * 0.246;
      cyl(x, y + 0.17, -2.27, 0.086, 0.086, 0.28, k ? orange : wood);
      cyl(x, y + 0.32, -2.27, 0.09, 0.09, 0.033, ink);
      cyl(x, y + 0.17, -2.27, 0.087, 0.087, 0.115, cream);
    }
    const x = k ? 1.19 : -1.19;
    cyl(x, 3.08, -1, 0.009, 0.009, 0.85, ink);
    cyl(x, 2.62, -1, 0.054, 0.26, 0.15, ink);
    cyl(
      x,
      2.54,
      -1,
      0.24,
      0.24,
      0.015,
      new T.MeshBasicMaterial({ color: 0xffe6a7 }),
    );
    const glow = new T.PointLight(0xffbc70, 3, 3);
    glow.position.set(x, 2.45, -1);
    scene.add(glow);
  }
  const shade = artwork((g) => {
    let grad = g.createRadialGradient(256, 256, 0, 256, 256, 255);
    grad.addColorStop(0, "#351509da");
    grad.addColorStop(0.55, "#35150964");
    grad.addColorStop(1, "#35150900");
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 512);
  });
  const shMat = new T.MeshBasicMaterial({
    map: shade,
    transparent: true,
    depthWrite: false,
  });
  function ao(x, y, z, w, d) {
    const m = mesh(new T.PlaneGeometry(w, d), shMat, x, y, z);
    m.rotation.x = -pi / 2;
    m.castShadow = false;
  }
  for (const s of [-1, 1]) {
    let x = s * 2.45;
    cyl(x, 0.34, 0.55, 0.37, 0.28, 0.68, cream);
    cyl(x, 0.68, 0.55, 0.32, 0.32, 0.018, ink);
    ao(x, 0.003, 0.55, 1.3, 1);
    for (let j = 0; j < 27; j++) {
      const leaf = mesh(
        new T.SphereGeometry(1, 9, 13),
        [0x315038, 0x527036, 0x708837][j % 3],
        x,
        0.64,
        0.55,
      );
      leaf.scale.set(0.093, 0.4 + random() * 0.45, 0.028);
      leaf.rotation.set(0.1 + random() * 0.55, j * 2.4, 0, "YXZ");
      leaf.translateY(leaf.scale.y * 0.96);
    }
  }
  const stock = [];
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 0.58;
    ao(x, 1.119, 0.031, 0.79, 1.07);
    box(x, 1.149, -0.04, 0.535, 0.059, 0.89, wood, 0.022);
    box(x, 1.18, -0.04, 0.509, 0.012, 0.851, cream, 0.005);
    const obj = product(i);
    for (let j = 0; j < 2; j++) {
      const item = j ? obj.clone() : obj,
        z = 0.17 - j * 0.43;
      ao(x, 1.187, z, 0.51, 0.421);
      item.position.set(x, 1.19, z);
      item.userData.item = i;
      scene.add(item);
      stock.push(item);
    }
  }
  // Batch stationary architecture by material
  const batches = new Map();
  for (const obj of [...store.children]) {
    if (obj.material.transparent) continue;
    obj.updateMatrix();
    const g = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry;
    g.applyMatrix4(obj.matrix);
    if (!batches.has(obj.material)) batches.set(obj.material, []);
    batches.get(obj.material).push(g);
    store.remove(obj);
    obj.geometry.dispose();
  }
  for (const [mat, parts] of batches)
    mesh(mergeGeometries(parts), mat, 0, 0, 0);
  return stock;
}

function start(host, api, setHeld, fail) {
  const renderer = new T.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(1.65, devicePixelRatio));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.toneMapping = T.NeutralToneMapping;
  const canvas = renderer.domElement;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(52, 1, 0.015, 20);
  scene.background = new T.Color(0xffe9ba);
  scene.add(camera, new T.HemisphereLight(0xfff4ef, 0xffdcc1, 1.75));
  const sun = new T.DirectionalLight(0xfff4da, 2.75);
  sun.position.set(-5, 5.4, 5);
  Object.assign(sun.shadow.camera, {
    left: -5,
    right: 5,
    top: 5,
    bottom: -5,
    near: 0.5,
    far: 16,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.003;
  scene.add(sun);
  let dirty = true;
  const wake = () => {
    dirty = true;
  };
  const stock = shop(scene, wake);
  const dim = new T.Mesh(
    new T.PlaneGeometry(4, 4),
    new T.MeshBasicMaterial({
      color: 0x21130e,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  );
  dim.position.z = -0.29;
  dim.renderOrder = 1;
  camera.add(dim);
  dim.visible = false;
  host.append(canvas);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let keys = new Set(),
    x,
    z,
    yaw,
    pitch,
    drag,
    lift = null,
    first = true;
  api.stick = [0, 0];
  api.reset = () => {
    x = yaw = pitch = 0;
    z = camera.aspect < 0.85 ? Math.max(4.05, 2.55 / camera.aspect) : 3.85;
    z = Math.min(6.2, z);
    wake();
  };
  function resize() {
    const w = host.clientWidth,
      h = host.clientHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.fov = w / h < 0.85 ? 74 : 52;
    camera.updateProjectionMatrix();
    wake();
  }
  resize();
  api.reset();
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  const ray = new T.Raycaster();
  function hit(e) {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        (2 * (e.clientX - r.x)) / r.width - 1,
        1 - (2 * (e.clientY - r.y)) / r.height,
      ),
      camera,
    );
    let target = ray.intersectObjects(stock, true)[0]?.object;
    if (target) {
      while (target.parent !== scene) target = target.parent;
      return target;
    }
    const p = ray.ray.intersectPlane(
      new T.Plane(new T.Vector3(0, 1, 0), -1.18),
      new T.Vector3(),
    );
    if (p && Math.abs(p.x) < 1.74 && Math.abs(p.z) < 0.47)
      return stock[Math.round(p.x / 0.58 + 2.5) * 2];
  }
  function finish() {
    camera.remove(lift.group);
    lift.src.visible = true;
    dim.visible = false;
    lift = null;
    wake();
  }
  api.pick = (i, src = stock[i * 2]) => {
    if (lift) finish();
    const group = new T.Group(),
      copy = src.clone();
    copy.position.set(0, 0, 0);
    const bounds = new T.Box3().setFromObject(copy),
      size = bounds.getSize(new T.Vector3()).length();
    const center = bounds.getCenter(new T.Vector3());
    copy.position.sub(center);
    group.add(copy);
    group.traverse((o) => {
      o.castShadow = o.receiveShadow = false;
      o.renderOrder = 2;
    });
    camera.add(group);
    src.visible = false;
    const origin = camera.worldToLocal(src.position.clone().add(center));
    lift = {
      src,
      group,
      size,
      origin,
      p: 0,
      to: 1,
      rx: i < 4 ? 0.14 : 0.64,
      ry: 0,
    };
    dim.visible = true;
    api.stick = [0, 0];
    setHeld(i);
    wake();
  };
  api.back = () => {
    if (lift) lift.to = 0;
    setHeld(null);
    wake();
  };
  canvas.onpointerdown = (e) => {
    if (drag) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, d: 0 };
  };
  canvas.onpointermove = (e) => {
    if (!drag) {
      canvas.style.cursor = !lift && hit(e) ? "pointer" : "grab";
      return;
    }
    if (e.pointerId !== drag.id) return;
    let dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    drag.x = e.clientX;
    drag.y = e.clientY;
    drag.d += Math.abs(dx) + Math.abs(dy);
    if (lift) {
      lift.ry += dx * 0.014;
      lift.rx += dy * 0.012;
    } else {
      yaw = clamp(yaw + dx * 0.003, -0.91, 0.91);
      pitch = clamp(pitch + dy * 0.003, -0.48, 0.35);
    }
    wake();
  };
  canvas.onpointerup = (e) => {
    if (!lift && drag?.id === e.pointerId && drag.d < 8) {
      const src = hit(e);
      if (src) api.pick(src.userData.item, src);
    }
  };
  canvas.onlostpointercapture = () => (drag = null);
  canvas.onwheel = (e) => {
    if (!lift) {
      e.preventDefault();
      z = clamp(z + e.deltaY * 0.003, 0.87, 6.2);
      wake();
    }
  };
  function down(e) {
    if (
      document.querySelector(".island.expanded") ||
      e.altKey ||
      e.metaKey ||
      e.ctrlKey ||
      document.querySelector("dialog[open]") ||
      e.target.closest?.("input,textarea")
    )
      return;
    if (e.key === "Escape") api.back();
    if (/^(Arrow(Left|Right|Up|Down)|Key[WASD])$/.test(e.code)) {
      keys.add(e.code);
      e.preventDefault();
    }
  }
  const up = (e) => keys.delete(e.code),
    clear = () => keys.clear();
  window.addEventListener("keydown", down);
  window.addEventListener("keyup", up);
  window.addEventListener("blur", clear);
  canvas.addEventListener("webglcontextlost", fail);
  let then = performance.now();
  const key = (a, b) => +(keys.has("Arrow" + a) || keys.has("Key" + b));
  renderer.setAnimationLoop((now) => {
    const dt = clamp((now - then) / 1000, 0, 0.05);
    then = now;
    if (document.hidden) return;
    let dx = api.stick[0] + key("Right", "D") - key("Left", "A");
    let dz = api.stick[1] + key("Down", "S") - key("Up", "W");
    if (!dirty && !dx && !dz) return;
    dirty = false;
    if (lift) {
      const l = lift;
      l.rx += dz * dt * 2;
      l.ry += dx * dt * 3;
      const p = (l.p = reduced.matches
        ? l.to
        : clamp(l.p + dt * (l.to ? 2.4 : -3.4), 0, 1));
      const f = p * p * (3 - 2 * p);
      // Interpolate lift in projected space to keep the item legible throughout.
      const h = 0.28 * Math.tan((camera.fov * pi) / 360);
      const short = host.clientHeight < 470;
      const panel = host.parentElement.querySelector(".buff-product");
      if (panel)
        l.reserve = clamp(
          (panel.offsetHeight + 109) / host.clientHeight,
          0.28,
          0.61,
        );
      const space = l.reserve || 0.38;
      const end = new T.Vector3(
        short ? -h * camera.aspect * 0.255 : 0,
        short ? 0.1 * h : h * (space * 0.5 - 0.03),
        -0.14,
      );
      const size =
        (h * Math.min(camera.aspect * 0.87, short ? 0.67 : 1 - space - 0.07)) /
        l.size;
      const u =
        l.origin.z < -0.22 ? f / (f + ((1 - f) * 0.14) / -l.origin.z) : 1;
      l.group.position.lerpVectors(l.origin, end, u);
      l.group.scale.setScalar(T.MathUtils.lerp(1, size, u));
      l.group.quaternion
        .copy(camera.quaternion)
        .invert()
        .slerp(new T.Quaternion().setFromEuler(new T.Euler(l.rx, l.ry, 0)), f);
      dim.material.opacity = 0.78 * f;
      if (p !== l.to) wake();
      else if (!p) finish();
    } else {
      const step = (dt * 1.85) / Math.max(1, Math.hypot(dx, dz));
      x = clamp(
        x + step * (dx * Math.cos(yaw) + dz * Math.sin(yaw)),
        -1.87,
        1.87,
      );
      z = clamp(
        z + step * (dz * Math.cos(yaw) - dx * Math.sin(yaw)),
        0.87,
        6.2,
      );
      const k = first || reduced.matches ? 1 : 1 - Math.exp(-15 * dt);
      first = false;
      const target = new T.Vector3(x, 1.82, z);
      const tilt = pitch - Math.atan2(0.49, z - 0.12) + 0.11;
      camera.position.lerp(target, k);
      camera.rotation.order = "YXZ";
      camera.rotation.x += k * (tilt - camera.rotation.x);
      camera.rotation.y += k * (yaw - camera.rotation.y);
      if (
        camera.position.distanceTo(target) +
          Math.abs(tilt - camera.rotation.x) +
          Math.abs(yaw - camera.rotation.y) >
        0.0002
      )
        wake();
    }
    renderer.render(scene, camera);
  });
  return () => {
    renderer.setAnimationLoop(null);
    ro.disconnect();
    window.removeEventListener("keydown", down);
    window.removeEventListener("keyup", up);
    window.removeEventListener("blur", clear);
    canvas.removeEventListener("webglcontextlost", fail);
    scene.traverse((o) => {
      o.geometry?.dispose();
      for (const mat of [o.material].flat())
        if (mat) {
          mat.map?.dispose();
          mat.dispose();
        }
    });
    sun.shadow.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  };
}

export default function Buffet({ t, items, add, go, price }) {
  const host = useRef(null),
    api = useRef({}).current;
  const [held, setHeld] = useState(null),
    [list, show] = useState(false),
    [error, setError] = useState(false);
  useEffect(() => {
    if (error) return;
    const fail = () => setError(true);
    try {
      return start(host.current, api, setHeld, fail);
    } catch (err) {
      console.error(err);
      fail();
    }
  }, [error]);
  function move(e) {
    const el = e.currentTarget;
    if (!el.hasPointerCapture(e.pointerId)) return;
    const r = el.getBoundingClientRect(),
      x = e.clientX - r.left - r.width / 2,
      y = e.clientY - r.top - r.height / 2;
    const mag = Math.max(29, Math.hypot(x, y));
    api.stick = [x / mag, y / mag];
    el.firstChild.style.transform =
      "translate(" + (27 * x) / mag + "px," + (27 * y) / mag + "px)";
  }
  const item = items[held];
  return (
    <section className="indo-buff" aria-label={t("3D Buffet", "بوفه سه‌بعدی")}>
      <div ref={host} className="buff-canvas" />
      {error ? (
        <div className="buff-error">
          {t(
            "3D is unavailable here. Find the same items on the menu.",
            "نمای سه‌بعدی در دسترس نیست. همین آیتم‌ها رو در منو ببین.",
          )}
          <button onClick={() => go("menu")}>
            {t("Open menu", "دیدن منو")}
          </button>
        </div>
      ) : item ? (
        <div className="buff-product" aria-live="polite">
          <small>
            {t("Drag or use arrows to turn", "با کشیدن یا کلیدهای جهت بچرخون")}
          </small>
          <div>
            <strong>{item.name}</strong>
            <span>{price(item.price)}</span>
          </div>
          <p>
            {item.desc} · {t("Demo price", "قیمت نمونه")}
          </p>
          <div>
            <button onClick={api.back}>{t("Put back", "برگردون")}</button>
            <button
              onClick={() => {
                add(held);
                api.back();
              }}
            >
              <Plus size={18} />
              {t("Add to bag", "افزودن به سبد")}
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="buff-tools">
            <button aria-expanded={list} onClick={() => show(!list)}>
              {list ? <X size={18} /> : <List size={18} />}
              {t("Items", "آیتم‌ها")}
            </button>
            <button
              aria-label={t("Reset view", "نمای اولیه")}
              onClick={() => {
                api.reset();
                show(false);
              }}
            >
              <RotateCcw size={18} />
            </button>
            {list && (
              <div className="buff-list">
                {items.slice(0, 6).map((q, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      api.pick(i);
                      show(false);
                    }}
                  >
                    {q.name}
                    <Hand size={16} />
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="buff-hint">
            <b>
              {t("Tap an item to pick it up", "بزن روی هر آیتم تا برداریش")}
            </b>
            <span>{t("Drag to look around", "برای دیدن اطراف بکش")}</span>
            <span>
              {t("Move with joystick or WASD", "با اهرم یا WASD حرکت کن")}
            </span>
          </div>
          <div
            className="buff-stick"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              move(e);
            }}
            onPointerMove={move}
            onLostPointerCapture={(e) => {
              api.stick = [0, 0];
              e.currentTarget.firstChild.style.transform = "";
            }}
          >
            <Move size={48} />
          </div>
        </>
      )}
    </section>
  );
}
