import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--disable-webgl"],
});
const url = process.argv[2] || "http://localhost:4196/indo-buffet/";
try {
  const p = await b.newPage({
    viewport: { width: 375, height: 812 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(12000);
  const click = (s) => p.locator(s).first().click();
  const act = () => click(".brew-action");
  const advance = async (fn) => {
    let prev = await p.locator(".brew-panel h1").innerText();
    await fn();
    await p.waitForFunction(
      (title) => document.querySelector(".brew-panel h1")?.innerText !== title,
      prev,
    );
  };
  await p.goto(url + "#buffet");
  await p.locator(".brew-flat").waitFor();
  await p.getByText("گرم", { exact: true }).click();
  await p.getByText("بدون شیر", { exact: true }).click();
  await act();
  async function hold() {
    await p.locator(".brew-action").focus();
    await p.keyboard.down("Space");
    await p.waitForFunction(
      () =>
        Number(
          document.querySelector(".brew-meter")?.getAttribute("aria-valuenow"),
        ) >= 88,
    );
    await p.keyboard.up("Space");
  }
  await advance(hold);
  await advance(hold);
  async function drag(dir) {
    await p.mouse.move(171, 232);
    await p.mouse.down();
    await p.mouse.move(171 + dir * 120, 232, { steps: 12 });
    await p.mouse.up();
  }
  await advance(() => drag(1));
  await advance(hold);
  await advance(act);
  await advance(() => drag(-1));
  assert.equal(await p.locator(".brew-stars .on").count(), 3);
  await act();
  assert.match(await p.locator(".orderbody").innerText(), /اسپرسو/);
  await click(".advance .dark");
  await click(".choice+.choice");
  await p.locator(".streetmap").waitFor();
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await p.context().setOffline(true);
  await p.reload();
  await click(".bag");
  await click(".advance .dark");
  await click(".choice+.choice");
  await click(".mapbox .link+.link");
  await p.locator(".mapbox .ok").waitFor();
  console.log(
    "Hot espresso, 3 stars, keyboard holds, drag, WebGL fallback and offline delivery map passed",
  );
} finally {
  await b.close();
}
