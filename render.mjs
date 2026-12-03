import { chromium } from "playwright";
import sharp from "sharp";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const p = await b.newPage();
await p.goto("http://localhost:5186");
const images = await p.evaluate(async () => {
  let { product } = await import("/models.js"),
    T = await import("/node_modules/.vite/deps/three.js");
  const r = new T.WebGLRenderer({ alpha: true, antialias: true });
  r.setSize(640, 640);
  let sc = new T.Scene(),
    d = new T.DirectionalLight(0xffefda, 2.25);
  d.position.set(3, 4, 3);
  sc.add(d, new T.HemisphereLight(0xffffff, 0xffdec4, 1.84));
  let rim = new T.DirectionalLight(0xffffff, 2.6);
  rim.position.set(-4, 3, -3);
  sc.add(rim);
  return Array.from({ length: 6 }, (_, i) => {
    let m = product(i),
      cam = new T.OrthographicCamera(-0.28, 0.28, 0.28, -0.28, 0.01, 10);
    cam.position.set(i === 5 ? 0.65 : 0.1, i < 4 ? 0.58 : 1.4, 1.6);
    cam.lookAt(0, i < 4 ? 0.21 : 0.055, 0);
    sc.add(m);
    r.render(sc, cam);
    sc.remove(m);
    return r.domElement.toDataURL();
  });
});
for (let [i, data] of images.entries())
  await sharp(Buffer.from(data.split(",")[1], "base64"))
    .webp({ quality: 90 })
    .toFile("public/p" + i + ".webp");
await b.close();
