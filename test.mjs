import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const p = await b.newPage({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
});
const url = process.argv[2] || "http://localhost:4196/indo-buffet/";
p.on("pageerror", (e) => console.error(e));
p.on("console", (m) => {
  if (m.type() === "error") console.log(m.text());
});
p.setDefaultTimeout(9500);
const L = (x) => p.locator(x).first(),
  click = (x) => L(x).click(),
  txt = (x) => p.getByText(x, { exact: true }).last().click(),
  wait = (ms) => p.waitForTimeout(ms),
  shot = async (x) => {
    await wait(650);
    await p.screenshot({ path: "/tmp/indo-" + x + ".jpg" });
  };
try {
  await p.goto(url);
  await L("#load").waitFor({ state: "hidden" });
  await shot("fa");
  await click(".headtools button");
  await shot("en");
  await p.setViewportSize({ width: 1440, height: 900 });
  await shot("wide");
  await p.setViewportSize({ width: 390, height: 844 });
  await p.evaluate(() => scrollTo(0, 650));
  await L("nav.small").waitFor();
  await p.evaluate(() => scrollTo(0, 0));
  await L("nav:not(.small)").waitFor();
  await click(".trigger");
  await shot("nav");
  await txt("Coffee bar");
  await L("canvas").waitFor();
  await shot("buffet");
  await click(".soundToggle");
  await txt("Oat");
  await click(".brew-action");
  await txt("Double");
  for (let i = 0; i < 8; i++) {
    if (i === 5) await txt("Caramel");
    const previous = await L(".brew-panel h1").innerText();
    await click(".brew-action");
    if (i === 3 || i === 6) await shot("stage" + i);
    await p.waitForFunction(
      (title) => document.querySelector(".brew-panel h1")?.innerText !== title,
      previous,
      { timeout: 25000 },
    );
  }
  await shot("drink");
  await txt("Add to bag");
  assert.equal(await L(".bag strong").innerText(), "1");
  assert.match(await L(".orderbody").innerText(), /Oat milk/);
  await click(".advance .dark");
  await click(".advance .dark");
  await L(".orderbody input").fill("Demo");
  await click(".advance .dark");
  await txt("Place demo order");
  await txt("Skip demo timer");
  await txt("Mark as collected");
  await txt("Rate order");
  await L("input[name=review]").fill("Test");
  await txt("Save on device");
  await txt("Customer record · CRM demo");
  await txt("Mark reviewed");
  await click(".close");
  await click(".trigger");
  await txt("Menu");
  await shot("menu");
  await click(".heart");
  await click(".cost button");
  await p.reload();
  await L(".liked").waitFor();
  assert.equal(await L(".bag strong").innerText(), "1");
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await p.context().setOffline(true);
  await p.reload();
  await L(".liked").waitFor();
  await click(".trigger");
  await txt("Coffee bar");
  await L("canvas").waitFor();
  console.log("Passed bag, order, CRM, nav, reload and offline scene", url);
} finally {
  await b.close();
}
