import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const V = T.Vector3,
  { PI, sin, cos } = Math,
  clip = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => clip(x) ** 2 * (3 - 2 * clip(x));
export function barScene(host, lost) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(34, 1, 0.04, 80);
  const renderer = new T.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
  renderer.toneMapping = T.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  scene.background = new T.Color(0xf2e6ce);
  scene.fog = new T.FogExp2(0xffe7cc, 0.026);
  let seed = 879,
    dirty = true;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function map(w, h, draw) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d"), w, h);
    const a = new T.CanvasTexture(c);
    a.colorSpace = T.SRGBColorSpace;
    a.anisotropy = 4;
    return a;
  }
  // A warm floor and large soft boxes give the chrome long white reflections.
  scene.environment = map(512, 256, (g) => {
    const grad = g.createLinearGradient(0, 0, 0, 256);
    ["#b1ac9f", "#847971", "#402519", "#978172", "#cfb9ac"].forEach((c, i) =>
      grad.addColorStop(i / 4, c),
    );
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 256);
    for (const [x, w] of [
      [5, 65],
      [93, 6],
      [195, 45],
      [248, 8],
      [330, 51],
      [410, 8],
      [445, 18],
    ]) {
      g.fillStyle = "#fff";
      g.fillRect(x, 44, w, 116);
    }
  });
  scene.environment.mapping = T.EquirectangularReflectionMapping;
  scene.environmentIntensity = 1.04;
  scene.add(new T.HemisphereLight(0xffece0, 0xffb772, 0.82));
  const sun = new T.DirectionalLight(0xffeedb, 2.25);
  sun.position.set(-8, 11, 8);
  Object.assign(sun.shadow.camera, {
    left: -9,
    right: 9,
    top: 9,
    bottom: -9,
    near: 0.2,
    far: 33,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.bias = -0.00028;
  sun.shadow.normalBias = 0.013;
  scene.add(sun);
  const mat = (color, roughness = 0.46, metalness = 0, o = {}) =>
    new T.MeshStandardMaterial({ color, roughness, metalness, ...o });
  const cream = mat(0xffe8c4),
    ink = mat(0x25211e),
    orange = mat(0xed4913, 0.28, 0.12),
    steel = mat(0xdedcd8, 0.19, 0.89),
    gold = mat(0xc99650, 0.28, 0.55),
    black = mat(0x130f0c);
  const glass = mat(0xdde2e8, 0.08, 0.51, {
    transparent: true,
    opacity: 0.23,
    depthWrite: false,
  });
  const crystal = mat(0xefeae2, 0.11, 0.46, {
    transparent: true,
    opacity: 0.59,
    depthWrite: false,
  });
  const grain = (fill, bright, dark, length, count = 21000) =>
    map(512, 512, (g) => {
      g.fillStyle = fill;
      g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < count; i++) {
        g.fillStyle = rand() > 0.5 ? bright : dark;
        g.fillRect(512 * rand(), 512 * rand(), 3 * rand(), length * rand());
      }
    });
  const beanMat = mat(0x5f2c16, 0.4),
    grinds = mat(0xffffff, 0.91, 0, {
      map: grain("#542511", "#b35629", "#301506", 5, 54000),
    });
  const walnut = mat(0xffffff, 0.37, 0, {
    map: grain("#743314", "#f0954713", "#160e0e20", 70),
  });
  const tilemap = grain("#e6ccb1", "#fff5", "#70452233", 4);
  tilemap.wrapS = tilemap.wrapT = T.RepeatWrapping;
  tilemap.repeat.set(13, 4);
  const stone = mat(0xffffff, 0.44, 0, { map: tilemap });
  function place(o, parent, x = 0, y = 0, z = 0) {
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  }
  const group = (...args) => place(new T.Group(), ...args),
    fixed = group(scene);
  function mesh(parent, geo, m, x, y, z) {
    const o = place(new T.Mesh(geo, m), parent, x, y, z);
    o.receiveShadow = !m.transparent;
    return o;
  }
  const box = (p, m, x, y, z, w, h, d, r = 0) =>
    mesh(
      p,
      r ? new RoundedBoxGeometry(w, h, d, 3, r) : new T.BoxGeometry(w, h, d),
      m,
      x,
      y,
      z,
    );
  const cyl = (p, m, x, y, z, r, h, b = r, open = false) =>
    mesh(p, new T.CylinderGeometry(r, b, h, 48, 1, open), m, x, y, z);
  const disc = (...args) => {
    const o = cyl(...args);
    o.rotation.x = PI / 2;
    return o;
  };
  const ring = (p, m, x, y, z, r, d) => {
    const o = mesh(p, new T.TorusGeometry(r, d, 10, 64), m, x, y, z);
    o.rotation.x = PI / 2;
    return o;
  };
  const lathe = (p, m, x, y, z, points) =>
    mesh(
      p,
      new T.LatheGeometry(
        points.map(([r, h]) => new T.Vector2(r, h)),
        48,
      ),
      m,
      x,
      y,
      z,
    );
  function tube(parent, m, r, points) {
    return mesh(
      parent,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((a) => new V(...a))),
        26,
        r,
        12,
      ),
      m,
    );
  }
  function decal(p, texture, x, y, z, w, h) {
    const m = mat(0xffffff, 0.65, 0, {
      map: texture,
      transparent: true,
      depthWrite: false,
    });
    return mesh(p, new T.PlaneGeometry(w, h), m, x, y, z);
  }
  const mark = (g, x, y, h) => {
    g.save();
    g.translate(x, y);
    g.scale(h / 294, h / 294);
    g.strokeStyle = g.fillStyle;
    g.lineWidth = 28;
    g.beginPath();
    g.ellipse(120, 116, 106, 102, 0, 0, 2 * PI);
    g.stroke();
    g.stroke(new Path2D("M19 279V222A101 101 0 0 1 221 222V279Z"));
    g.restore();
  };
  const word = (g, x, y, s) => {
    g.font = "900 " + s + "px Arial";
    g.fillText("IND", x, y);
    g.fillText("O", x + 1.48 * s, y);
  };
  const logo = map(512, 780, (g) => {
    g.fillStyle = "#fff2db";
    mark(g, 32, 0, 548);
    word(g, 15, 754, 211);
  });
  const aoMat = new T.MeshBasicMaterial({
    map: map(256, 256, (g) => {
      const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      grd.addColorStop(0, "#200d05f0");
      grd.addColorStop(0.55, "#2d120d80");
      grd.addColorStop(1, "#300d0100");
      g.fillStyle = grd;
      g.fillRect(0, 0, 256, 256);
    }),
    transparent: true,
    depthWrite: false,
  });
  const shadow = (p, x, y, z, w, h = w) => {
    const o = mesh(p, new T.PlaneGeometry(w, h), aoMat, x, y + 0.002, z);
    o.rotation.x = -PI / 2;
    o.renderOrder = -1;
    return o;
  };
  // Tiled bar and orange fluted frontage.
  box(fixed, stone, 0, -0.21, 1, 42, 0.42, 13, 0.08);
  box(fixed, orange, 0, -5, 1, 42, 9.3, 12.9);
  for (let i = -55; i <= 55; i++)
    box(fixed, orange, i * 0.34, -4.7, 7.44, 0.285, 8.6, 0.13, 0.04);
  const grout = map(128, 256, (g) => {
    g.fillStyle = "#b48c74";
    g.fillRect(0, 0, 128, 256);
    g.fillStyle = "#efd3b8";
    g.fillRect(2, 2, 124, 252);
    g.strokeStyle = "#fff8da";
    g.strokeRect(4, 4, 121, 249);
  });
  grout.wrapS = grout.wrapT = T.RepeatWrapping;
  grout.repeat.set(58, 13);
  box(fixed, mat(0xffffff, 0.25, 0, { map: grout }), 0, 5, -5, 50, 22, 0.3);
  box(fixed, walnut, 0, 7, -4, 18, 0.3, 1.7, 0.07);
  box(
    fixed,
    mat(0xffefd0, 0.35, 0, { emissive: 0xffad35 }),
    0,
    6.83,
    -3.33,
    17,
    0.035,
    0.12,
  );
  for (let i = 0; i < 9; i++) {
    const x = 1.55 * i - 6;
    cyl(fixed, i % 3 ? cream : orange, x, 8, -4, 0.57, 1.7);
    cyl(fixed, ink, x, 8.91, -4, 0.58, 0.15);
  }
  for (const s of [-1, 1]) {
    const x = s * 8.26;
    box(fixed, cream, x, 3.2, -4.73, 4.5, 5.6, 0.155, 0.06);
    const a = new T.TextureLoader().load(
      s < 0 ? "./8.webp" : "./4.webp",
      () => (dirty = true),
    );
    a.colorSpace = T.SRGBColorSpace;
    mesh(
      fixed,
      new T.PlaneGeometry(4.18, 5.25),
      mat(0xffffff, 0.69, 0, { map: a }),
      x,
      3.2,
      -4.64,
    );
    shadow(fixed, x, 0, 0, 2.8);
    cyl(fixed, cream, x, 0.85, 0, 0.89, 1.7, 0.69);
    cyl(fixed, ink, x, 1.7, 0, 0.8, 0.02);
    const greens = [mat(0x286039), mat(0x6d882c), mat(0x3f6128)];
    for (let i = 0; i < 24; i++) {
      const leaf = mesh(
        fixed,
        new T.SphereGeometry(1, 9, 14),
        greens[i % 3],
        x,
        1.62,
        0,
      );
      leaf.scale.set(0.215, 0.6 + rand() * 1.1, 0.08);
      leaf.rotation.set(0.1 + rand() * 0.62, i * 2.4, 0, "YXZ");
      leaf.translateY(0.97 * leaf.scale.y);
    }
  }
  // Single group espresso machine, with pressure dial and steam valve.
  const gx = 0.65,
    gz = 1.29,
    mx = 1.43;
  shadow(fixed, mx, 0, -0.34, 9, 6.6);
  box(fixed, orange, mx, 2.4, -1.59, 6.35, 4.66, 3.2, 0.35);
  box(fixed, steel, mx, 1.85, -0.025, 5.85, 3.16, 0.145, 0.05);
  box(fixed, ink, mx, 2.98, 0.71, 6, 0.33, 1.78, 0.14);
  box(fixed, orange, mx, 3.87, 0.38, 6.35, 1.72, 2.57, 0.26);
  box(fixed, steel, mx, 4.75, -0.72, 6.01, 0.12, 4.2, 0.045);
  box(fixed, ink, mx, 4.83, -0.72, 5.87, 0.07, 4, 0.029);
  for (let i = 0; i < 6; i++) {
    const x = mx + (i - 2.5) * 0.88;
    for (let j = 0; j < (i % 2 ? 3 : 2); j++) {
      cyl(
        fixed,
        i % 2 ? orange : cream,
        x,
        5.29 + 0.117 * j,
        0.36,
        0.292,
        0.81,
        0.38,
      );
      ring(fixed, cream, x, 4.91 + 0.117 * j, 0.36, 0.387, 0.022);
    }
  }
  box(fixed, orange, mx, 0.34, 0.98, 6.12, 0.55, 2.85, 0.16);
  box(fixed, black, mx, 0.636, 1.11, 5.87, 0.09, 2.26, 0.035);
  for (let i = 0; i < 53; i++)
    box(fixed, steel, mx + (i - 26) * 0.109, 0.683, 1.14, 0.061, 0.033, 2.11);
  box(fixed, steel, mx, 0.681, 2.24, 5.86, 0.037, 0.13, 0.012);
  decal(
    fixed,
    map(1024, 320, (g) => {
      g.fillStyle = "#fff3da";
      mark(g, 14, 5, 308);
      word(g, 315, 269, 294);
    }),
    1.39,
    3.92,
    1.67,
    2.51,
    0.784,
  );
  for (let i = 0; i < 3; i++)
    cyl(
      fixed,
      i === 1 ? black : steel,
      gx,
      2.795 - 0.147 * i,
      gz,
      0.487 - 0.022 * i,
      0.17,
    );
  disc(fixed, steel, -0.75, 3.89, 1.69, 0.586, 0.13);
  const gauge = map(384, 384, (g) => {
    g.fillStyle = "#fff6da";
    g.fillRect(0, 0, 384, 384);
    g.translate(192, 192);
    for (let i = 0; i <= 60; i++) {
      let angle = PI * 0.75 + i * PI * 0.025;
      g.save();
      g.rotate(angle);
      g.fillStyle = i >= 40 && i <= 50 ? "#eb4c10" : "#241813";
      g.fillRect(i % 5 ? 150 : 130, -2, i % 5 ? 18 : 38, i % 5 ? 3 : 7);
      g.restore();
      if (i % 15 === 0) {
        g.fillStyle = "#241813";
        g.textAlign = "center";
        g.font = "bold 35px Arial";
        g.fillText(i / 5, 100 * cos(angle), 100 * sin(angle) + 12);
      }
    }
    g.font = "bold 24px Arial";
    g.fillText("BAR", 0, 121);
  });
  mesh(
    fixed,
    new T.CircleGeometry(0.512, 64),
    mat(0xffffff, 0.4, 0, { map: gauge }),
    -0.75,
    3.89,
    1.758,
  );
  const needle = group(scene, -0.75, 3.89, 1.779);
  box(needle, orange, 0.136, 0, 0, 0.47, 0.028, 0.018);
  disc(needle, ink, 0, 0, 0, 0.064, 0.031);
  disc(fixed, steel, 3.59, 4, 1.78, 0.363, 0.28);
  disc(fixed, ink, 3.59, 4, 2, 0.35, 0.31);
  disc(fixed, walnut, 3.59, 4, 2.15, 0.29, 0.06);
  disc(fixed, steel, 3.59, 3.41, 1.681, 0.086, 0.05);
  disc(
    fixed,
    mat(0xfcc452, 0.2, 0, { emissive: 0xff8521 }),
    3.59,
    3.41,
    1.72,
    0.057,
    0.04,
  );
  tube(fixed, steel, 0.046, [
    [3.59, 2.99, 1.35],
    [3.59, 2.43, 1.54],
    [3.24, 2.02, 1.75],
    [3.24, 1.09, 1.75],
  ]);
  cyl(fixed, ink, 3.24, 1.8, 1.75, 0.078, 0.38);
  cyl(fixed, steel, 3.24, 1.09, 1.75, 0.069, 0.15, 0.054);
  // Grinder and spinning, individually creased beans.
  const bx = -3.69;
  shadow(fixed, bx, 0, 0.05, 4.5, 4.5);
  box(fixed, ink, bx, 0.17, 0.05, 2.39, 0.3, 2.91, 0.12);
  box(fixed, orange, bx, 1.7, -0.57, 2.16, 2.96, 1.66, 0.29);
  cyl(fixed, ink, bx, 3.2, -0.51, 1, 0.17);
  box(fixed, ink, bx, 2.34, 0.49, 1.32, 1.32, 0.65, 0.17);
  decal(fixed, logo, bx, 2.37, 0.819, 0.508, 0.77);
  tube(fixed, steel, 0.211, [
    [bx, 2.05, 0.56],
    [bx, 1.81, 0.83],
    [bx, 1.62, 0.9],
  ]);
  ring(fixed, steel, bx, 1.62, 0.9, 0.211, 0.018);
  cyl(fixed, glass, bx, 4.22, -0.51, 1.15, 1.98, 0.83, true);
  cyl(fixed, ink, bx, 5.25, -0.51, 1.18, 0.14);
  cyl(fixed, walnut, bx, 5.39, -0.51, 0.381, 0.15);
  cyl(fixed, steel, bx, 3.28, -0.51, 0.897, 0.11);
  const beans = group(scene, bx, 3.3, -0.51);
  cyl(beans, beanMat, 0, 0.64, 0, 0.88, 1.23, 0.72);
  const beanGeo = new T.SphereGeometry(1, 12, 9);
  const pos = beanGeo.attributes.position;
  for (let i = 0; i < pos.count; i++)
    if (pos.getZ(i) > 0.1 && Math.abs(pos.getX(i)) < 0.05)
      pos.setZ(i, pos.getZ(i) * 0.6);
  beanGeo.computeVertexNormals();
  const beanBatch = new T.InstancedMesh(beanGeo, beanMat, 492),
    temp = new T.Object3D();
  for (let i = 0; i < 492; i++) {
    const top = i >= 392;
    const y = top ? 1.24 + rand() * 0.088 : Math.floor(i / 39) * 0.126;
    const r = top ? 0.9 * Math.sqrt(rand()) : 0.73 + y * 0.149;
    const ang = (i * 2 * PI) / 39 + y * 4;
    temp.position.set(r * sin(ang), y + 0.04, r * cos(ang));
    temp.scale.set(0.071, 0.103, 0.062);
    temp.rotation.set(rand() * PI, ang, rand() * PI, "YXZ");
    temp.updateMatrix();
    beanBatch.setMatrixAt(i, temp.matrix);
    beanBatch.setColorAt(i, new T.Color().setScalar(0.48 + rand() * 0.78));
  }
  beans.add(beanBatch);
  const grounds = new T.InstancedMesh(
    new T.OctahedronGeometry(0.025),
    grinds,
    210,
  );
  grounds.frustumCulled = false;
  scene.add(grounds);
  // Walnut portafilter and tamper
  const fx = -2.21,
    fz = 4.26;
  shadow(fixed, fx, 0, fz, 3.45, 2.27);
  box(fixed, ink, fx, 0.056, fz, 2.64, 0.112, 1.61, 0.05);
  for (let i = -7; i < 8; i++)
    box(fixed, black, fx, 0.116, fz + i * 0.093, 2.49, 0.012, 0.034);
  const pf = group(scene),
    tamp = group(scene);
  lathe(pf, steel, 0, 0, 0, [
    [0, 0],
    [0.307, 0],
    [0.37, 0.07],
    [0.377, 0.31],
    [0.342, 0.31],
    [0.295, 0.05],
    [0, 0.05],
  ]);
  ring(pf, steel, 0, 0.302, 0, 0.37, 0.026);
  for (const s of [-1, 1])
    box(pf, steel, 0.39 * s, 0.247, 0, 0.136, 0.071, 0.17, 0.012);
  disc(pf, steel, 0, 0.156, 0.512, 0.076, 0.33);
  lathe(pf, walnut, 0, 0.156, 0.62, [
    [0, 0],
    [0.129, 0],
    [0.134, 0.075],
    [0.113, 0.17],
    [0.154, 1.02],
    [0.138, 1.125],
    [0, 1.125],
  ]).rotation.x = PI / 2;
  disc(pf, gold, 0, 0.156, 1.749, 0.126, 0.018);
  disc(pf, steel, 0, 0.156, 0.665, 0.136, 0.037);
  const puck = cyl(pf, grinds, 0, 0.18, 0, 0.325, 0.235, 0.293);
  const mound = mesh(
    pf,
    new T.SphereGeometry(0.313, 36, 24),
    grinds,
    0,
    0.26,
    0,
  );
  cyl(tamp, steel, 0, 0.096, 0, 0.317, 0.192);
  ring(tamp, gold, 0, 0.148, 0, 0.315, 0.008);
  lathe(tamp, walnut, 0, 0.19, 0, [
    [0, 0],
    [0.207, 0],
    [0.21, 0.043],
    [0.141, 0.137],
    [0.121, 0.25],
    [0.145, 0.442],
    [0.245, 0.541],
    [0.26, 0.599],
    [0.226, 0.667],
    [0.169, 0.686],
    [0, 0.686],
  ]);
  decal(tamp, logo, 0, 0.879, 0, 0.147, 0.224).rotation.x = -PI / 2;
  const tampShade = shadow(scene, fx - 0.75, 0.123, fz, 1.1),
    pfShade = shadow(scene, bx, 0.322, 0.9, 1.23);
  const dark = mat(0x50230e, 0.21),
    caramel = mat(0xbb5412, 0.32);
  const foam = mat(0xffffff, 0.56, 0, {
    map: map(512, 512, (g) => {
      const grad = g.createRadialGradient(233, 242, 30, 256, 256, 256);
      grad.addColorStop(0, "#ce7932");
      grad.addColorStop(0.72, "#cb6c20");
      grad.addColorStop(0.94, "#e99f4d");
      grad.addColorStop(1, "#ffde94");
      g.fillStyle = grad;
      g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 3500; i++) {
        const a = rand() * 2 * PI,
          r = i % 2 ? rand() * 250 : 250 - rand() * 31;
        g.fillStyle = i % 3 ? "#63250651" : "#fff2d47f";
        g.beginPath();
        g.arc(256 + r * sin(a), 256 + r * cos(a), rand() ** 3 * 4, 0, PI * 2);
        g.fill();
      }
    }),
  });
  const drip = cyl(scene, caramel, gx, 1.5, gz, 0.035, 1, 0.021);
  function stream(o, bottom, top, flow) {
    o.visible = flow > 0 && top > bottom;
    if (o.visible) {
      o.position.y = (bottom + top) / 2;
      o.scale.set(flow, top - bottom, flow);
    }
  }
  function beaker(p, r, h) {
    cyl(p, glass, 0, h / 2, 0, r, h, r, true).renderOrder = 2;
    ring(p, crystal, 0, h, 0, r, 0.012).renderOrder = 3;
    ring(p, crystal, 0, 0.03, 0, r - 0.01, 0.016);
    cyl(p, glass, 0, 0.027, 0, r, 0.054);
  }
  const shot = group(scene),
    server = group(shot, 0.29, -0.61, 0);
  beaker(server, 0.29, 0.61);
  tube(server, crystal, 0.035, [
    [0.29, 0.48, 0],
    [0.47, 0.477, 0],
    [0.47, 0.24, 0],
    [0.29, 0.17, 0],
  ]);
  for (let i = 0; i < 4; i++)
    box(
      server,
      cream,
      0,
      0.11 + 0.094 * i,
      0.292,
      i % 2 ? 0.145 : 0.093,
      0.011,
      0.004,
    );
  const coffee = cyl(server, dark, 0, 0, 0, 0.278, 1),
    crema = cyl(server, foam, 0, 0, 0, 0.277, 0.025);
  // Cross sections of the tilted server. The liquid surface stays level
  // in world space while the shot drains over the lip.
  const fluidGeo = new T.BufferGeometry(),
    points = new Float32Array(49 * 4 * 3),
    uv = [],
    idx = [];
  fluidGeo.setAttribute("position", new T.BufferAttribute(points, 3));
  for (let i = 0; i < 49; i++)
    uv.push(i / 48, 0, i / 48, 1, i / 48, 1, i / 48, 0);
  fluidGeo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  for (let k = 0; k < 4; k++)
    for (let i = 0; i < 48; i++) {
      const a = i * 4 + k,
        b = i * 4 + ((k + 1) % 4);
      idx.push(a, a + 4, b + 4, a, b + 4, b);
    }
  fluidGeo.setIndex(idx);
  fluidGeo.addGroup(0, 48 * 6, 0);
  fluidGeo.addGroup(48 * 6, 48 * 18, 1);
  const slosh = mesh(server, fluidGeo, [foam, dark]);
  slosh.frustumCulled = false;
  function lean(theta, height) {
    const slope = Math.tan(theta),
      radius = 0.281;
    const peak = Math.min(0.61, 0.058 + height + radius * slope);
    const right = Math.min(radius, (peak - 0.058) / slope - radius);
    for (let i = 0; i < 49; i++) {
      const x = -radius + (radius + right) * ease(i / 48);
      const z = Math.sqrt(Math.max(0, radius * radius - x * x)),
        y = peak - (x + radius) * slope;
      points.set([x, y, z, x, y, -z, x, 0.058, -z, x, 0.058, z], i * 12);
    }
    fluidGeo.attributes.position.needsUpdate = true;
    fluidGeo.computeVertexNormals();
  }
  const shotShade = shadow(scene, gx, 0.702, gz, 0.98);
  function liquid(o, y, h) {
    o.visible = h > 0.0001;
    o.position.y = y + h / 2;
    o.scale.y = Math.max(0.0001, h);
  }

  // Glass and ingredients on an engraved wooden saucer.
  const cx = 1.82,
    cz = 4.89,
    base = 0.119;
  shadow(fixed, cx, 0, cz, 2.58);
  cyl(fixed, walnut, cx, 0.059, cz, 0.891, 0.118, 0.881);
  ring(fixed, gold, cx, 0.099, cz, 0.886, 0.014);
  ring(fixed, walnut, cx, 0.112, cz, 0.855, 0.022);
  shadow(fixed, cx, base, cz, 1.4);
  const cup = group(scene, cx, base, cz);
  beaker(cup, 0.409, 1.17);
  const decalMat = mat(0x9f350b, 0.49, 0, {
    map: logo,
    transparent: true,
    depthWrite: false,
  });
  const brand = mesh(
    cup,
    new T.CylinderGeometry(0.416, 0.416, 0.488, 32, 1, true, -0.389, 0.778),
    decalMat,
    0,
    0.534,
    0,
  );
  brand.renderOrder = 4;
  const milk = mat(0xffede0, 0.33),
    honey = mat(0xa54e13, 0.31);
  const milkLayer = cyl(cup, milk, 0, 0, 0, 0.399, 1),
    sweetLayer = cyl(cup, honey, 0, 0, 0, 0.399, 1);
  const blend = mat(0xffffff, 0.46, 0, {
    map: map(512, 256, (g) => {
      const grad = g.createLinearGradient(0, 0, 0, 250);
      ["#733411", "#99431a", "#bb7337", "#e5a563", "#ffefdd"].forEach((c, i) =>
        grad.addColorStop(i / 4, c),
      );
      g.fillStyle = grad;
      g.fillRect(0, 0, 512, 256);
      for (let i = 0; i < 90; i++) {
        const x = rand() * 512;
        g.strokeStyle = i % 2 ? "#ffeddd18" : "#6e251114";
        g.lineWidth = rand() * 21;
        g.beginPath();
        g.moveTo(x, rand() * 90);
        g.bezierCurveTo(x + 57, 86, x - 44, 152, x + 22, 140 + rand() * 103);
        g.stroke();
      }
    }),
  });
  const shotLayer = cyl(cup, blend, 0, 0, 0, 0.399, 1),
    crown = cyl(cup, foam, 0, 0, 0, 0.399, 0.027);
  const frozen = mat(0xe6efff, 0.07, 0.31, {
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  });
  const cubes = Array.from({ length: 6 }, (_, i) => {
    const a = (i * 2 * PI) / 3 + (i >= 3 ? 1 : 0);
    const cube = box(
      cup,
      frozen,
      0.194 * cos(a),
      0,
      0.194 * sin(a),
      0.25,
      0.252,
      0.25,
      0.041,
    );
    cube.rotation.set(0.1, a, 0.075);
    cube.renderOrder = 1;
    return cube;
  });
  // Pivot at the pouring lip to keep the stream connected to the vessel.
  const pitcher = group(scene),
    jug = group(pitcher, -0.49, -0.97, 0);
  const enamel = mat(0xee551b, 0.256, 0.23);
  lathe(jug, enamel, 0, 0, 0, [
    [0, 0],
    [0.408, 0],
    [0.452, 0.073],
    [0.444, 0.38],
    [0.374, 0.943],
    [0.359, 0.943],
    [0.402, 0.14],
    [0, 0.14],
  ]);
  ring(jug, steel, 0, 0.942, 0, 0.37, 0.014);
  tube(jug, steel, 0.049, [
    [-0.404, 0.815, 0],
    [-0.695, 0.797, 0],
    [-0.697, 0.281, 0],
    [-0.428, 0.188, 0],
  ]);
  const spout = cyl(jug, steel, 0.36, 0.865, 0, 0.095, 0.244, 0.04, true);
  spout.rotation.z = -0.7;
  const jugContents = cyl(jug, milk, 0, 0.78, 0, 0.363, 0.026);
  decal(jug, logo, 0, 0.435, 0.45, 0.258, 0.394);
  const jugShade = shadow(scene, cx - 1.2, 0, cz, 1.66);
  const pour = cyl(scene, milk, cx, 1, cz, 0.046, 1, 0.036);
  const bottle = group(scene);
  lathe(bottle, honey, 0, 0, 0, [
    [0, 0],
    [0.292, 0],
    [0.322, 0.045],
    [0.311, 1.47],
    [0.298, 1.54],
    [0.161, 1.683],
    [0.142, 1.74],
    [0.142, 1.91],
    [0, 1.91],
  ]);
  cyl(bottle, cream, 0, 0.759, 0, 0.326, 1.02);
  const bottleLogo = decal(bottle, logo, 0, 0.759, 0.329, 0.295, 0.45);
  bottleLogo.material.color.setHex(0x8e3209);
  cyl(bottle, ink, 0, 1.875, 0, 0.167, 0.15);
  const pump = group(bottle);
  cyl(pump, ink, 0, 2, 0, 0.073, 0.46);
  box(pump, black, -0.518, 2.259, 0, 1.292, 0.103, 0.165, 0.042);
  cyl(pump, black, -1.098, 2.166, 0, 0.052, 0.16);
  const bottleShade = shadow(scene, cx + 1.231, 0, cz, 1.05);

  // Batch the fixed bar by material. Shadows are baked once when the scene opens.
  const batches = new Map();
  for (const o of [...fixed.children]) {
    if (o.material.transparent) continue;
    o.updateMatrix();
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
    g.applyMatrix4(o.matrix);
    if (!batches.has(o.material)) batches.set(o.material, []);
    batches.get(o.material).push(g);
    fixed.remove(o);
    o.geometry.dispose();
  }
  for (const [m, parts] of batches)
    mesh(fixed, mergeGeometries(parts), m).castShadow = true;
  renderer.shadowMap.needsUpdate = true;
  host.append(renderer.domElement);
  renderer.domElement.addEventListener("webglcontextlost", lost);
  const steamMap = map(200, 300, (g) => {
    const grad = g.createLinearGradient(0, 300, 0, 0);
    grad.addColorStop(0, "#fff0");
    grad.addColorStop(0.25, "#fff9");
    grad.addColorStop(1, "#fff0");
    g.strokeStyle = grad;
    g.lineWidth = 9;
    g.filter = "blur(6px)";
    g.beginPath();
    g.moveTo(112, 300);
    g.bezierCurveTo(-20, 230, 241, 134, 80, 0);
    g.stroke();
  });
  const steam = Array.from({ length: 3 }, (_, i) =>
    mesh(
      cup,
      new T.PlaneGeometry(0.53, 0.995),
      new T.MeshBasicMaterial({
        map: steamMap,
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
      }),
      (i - 1) * 0.162,
      1.65,
      i * 0.034,
    ),
  );
  let first = true,
    framed,
    mobile;
  const frame = () => {
    const rect = host.getBoundingClientRect(),
      panel = host.parentElement
        .querySelector(".brew-panel")
        .getBoundingClientRect();
    const w = rect.width,
      h = rect.height;
    mobile = matchMedia("(max-width:820px) and (orientation:portrait)").matches;
    const left = mobile
      ? 0
      : panel.left < rect.left + w * 0.3
        ? panel.right - rect.left
        : 0;
    const fw = mobile ? w : left ? w - left : panel.left - rect.left;
    const fh = mobile ? panel.top - rect.top : h - 80;
    framed = fw / Math.max(55, fh);
    renderer.setSize(w, h);
    camera.setViewOffset(fw, Math.max(55, fh), -left, 0, w, h);
    dirty = true;
  };
  frame();
  const ro = new ResizeObserver(frame);
  ro.observe(host);
  ro.observe(host.parentElement.querySelector(".brew-panel"));
  const focus = new V();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let prevStage = -1,
    elapsed = 0,
    lastState;
  function render(state, dt) {
    const { stage: s, recipe: r, p, moving } = state;
    if (prevStage !== s) {
      prevStage = s;
      elapsed = 0;
      dirty = true;
      frame();
    }
    elapsed += dt;
    if (!dirty && !moving && state === lastState && elapsed > 2.25) return;
    dirty = false;
    lastState = state;
    const grind = s === 1 ? p : s > 1 ? 1 : 0,
      tamped = s === 2 ? ease((p - 0.4) / 0.54) : s > 2 ? 1 : 0;
    const second = r.shots === 2,
      hasMilk = r.milk !== "none",
      sweet = r.syrup !== "none";
    const k = first || reduced.matches ? 1 : 1 - Math.exp(-dt * 8);
    first = false;
    function move(o, x, y, z, ry = 0, rz = 0) {
      o.position.lerp(new V(x, y, z), k);
      o.rotation.y += (ry - o.rotation.y) * k;
      o.rotation.z += (rz - o.rotation.z) * k;
    }
    beans.rotation.y = grind * 0.75;
    beans.scale.y = 1 - grind * 0.137;
    grounds.visible = s === 1 && moving && p < 1;
    if (grounds.visible) {
      for (let i = 0; i < grounds.count; i++) {
        const t = (p * 11 + i * 0.054) % 1,
          w = 0.143 * Math.sin(i * 3.211);
        temp.position.set(
          bx + cos(i) * w,
          1.62 - t * t * 1.14,
          0.917 + sin(i) * w,
        );
        temp.scale.setScalar(0.29 + (i % 5) * 0.147);
        temp.updateMatrix();
        grounds.setMatrixAt(i, temp.matrix);
      }
      grounds.instanceMatrix.needsUpdate = true;
    }
    if (s < 2) move(pf, bx, 0.322, 0.926, 0.841);
    else if (s === 2) move(pf, fx, 0.124, fz, 1.012);
    else
      move(
        pf,
        gx,
        1.81 + 0.32 * (s === 3 ? ease(p * 2) : 1),
        gz,
        -0.93 * (s === 3 ? 1 - ease((p - 0.22) / 0.78) : 0),
      );
    pfShade.visible = s < 3;
    pfShade.position.copy(pf.position);
    pfShade.position.y += 0.003;
    const h = grind * (second ? 0.225 : 0.174) - 0.038 * tamped;
    puck.visible = mound.visible = h > 0;
    puck.scale.y = Math.max(0.0001, h / 0.235);
    puck.position.y = 0.063 + h / 2;
    mound.scale.y = 0.24 * grind * (1 - tamped) + 0.006;
    mound.position.y = 0.063 + h;
    if (s === 2) move(tamp, fx, 0.19 + h + 0.26 * (1 - ease(p / 0.67)), fz);
    else move(tamp, fx - 0.8, 0.123, fz);
    tampShade.visible = s !== 2;
    const brewed = s === 4 ? p : s > 4 ? 1 : 0;
    const fill = s === 8 ? ease((p - 0.2) / 0.78) : s === 9 || s === 0 ? 1 : 0;
    const shotH = (second ? 0.456 : 0.231) * brewed * (1 - fill);
    liquid(coffee, 0.058, shotH);
    crema.visible = coffee.visible;
    crema.position.y = shotH + 0.064;
    const pulse = 0.9 + 0.07 * sin(elapsed * 33) + 0.037 * sin(elapsed * 57);
    stream(drip, 0.76 + shotH, 2.133, s === 4 && moving && p < 1 ? pulse : 0);
    const pressure = s === 4 && moving ? 0.75 * ease(p * 9) : 0;
    needle.rotation.z +=
      (-PI * (0.75 + pressure * 1.5) - needle.rotation.z) * k;

    const ys = hasMilk ? 1 : r.iced ? 0.81 : 0.52,
      xs = hasMilk ? 1 : r.iced ? 0.91 : 0.76;
    cup.scale.set(xs, ys, xs);
    cup.visible = s === 0 || s > 4;
    const lip = 1.17 * ys + base;
    const milkP = hasMilk
      ? s === 7
        ? ease((p - 0.22) / 0.75)
        : s > 7 || s === 0
          ? 1
          : 0
      : 0;
    const sweetP = sweet
      ? s === 6
        ? ease((p - 0.13) / 0.76)
        : s > 6 || s === 0
          ? 1
          : 0
      : 0;
    milk.color.setHex(r.milk === "oat" ? 0xf3ce94 : 0xfff3dd);
    enamel.color.setHex(r.milk === "oat" ? 0x7c8225 : 0xe84e19);
    honey.color.setHex(r.syrup === "vanilla" ? 0xe9b645 : 0x984310);
    const sh = 0.054 * sweetP,
      mh = (second ? 0.644 : 0.73) * milkP;
    const ch =
      (hasMilk
        ? second
          ? 0.27
          : 0.184
        : second
          ? 0.823
          : r.iced
            ? 0.68
            : 0.522) * fill;
    const bleed = hasMilk ? 0.203 * fill : 0,
      top = 0.055 + sh + mh + ch;
    liquid(sweetLayer, 0.055, sh);
    liquid(milkLayer, 0.055 + sh, mh - bleed);
    liquid(shotLayer, 0.055 + sh + mh - bleed, ch + bleed);
    shotLayer.material = hasMilk ? blend : dark;
    crown.visible = fill > 0;
    crown.position.y = top;
    brand.material.color.setHex(hasMilk || fill === 0 ? 0xd8420d : 0xfff1cf);
    brand.scale.y = xs / ys;
    for (let i = 0; i < 6; i++) {
      const o = cubes[i],
        drop = s === 5 ? clip(p * 2.8 - i * 0.34) : 1;
      o.visible = r.iced && (s === 0 || (s >= 5 && drop > 0));
      o.position.y =
        Math.max(
          0.2 + (i >= 3 ? 0.244 : 0),
          top - (i < 3 ? 0.287 : 0.041) + sin(i) * 0.022,
        ) +
        (1 - drop * drop) * 1.41;
      o.rotation.z = 0.08 + (1 - drop) * 1.37;
    }
    steam.forEach((o, i) => {
      o.visible = (s === 0 || s === 9) && !r.iced;
      o.scale.x =
        1 + (reduced.matches ? 0 : 0.28 * sin(elapsed * 2.2 + i * 2.23));
    });
    shot.visible = s > 2 && s < 9;
    shotShade.visible = shot.visible && s !== 8;
    slosh.visible = s === 8 && fill < 1;
    if (s === 8) {
      const full = second ? 0.456 : 0.231;
      const contact = Math.atan((0.61 - 0.058 - full) / 0.281);
      const tilt = contact * ease(p / 0.2) + (1.555 - contact) * fill;
      move(shot, cx + 0.127, lip + 0.74 - 0.26 * ease(p / 0.48), cz);
      shot.rotation.z = tilt;
      lean(tilt, full);
      coffee.visible = crema.visible = false;
    } else move(shot, gx - 0.29, 0.702 + 0.61, gz);
    bottle.visible = bottleShade.visible = s === 6 && sweet;
    bottle.position.set(cx + 1.231, 0, cz);
    pump.position.y = -0.187 * ease(p / 0.9);
    pitcher.visible = s === 7;
    jugShade.visible = false;
    if (s === 7) {
      const tilt = ease(p / 0.24);
      move(
        pitcher,
        cx - 0.16,
        lip + 0.392,
        cz,
        0,
        -0.44 - 0.73 * tilt - milkP * 0.418,
      );
      jugContents.position.y = 0.775 - 0.32 * milkP;
    } else move(pitcher, cx - 0.87, 1.04, cz);
    pour.material = s === 6 ? honey : s === 7 ? milk : caramel;
    pour.position.x =
      s === 6 ? cx + 0.133 : s === 7 ? pitcher.position.x : shot.position.x;
    const pourP = s === 6 ? sweetP : s === 7 ? milkP : s === 8 ? fill : 0;
    stream(
      pour,
      base + ys * top,
      s === 6
        ? 2.107 + pump.position.y
        : s === 7
          ? pitcher.position.y + 0.065
          : shot.position.y + 0.009,
      pourP > 0 && pourP < 1 && moving ? pulse * (s === 6 ? 0.54 : 1) : 0,
    );

    // Each station defines a subject, a safe frame in world units, and two lens angles.
    const aims = [
      [0, 2.15, 0.65, 10.9, 9.85, 0.18, 0.195],
      [bx, 2.46, 0.3, 3.85, 6.89, 0.237, 0.192],
      [fx + 0.28, 0.796, fz, 2.94, 2.51, 0.38, 0.42],
      [gx, 2.46, gz, 3.77, 4.27, 0.46, 0.078],
      [gx, 1.656, gz, 2.53, 2.63, 0.79, 0.14],
      [cx, 1.027, cz, 1.85, 2.59, 0.165, 0.49],
      [cx + 0.43, 1.128, cz, 2.91, 2.93, -0.169, 0.297],
      [cx - 0.412, 1.287, cz, 2.7, 3.19, 0.155, 0.268],
      [cx + 0.286, lip * 0.58 + 0.371, cz, 2.17, lip + 1.616, -0.182, 0.293],
      [cx, lip * 0.48, cz, 1.49, lip + 0.76, 0.138, 0.324],
    ];
    const [x, y, z, w, hh, yaw, tilt] = aims[s];
    const center = new V(x, y, z),
      dist = Math.max(w / framed, hh) / 0.61146;
    const goal = new V(sin(yaw) * cos(tilt), sin(tilt), cos(yaw) * cos(tilt))
      .multiplyScalar(dist)
      .add(center);
    focus.lerp(center, k);
    camera.position.lerp(goal, k);
    camera.lookAt(focus);
    if (camera.position.distanceTo(goal) > 0.001) dirty = true;
    renderer.render(scene, camera);
  }
  function close() {
    ro.disconnect();
    renderer.domElement.removeEventListener("webglcontextlost", lost);
    const materials = new Set([blend]);
    const textures = new Set([scene.environment]);
    scene.traverse((o) => {
      o.geometry?.dispose();
      for (const m of [o.material].flat()) if (m) materials.add(m);
      if (o.isInstancedMesh) o.dispose();
    });
    for (const m of materials) {
      if (m.map) textures.add(m.map);
      m.dispose();
    }
    for (const t of textures) t.dispose();
    sun.shadow.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
  }
  return { render, close, frame };
}
