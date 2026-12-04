import React, { useState, useRef, useEffect } from "react";
import {
  ArrowRight,
  ChevronLeft,
  Coffee,
  Snowflake,
  Flame,
  Plus,
  Star,
  Check,
  RotateCcw,
  Play,
} from "lucide-react";
import { barScene } from "./coffeeScene";
import { useBarSound } from "./barSound";
import { drink } from "./recipe";
import "./buffet.css";

const initial = {
  recipe: { shots: 1, iced: true, milk: "dairy", syrup: "none" },
  stage: 0,
  p: 0,
  mode: null,
  stars: {},
};
function steps(r) {
  return [
    0,
    1,
    2,
    3,
    4,
    ...(r.iced ? [5] : []),
    6,
    ...(r.milk === "none" ? [] : [7]),
    8,
    9,
  ];
}
const scored = [1, 2, 4];
export default function Buffet({ t, price, addRecipe }) {
  const host = useRef(null),
    renderer = useRef(null),
    gesture = useRef(null);
  const [ui, setUi] = useState(initial),
    state = useRef(ui);
  const [flat, fallback] = useState(false);
  useBarSound(ui);
  const { stage: s, recipe: r, p, stars, mode } = ui;
  const n = (v) => Math.round(v).toLocaleString(t("en", "fa"));
  const item = drink(r, t),
    order = steps(r);
  function update(fields) {
    const next = { ...state.current, ...fields };
    next.moving =
      next.mode === "drag"
        ? gesture.current?.target > next.p
        : !!next.mode && next.mode !== "done";
    state.current = next;
    setUi(next);
  }
  function navigate(to) {
    gesture.current = null;
    const retained = { ...state.current.stars };
    for (let k of scored) if (k >= to) delete retained[k];
    update({ stage: to, mode: null, p: 0, stars: retained });
  }
  function advance() {
    const now = state.current;
    const path = steps(now.recipe);
    navigate(path[path.indexOf(now.stage) + 1]);
  }
  function finish(star) {
    const now = state.current;
    update({
      p: 1,
      mode: "done",
      stars: { ...now.stars, [now.stage]: star },
      linger: star ? 0.85 : 0.435,
    });
  }
  function cancel() {
    gesture.current = null;
    if (state.current.mode && state.current.mode !== "done")
      update({ mode: null });
  }
  useEffect(() => {
    const fail = () => {
      renderer.current?.close();
      renderer.current = null;
      fallback(true);
    };
    try {
      renderer.current = barScene(host.current, fail);
    } catch (error) {
      console.warn(error);
      fail();
    }
    let frame,
      last = performance.now();
    function run(time) {
      frame = requestAnimationFrame(run);
      const dt = Math.max(0, Math.min((time - last) * 0.001, 0.08));
      last = time;
      if (
        document.hidden ||
        host.current.closest("[inert]") ||
        document.querySelector("dialog[open]")
      ) {
        if (gesture.current) cancel();
        return;
      }
      const cur = state.current;
      if (cur.mode === "done") {
        if (cur.linger <= dt) advance();
        else update({ linger: cur.linger - dt });
      } else if (cur.moving) {
        const seconds = [0, 2.9, 2.15, 0.84, 3.38, 1.35, 1.12, 1.96, 1.84][
          cur.stage
        ];
        const dose =
          [1, 4].includes(cur.stage) && cur.recipe.shots === 2 ? 1.28 : 1;
        const target =
          cur.mode === "drag" ? gesture.current?.target || cur.p : 1;
        const value = Math.min(cur.p + dt / (seconds * dose), target);
        if (value >= 1) finish(false);
        else if (value !== cur.p) update({ p: value });
      }
      try {
        renderer.current?.render(state.current, dt);
      } catch (error) {
        console.warn(error);
        fail();
      }
    }
    run(last);
    window.addEventListener("blur", cancel);
    return () => {
      window.removeEventListener("blur", cancel);
      cancelAnimationFrame(frame);
      renderer.current?.close();
      renderer.current = null;
    };
  }, []);
  useEffect(() => {
    renderer.current?.frame();
  }, [t("en", "fa")]);

  const timed = scored.includes(s),
    skip = s === 6 && r.syrup === "none";
  const useTool = s > 0 && s < 9 && !skip;
  function press(id, where, x = 0, y = 0) {
    if (!useTool || gesture.current || state.current.mode) return false;
    const drag = where === "scene" && !timed;
    gesture.current = {
      id,
      x,
      y,
      started: performance.now(),
      drag,
      at: p,
      target: p,
    };
    if (!drag) update({ mode: "held" });
    return true;
  }
  function release(id) {
    const g = gesture.current;
    if (!g || g.id !== id) return;
    gesture.current = null;
    if (state.current.mode === "done") return;
    if (timed && state.current.p >= 0.83) finish(true);
    else if (
      g.target >= 0.9 ||
      (!g.drag && performance.now() - g.started < 250) ||
      (g.drag && g.target === g.at)
    )
      update({ mode: "auto" });
    else update({ mode: null, p: g.drag ? g.target : state.current.p });
  }
  const events = (where) => ({
    onPointerDown: (e) => {
      if (e.button !== 0) return;
      if (press(e.pointerId, where, e.clientX, e.clientY))
        e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e) => {
      const g = gesture.current;
      if (g?.id !== e.pointerId || !g.drag || state.current.mode === "done")
        return;
      const distance =
        s === 3 || s === 7
          ? e.clientX - g.x
          : s === 8
            ? g.x - e.clientX
            : e.clientY - g.y;
      if (distance < 3) return;
      g.target = Math.min(1, Math.max(g.target, g.at + distance / 90));
      if (!state.current.moving) update({ mode: "drag" });
    },
    onPointerUp: (e) => release(e.pointerId),
    onLostPointerCapture: (e) => {
      if (gesture.current?.id === e.pointerId) cancel();
    },
    onContextMenu: (e) => e.preventDefault(),
  });
  function key(e) {
    if (!useTool || ![" ", "Enter"].includes(e.key)) return;
    e.preventDefault();
    if (e.type === "keyup") release("key");
    else if (!e.repeat) press("key", "button");
  }
  const title = [
    t("Make your coffee", "قهوه‌ات رو بساز"),
    t("Grind the beans", "دونه‌ها رو آسیاب کن"),
    t("Tamp the grounds", "قهوه رو فشرده کن"),
    t("Lock the handle", "دسته رو قفل کن"),
    t("Pull the shot", "شات بگیر"),
    t("Drop in the ice", "یخ بریز"),
    t("Choose a syrup", "سیروپ انتخاب کن"),
    t("Pour the milk", "شیر بریز"),
    t("Pour the espresso", "اسپرسو رو بریز"),
    item.name,
  ][s];
  const action = [
    t("Start brewing", "شروع کن"),
    t("Grind", "آسیاب کن"),
    t("Press", "فشار بده"),
    t("Lock", "قفل کن"),
    t("Brew", "عصاره‌گیری کن"),
    t("Add ice", "یخ بریز"),
    skip ? t("Skip syrup", "بدون سیروپ ادامه بده") : t("Pump", "سیروپ بریز"),
    t("Pour milk", "شیر بریز"),
    t("Finish drink", "نوشیدنی رو کامل کن"),
    t("Add to bag", "افزودن به سبد"),
  ][s];
  const hint = timed
    ? t(
        "Hold and release on orange to earn a star. Tap for auto.",
        "نگه دار و روی نارنجی رها کن تا ستاره بگیری. یه ضربه بزن تا خودکار انجام بشه.",
      )
    : [
        null,
        null,
        null,
        t("Drag right to turn the handle.", "برای چرخوندن دسته به راست بکش."),
        null,
        t("Swipe down to drop the cubes.", "برای ریختن یخ به پایین بکش."),
        skip
          ? null
          : t(
              "Slide down to press the pump.",
              "برای فشار دادن پمپ به پایین بکش.",
            ),
        t("Drag right to tilt the pitcher.", "برای ریختن شیر به راست بکش."),
        t("Drag left to tip the shot glass.", "برای ریختن شات به چپ بکش."),
        item.desc,
      ][s];
  const unit = {
    1: t("g", "گرم"),
    2: t("kg", "کیلوگرم"),
    4: t("ml", "میلی‌لیتر"),
  }[s];
  const quantity = { 1: r.shots * 9, 2: 15, 4: r.shots * 30 }[s];
  const display = timed
    ? n(quantity * p) + " / " + n(quantity) + " " + unit
    : n(p * 100) + t("%", "٪");
  const count = scored.filter((k) => stars[k]).length;
  function options(key, label, values) {
    return (
      <div className="brew-options" role="group" aria-label={label}>
        {values.map(([value, text, Icon]) => (
          <button
            key={String(value)}
            aria-pressed={r[key] === value}
            disabled={!!mode}
            onClick={() => update({ recipe: { ...r, [key]: value }, p: 0 })}
          >
            {Icon && <Icon />}
            {text}
          </button>
        ))}
      </div>
    );
  }
  const earned = mode === "done" && stars[s];
  return (
    <section className="indo-buff" aria-label={t("Coffee bar", "بار قهوه")}>
      <div
        ref={host}
        className={"brew-scene " + (useTool ? "interactive" : "")}
        {...events("scene")}
        aria-hidden="true"
      >
        {flat && (
          <div className="brew-flat">
            <img alt="" src={item.image} />
          </div>
        )}
      </div>
      <div className="brew-panel">
        <div className="brew-meta">
          {s > 0 && (
            <button
              aria-label={t("Previous step", "مرحله قبلی")}
              onClick={() => navigate(order[order.indexOf(s) - 1])}
            >
              <ChevronLeft />
            </button>
          )}
          <span>
            {s === 0
              ? t("Barista mode", "باریستا")
              : s === 9
                ? t("Ready to serve", "آماده سرو")
                : t("Step ", "مرحله ") +
                  n(order.indexOf(s)) +
                  t(" of ", " از ") +
                  n(order.length - 2)}
          </span>
          {flat && <span>{t(" · 2D mode", " · حالت دوبعدی")}</span>}
          {s > 0 && (
            <span
              className="brew-stars"
              aria-label={n(count) + t(" of 3 stars", " از ۳ ستاره")}
            >
              {scored.map((k, i) => (
                <Star key={k} className={i < count ? "on" : ""} />
              ))}
            </span>
          )}
          {s > 0 && (
            <button
              aria-label={t("Start over", "شروع دوباره")}
              onClick={() => navigate(0)}
            >
              <RotateCcw />
            </button>
          )}
        </div>
        <h1 aria-live="polite">{title}</h1>
        {s === 0 && (
          <>
            {options("iced", t("Temperature", "دما"), [
              [false, t("Hot", "گرم"), Flame],
              [true, t("Iced", "سرد"), Snowflake],
            ])}
            {options("milk", t("Milk", "شیر"), [
              ["none", t("No milk", "بدون شیر")],
              ["dairy", t("Dairy", "شیر گاو")],
              ["oat", t("Oat", "شیر جو دوسر")],
            ])}
          </>
        )}
        {s === 1 &&
          options("shots", t("Shots", "شات"), [
            [1, t("Single", "تک شات")],
            [2, t("Double", "دو شات")],
          ])}
        {s === 6 &&
          options("syrup", t("Syrup", "سیروپ"), [
            ["none", t("None", "بدون سیروپ")],
            ["vanilla", t("Vanilla", "وانیل")],
            ["caramel", t("Caramel", "کارامل")],
          ])}
        {hint && <p>{hint}</p>}
        {useTool && (
          <div
            className="brew-meter"
            role="progressbar"
            aria-valuenow={Math.round(p * 100)}
            aria-label={action}
          >
            <div>
              <i style={{ width: p * 100 + "%" }} />
              {timed && <em />}
              <b style={{ insetInlineStart: p * 100 + "%" }} />
            </div>
            <span>{display}</span>
          </div>
        )}
        <button
          className="brew-action"
          key={s}
          onKeyDown={key}
          onKeyUp={key}
          onBlur={() => {
            if (gesture.current?.id === "key") cancel();
          }}
          {...events("button")}
          onClick={(e) => {
            if (s === 9) addRecipe({ ...r });
            else if (!useTool) advance();
            else if (!e.detail && !gesture.current && !state.current.mode)
              update({ mode: "auto" });
          }}
        >
          {earned ? (
            <>
              <Star fill="currentColor" />
              {t("Perfect timing", "وقت‌شناسی عالی")}
            </>
          ) : mode === "done" ? (
            <Check />
          ) : (
            <>
              {s === 0 ? (
                <Coffee />
              ) : s === 9 ? (
                <Plus />
              ) : useTool ? (
                <Play size={16} />
              ) : null}
              {action}
              {(s === 0 || skip) && <ArrowRight className="brew-next" />}
            </>
          )}
        </button>
        <div className="brew-cost">
          <span>{t("Demo price", "قیمت نمونه")}</span>
          <strong>{price(item.price)}</strong>
        </div>
      </div>
    </section>
  );
}
