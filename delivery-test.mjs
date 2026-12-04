import { chromium } from "playwright";
import assert from "node:assert/strict";
import { inside, cafe } from "./zone.js";
import { recipeId, drink, fromId } from "./recipe.js";
assert.ok(inside(cafe) && inside([38.062592, 46.361247]));
for (let p of [
  [38.0466, 46.364],
  [38.08, 46.3],
  [35.69, 51.38],
  null,
  [NaN, 46],
])
  assert.equal(inside(p), false);
for (let shots of [1, 2])
  for (let iced of [false, true])
    for (let syrup of ["none", "vanilla", "caramel"])
      for (let milk of ["none", "dairy", "oat"]) {
        const r = { shots, iced, milk, syrup };
        assert.deepEqual(fromId(recipeId(r)), r);
        assert.ok(drink(r, (x) => x).price > 0);
      }
const b = await chromium.launch({ channel: "chrome" });
const url = process.argv[2] || "http://localhost:4196/indo-buffet/";
try {
  for (const en of [false, true]) {
    const p = await b.newPage({
      viewport: { width: en ? 360 : 390, height: 844 },
      reducedMotion: "reduce",
      geolocation: { latitude: 35.68, longitude: 51.38 },
      permissions: ["geolocation"],
    });
    p.setDefaultTimeout(9000);
    p.on("pageerror", (e) => console.error(e));
    const loc = (x) => p.locator(x).first(),
      click = (x) => loc(x).click(),
      next = () => click(".advance .dark"),
      data = () =>
        p.evaluate(() => JSON.parse(localStorage.getItem("indo.demo.v1")));
    await p.goto(url + "#menu");
    if (en) await click(".headtools button");
    await click(".cost button");
    await click(".bag");
    await next();
    await click(".choice+.choice");
    await loc(".streetmap").waitFor();
    await loc(".orderbody label input").fill("sample street");
    await p.locator(".orderbody input").last().fill("unit 1");
    assert.ok(await loc(".advance .dark").isDisabled());
    await click(".mapbox .link");
    await loc(".mapbox .bad").waitFor();
    assert.ok(await loc(".advance .dark").isDisabled());
    await loc(".streetmap").click({ position: { x: 18, y: 18 } });
    await loc(".mapbox .bad").waitFor();
    await click(".mapbox .link+.link");
    await loc(".mapbox .ok").waitFor();
    await loc(".mapwrap").evaluate((e) =>
      e.scrollIntoView({ block: "center" }),
    );
    await p.waitForTimeout(300);
    await p.screenshot({ path: "/tmp/indo-zone" + en + ".png" });
    await loc("input[type=search]").fill(en ? "Karim Khan" : "کریم خان");
    await click(".matches button");
    await loc(".mapbox .ok").waitFor();
    await next();
    await loc("input").fill("Demo");
    await loc('input[placeholder="INDO10"]').fill("wrong");
    assert.ok(await loc(".advance .dark").isDisabled());
    await loc('input[placeholder="INDO10"]').fill("indo10");
    await click(".choice+.choice");
    await next();
    await p.screenshot({ path: "/tmp/indo-review" + en + ".png" });
    await click(".steps button:nth-child(2)");
    await loc(".chosen-pin").waitFor();
    await next();
    await next();
    await next();
    let o = (await data()).orders[0];
    assert.equal(o.total, 147.5);
    assert.ok(o.delivery && o.payment === "online");
    assert.ok(!o.pin && !o.address && !o.unit);
    await click(".tracking+.full");
    await click(".tracking+.full");
    await loc(".history").waitFor();
    await click(".history .actions button");
    await next();
    assert.equal(await loc(".choice").getAttribute("aria-pressed"), "true");
    await p.close();
  }
  console.log(
    "Delivery, outside GPS, validation, promo, time, tracking, receipt, privacy and reorder passed in FA and EN",
  );
} finally {
  await b.close();
}
