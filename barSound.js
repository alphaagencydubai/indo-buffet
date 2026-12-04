import { useEffect, useSyncExternalStore } from "react";
let ctx,
  master,
  noise,
  enabled = false;
const callbacks = new Set();
const listen = (fn) => {
  callbacks.add(fn);
  return () => callbacks.delete(fn);
};
export const useSoundSetting = () =>
  useSyncExternalStore(listen, () => enabled);
function set(v) {
  enabled = v;
  master?.gain.setTargetAtTime(v ? 0.35 : 0, ctx.currentTime, 0.014);
  callbacks.forEach((fn) => fn());
}
export function toggleBarSound() {
  if (enabled) {
    set(false);
    return;
  }
  try {
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    ctx.resume().catch(() => set(false));
    set(true);
    pulse(600, 0.1, 0.09);
  } catch {
    set(false);
  }
}
function pulse(freq, duration, volume, delay = 0, end = freq) {
  const time = ctx.currentTime + delay,
    gain = ctx.createGain(),
    osc = ctx.createOscillator();
  osc.frequency.setValueAtTime(freq, time);
  osc.frequency.exponentialRampToValueAtTime(end, time + duration);
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.linearRampToValueAtTime(volume, time + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
  osc.connect(gain);
  gain.connect(master);
  osc.start(time);
  osc.stop(time + duration + 0.01);
}
function movement(stage) {
  const group = ctx.createGain(),
    nodes = [];
  group.gain.value = 0;
  group.gain.setTargetAtTime(1, ctx.currentTime, 0.06);
  group.connect(master);
  function layer(source, level, hz) {
    const filter = ctx.createBiquadFilter(),
      v = ctx.createGain();
    filter.type = "lowpass";
    filter.frequency.value = hz;
    v.gain.value = level;
    source.connect(filter);
    filter.connect(v);
    v.connect(group);
    nodes.push(source);
    source.start();
  }
  function hum(f, level) {
    const o = ctx.createOscillator();
    o.type = "sawtooth";
    o.frequency.value = f;
    layer(o, level, 850);
  }
  function rush(v, hz) {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    layer(src, v, hz);
  }
  let timer;
  if (stage === 1) {
    hum(137, 0.05);
    hum(142, 0.035);
    rush(0.24, 2600);
  }
  if (stage === 2 || stage === 3) {
    rush(0.1, 570);
  }
  if (stage === 4) {
    hum(68, 0.05);
    hum(71, 0.03);
    rush(0.105, 2900);
  }
  if (stage === 5) {
    const clink = () => {
      let f = 1200 + Math.random() * 900;
      pulse(f, 0.35, 0.1);
      pulse(f * 1.6, 0.18, 0.04, 0.015);
    };
    clink();
    timer = setInterval(clink, 220);
  }
  if ([4, 6, 7, 8].includes(stage)) {
    rush(0.09, 1600);
    timer = setInterval(
      () => {
        const f = 260 + Math.random() * 310;
        pulse(f, 0.078, 0.05, 0, f * 2);
      },
      stage === 4 ? 108 : 65,
    );
  }
  return () => {
    clearInterval(timer);
    group.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
    for (const s of nodes) s.stop(ctx.currentTime + 0.12);
    setTimeout(() => group.disconnect(), 180);
  };
}
export function useBarSound(ui) {
  const on = useSoundSetting(),
    stage = ui.stage,
    done = ui.mode === "done",
    moving = ui.moving && ui.p > 0.01;
  useEffect(() => {
    if (!on || !moving) return;
    let stop;
    const host = document.querySelector(".brew-panel");
    function reconcile() {
      if (
        document.hidden ||
        host?.closest("[inert]") ||
        document.querySelector("dialog[open]")
      ) {
        stop?.();
        stop = null;
      } else if (!stop) stop = movement(stage);
    }
    reconcile();
    const observer = new MutationObserver(reconcile);
    observer.observe(document.body, {
      subtree: true,
      attributes: true,
      attributeFilter: ["inert", "open"],
    });
    document.addEventListener("visibilitychange", reconcile);
    return () => {
      stop?.();
      observer.disconnect();
      document.removeEventListener("visibilitychange", reconcile);
    };
  }, [on, stage, moving]);
  useEffect(() => {
    if (!on) return;
    if (done && [2, 3].includes(stage)) {
      pulse(230, 0.2, 0.26, 0, 70);
      pulse(860, 0.15, 0.08);
    }
    if (stage === 9 || (done && ui.stars[stage])) {
      (stage === 9 ? [523, 659, 784] : [659, 988]).forEach((f, i) =>
        pulse(f, 0.45, 0.1, 0.08 + i * 0.105),
      );
    }
  }, [stage, done, on]);
}
