import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export function product(id) {
  const root = new T.Group(),
    groups = new Map();
  let seed = 77;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const material = (color, opts = {}) =>
    new T.MeshStandardMaterial({ color, ...opts });
  function put(geom, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
    geom.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
    if (!groups.has(mat)) groups.set(mat, []);
    groups.get(mat).push(geom.index ? geom.toNonIndexed() : geom);
  }
  function tex(w, h, paint) {
    let c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    paint(c.getContext("2d"));
    let m = new T.CanvasTexture(c);
    m.colorSpace = T.SRGBColorSpace;
    m.anisotropy = 4;
    return m;
  }
  function noise(ctx, w, h, strength) {
    let d = ctx.getImageData(0, 0, w, h);
    for (let k = 0; k < d.data.length; k += 4) {
      let n = (rand() - 0.5) * strength;
      for (let a = 0; a < 3; a++) d.data[k + a] += n;
    }
    ctx.putImageData(d, 0, 0);
  }
  const cyl = (rt, rb, h, y, m) =>
    put(new T.CylinderGeometry(rt, rb, h, 64, 1, false, Math.PI), m, 0, y, 0);
  const ring = (r, t, y, m) =>
    put(new T.TorusGeometry(r, t, 8, 64), m, 0, y, 0, Math.PI / 2);
  const box = (w, h, d, r, m, ...args) =>
    put(new RoundedBoxGeometry(w, h, d, 2, r), m, ...args);
  if (id < 4) {
    const cold = id >= 2;
    const map = tex(1024, 480, (c) => {
      c.fillStyle = ["#ee5318", "#fff2cf", "#f8d9ae", "#cdda75"][id];
      c.fillRect(0, 0, 1024, 480);
      if (cold) {
        let dark = id === 2 ? "#8c3c0d" : "#536d0c";
        for (let i = 0; i < 70; i++) {
          let x = rand() * 1024,
            y = rand() ** 2 * 250;
          let grad = c.createRadialGradient(x, y, 0, x, y, 110);
          grad.addColorStop(0, dark + "90");
          grad.addColorStop(1, dark + "00");
          c.fillStyle = grad;
          c.fillRect(0, 0, 1024, 480);
        }
        for (let i = 0; i < 170; i++) {
          let x = rand() * 1024,
            y = rand() * 480,
            r = rand() * 4 + 1;
          c.fillStyle = "#431f1025";
          c.beginPath();
          c.arc(x, y, r, 0, 7);
          c.fill();
          c.fillStyle = "#ffffff90";
          c.fillRect(x, y + r - 1, r * 0.7, 1.5);
        }
      }
      noise(c, 1024, 480, 10);
      for (let x of [0, 512, 1024]) {
        c.save();
        c.translate(x - 60, 120);
        c.scale(0.5, 0.5);
        c.fillStyle = c.strokeStyle = [
          "#fff8de",
          "#e64714",
          "#b8310b",
          "#1e2313",
        ][id];
        c.lineWidth = 28;
        c.beginPath();
        c.ellipse(120, 116, 106, 102, 0, 0, Math.PI * 2);
        c.stroke();
        c.stroke(new Path2D("M19 279V222A101 101 0 0 1 221 222V279Z"));
        c.font = "900 135px Arial";
        c.textAlign = "left";
        c.fillText("IND", -35, 430);
        c.fillText("O", 170, 430);
        c.restore();
      }
    });
    let body = material("white", { map, roughness: cold ? 0.25 : 0.65 });
    let lid = material(id === 0 ? "#f7f4ed" : "#221f1c", { roughness: 0.35 });
    cyl(0.143, 0.105, 0.36, 0.18, body);
    if (!cold) {
      cyl(0.151, 0.153, 0.018, 0.36, lid);
      ring(0.15, 0.004, 0.354, lid);
      cyl(0.132, 0.14, 0.034, 0.383, lid);
      ring(0.124, 0.008, 0.4, lid);
      ring(0.085, 0.002, 0.4, lid);
      box(0.065, 0.017, 0.031, 0.008, lid, 0, 0.405, 0.11);
      box(0.038, 0.003, 0.011, 0.001, material("#302822"), 0, 0.414, 0.11);
    } else {
      let liquid = material(id === 2 ? "#a25825" : "#7e992e", {
        roughness: 0.18,
      });
      cyl(0.141, 0.141, 0.003, 0.36, liquid);
      let ice = material(id === 2 ? "#f7c791" : "#d2e791", {
        roughness: 0.12,
        transparent: true,
        opacity: 0.72,
      });
      for (let i = 0; i < 7; i++)
        box(
          0.065,
          0.053,
          0.06,
          0.011,
          ice,
          i === 6 ? 0 : 0.084 * Math.cos(i * 1.047),
          0.357,
          i === 6 ? 0 : 0.084 * Math.sin(i * 1.047),
          rand() * 0.4,
          rand(),
        );
      let clear = material("#fffaee", {
        transparent: true,
        opacity: 0.26,
        roughness: 0.14,
        depthWrite: false,
      });
      cyl(0.142, 0.15, 0.042, 0.38, clear);
      ring(0.147, 0.006, 0.362, clear);
      ring(0.14, 0.004, 0.4, clear);
      ring(0.106, 0.003, 0.013, clear);
    }
  } else {
    const bread = tex(512, 512, (c) => {
      c.fillStyle = id === 4 ? "#d88d42" : "#f3c47a";
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 2900; i++) {
        c.fillStyle = rand() > 0.4 ? "#85390925" : "#fff3b94b";
        c.beginPath();
        c.arc(rand() * 512, rand() * 512, rand() ** 3 * 11, 0, 7);
        c.fill();
      }
      noise(c, 512, 512, 43);
    });
    let baked = material("white", {
      map: bread,
      bumpMap: bread,
      bumpScale: 0.002,
    });
    if (id === 4) {
      let g = new T.SphereGeometry(1, 64, 24),
        v = g.attributes.position;
      for (let i = 0; i < v.count; i++) {
        let x = v.getX(i),
          y = v.getY(i),
          z = v.getZ(i),
          f = 1 + 0.018 * Math.sin(19 * x + 7 * z) + 0.015 * Math.sin(z * 31);
        v.setXYZ(
          i,
          x * f * 0.206,
          Math.max(0, 0.029 + 0.054 * y + (f - 1) * 0.18),
          z * f * 0.206,
        );
      }
      g.computeVertexNormals();
      put(g, baked, 0, 0, 0);
      let chips = [material("#492516"), material("#68361e")];
      for (let i = 0; i < 32; i++) {
        let a = i * 2.4,
          r = 0.185 * Math.sqrt((i + 0.3) / 32),
          s = 0.013 + rand() * 0.028;
        box(
          s,
          s * 0.56,
          s * 0.82,
          0.003,
          chips[i % 2],
          Math.cos(a) * r,
          0.028 + 0.053 * Math.sqrt(1 - (r / 0.206) ** 2),
          Math.sin(a) * r,
          rand() * 0.5,
          a,
          rand() * 0.3,
        );
      }
    } else {
      let crust = material("#b76626"),
        cheese = material("#ffae14");
      for (let y of [0.03, 0.105]) {
        box(0.384, 0.06, 0.32, 0.027, crust, 0, y, 0);
        box(0.36, 0.061, 0.296, 0.022, baked, 0, y + 0.001, 0);
      }
      for (let a of [-0.12, 0.08])
        box(0.384, 0.016, 0.31, 0.007, cheese, 0, 0.068, 0, 0, a);
      for (let i = -2; i <= 2; i++)
        box(0.011, 0.003, 0.25, 0.001, crust, 0.056 * i, 0.137, 0, 0, 0.3);
    }
  }
  for (let [m, gs] of groups) {
    let mesh = new T.Mesh(mergeGeometries(gs), m);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
    gs.forEach((g) => g.dispose());
  }
  return root;
}
