import React, { useEffect, useState, useRef, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import {
  House,
  Coffee,
  Box,
  UserRound,
  ShoppingBag,
  Plus,
  Minus,
  ArrowUpRight,
  ArrowLeft,
  ArrowRight,
  MapPin,
  Globe,
  Heart,
  X,
  Grid2X2,
  Check,
  Download,
  Play,
  Clock,
  ChevronDown,
  Star,
  Receipt,
  Gift,
  RotateCcw,
  Pencil,
  Users,
  CheckCheck,
} from "lucide-react";
import "./style.css";
import { Volume2, VolumeX } from "lucide-react";
import { useSoundSetting, toggleBarSound } from "./barSound";

import Checkout, { newDraft, summary, Totals, stages, stage } from "./Checkout";
import { inside } from "./zone";
import { recipeId, fromId, drink } from "./recipe";
const Buffet = lazy(() => import("./Buffet.jsx"));
const pages = ["home", "menu", "buffet", "profile"],
  icons = [House, Coffee, Box, UserRound];
const map = "https://maps.app.goo.gl/v8v8YjH4TFsBchTF6";
const catalog = [
  [
    "Caffè latte",
    "کافه لاته",
    "Espresso & steamed milk",
    "اسپرسو و شیر بخارداده",
    125,
  ],
  [
    "Americano",
    "آمریکانو",
    "Double espresso & hot water",
    "اسپرسوی دبل و آب داغ",
    95,
  ],
  [
    "Iced Spanish latte",
    "آیس اسپنیش لاته",
    "Espresso, condensed milk & ice",
    "اسپرسو، شیر عسلی و یخ",
    155,
  ],
  ["Iced matcha", "آیس ماچا", "Matcha, milk & ice", "ماچا، شیر و یخ", 165],
  [
    "Chocolate chunk cookie",
    "کوکی شکلاتی",
    "Butter cookie with dark chocolate",
    "کوکی کره‌ای با تکه‌های شکلات تلخ",
    85,
  ],
  [
    "Cheese toastie",
    "تست پنیر",
    "Grilled bread & melted cheese",
    "نان گریل‌شده با پنیر آب‌شده",
    145,
  ],
];
const route = () =>
  pages.includes(location.hash.slice(1)) ? location.hash.slice(1) : "home";
function read() {
  try {
    return JSON.parse(localStorage.getItem("indo.demo.v1")) || {};
  } catch {
    return {};
  }
}
function Mark(props) {
  return (
    <svg
      viewBox="0 0 240 294"
      fill="none"
      stroke="currentColor"
      strokeWidth="28"
      {...props}
    >
      <ellipse cx="120" cy="116" rx="106" ry="102" />
      <path d="M19 279V222A101 101 0 0 1 221 222V279Z" />
    </svg>
  );
}
function Word() {
  return (
    <svg
      viewBox="0 0 158 54"
      fill="none"
      stroke="currentColor"
      strokeWidth="10"
    >
      <path d="M5 1V53M24 53V6H26L59 48H61V1M78 6H97A21 21 0 0 1 97 48H78Z" />
      <circle cx="130" cy="27" r="21.5" />
    </svg>
  );
}
function Seal() {
  return (
    <div className="seal" aria-hidden="true" dir="ltr">
      <svg viewBox="0 0 120 120">
        <circle
          cx="60"
          cy="60"
          r="57"
          fill="var(--orange)"
          stroke="#fff4dc"
          strokeWidth="4"
        />
        <path
          id="orbit"
          fill="none"
          d="M60 60m-41 0a41 41 0 1 1 82 0a41 41 0 1 1 -82 0"
        />
        <text fill="#fff4dc" fontSize="11" fontWeight="800" letterSpacing="1.4">
          <textPath href="#orbit" textLength="256">
            GOOD TIMES ✳ INDO BUFFET ✳{" "}
          </textPath>
        </text>
      </svg>
      <Mark />
    </div>
  );
}
function Modal({ close, children, label }) {
  const ref = useRef();
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      d.close();
      document.body.style.overflow = "";
    };
  }, []);
  return (
    <dialog
      aria-label={label}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="sheet">
        <button
          aria-label={document.documentElement.lang === "fa" ? "بستن" : "Close"}
          className="round close"
          onClick={close}
        >
          <X />
        </button>
        {children}
      </div>
    </dialog>
  );
}
class SceneBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
function App() {
  const sound = useSoundSetting();
  const [s, setS] = useState(() => ({
    fa: true,
    bag: {},
    fav: [],
    orders: [],
    name: "",
    recipes: [],
    ...read(),
  }));
  const [storage, setStorage] = useState(true);
  const update = (obj) => setS((old) => ({ ...old, ...obj }));
  const { bag, fav, orders, name, fa } = s;
  const [page, setPage] = useState(route),
    [small, S] = useState(false),
    [expanded, E] = useState(false),
    [modal, M] = useState(""),
    [slide, H] = useState(0),
    [cat, C] = useState(0),
    [now, N] = useState(Date.now()),
    [toast, U] = useState(null),
    [filmError, F] = useState(false);
  const timer = useRef(),
    swipe = useRef(),
    island = useRef(),
    trigger = useRef();
  const t = (en, per) => (fa ? per : en),
    locale = t("en-US", "fa-IR"),
    n = (x) => x.toLocaleString(locale),
    price = (x) => n(x * 1000) + t(" toman", " تومان");
  const items = catalog.map(([a, b, c, d, price], i) => ({
    name: t(a, b),
    desc: t(c, d),
    price,
    id: i,
    image: "p" + i + ".webp",
  }));
  const [draft, setDraft] = useState(newDraft);
  const keys = new Set([
    ...s.recipes,
    ...Object.keys(bag),
    ...orders.flatMap((o) => o.entries.map(([id]) => String(id))),
  ]);
  for (let id of keys)
    if (id.startsWith("bar-")) items[id] = drink(fromId(id), t);
  function addRecipe(recipe) {
    const id = recipeId(recipe);
    setS((old) => ({
      ...old,
      recipes: [id, ...old.recipes.filter((k) => k !== id)],
      bag: { ...old.bag, [id]: (old.bag[id] || 0) + 1 },
    }));
    show("bag");
  }
  const labels = [
      t("Home", "خانه"),
      t("Menu", "منو"),
      t("Coffee bar", "بار قهوه"),
      t("Profile", "پروفایل"),
    ],
    index = pages.indexOf(page);
  const active = orders.find((o) => !o.done),
    progress = active?.ready
      ? 1
      : active
        ? Math.min(1, Math.max(0, (now - active.time) / 60000))
        : 0;
  const steps = stages(active?.delivery, t),
    currentStep = stage(active?.delivery, progress),
    status = steps[currentStep];
  const completed = orders.filter((o) => o.done).length,
    rewards = Math.floor(completed / 6) - orders.filter((o) => o.reward).length;
  const entries = Object.entries(bag).filter(([, q]) => q > 0),
    count = entries.reduce((a, [, q]) => a + q, 0),
    reward = rewards > 0 && bag[0] > 0,
    total =
      entries.reduce((a, [i, q]) => a + items[i].price * q, 0) -
      (reward ? items[0].price : 0);
  const hour = +new Date(now).toLocaleString("en-GB", {
      timeZone: "Asia/Tehran",
      hour: "2-digit",
      hourCycle: "h23",
    }),
    open = hour >= 9;
  function go(p) {
    M("");
    E(false);
    S(false);
    C(0);
    setPage(p);
    location.hash = p;
    window.scrollTo(0, 0);
  }
  function show(m) {
    E(false);
    M(m);
  }
  function flash(i) {
    U(i);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => U(null), 1450);
  }
  function add(i, q = 1) {
    setS((old) => ({
      ...old,
      bag: { ...old.bag, [i]: Math.max(0, (old.bag[i] || 0) + q) },
    }));
    if (q > 0 && !modal) flash(i);
  }
  function checkout(details, pin) {
    if (!count || active || (details.delivery && !inside(pin))) return;
    setDraft(newDraft());
    const time = Date.now();
    N(time);
    update({
      orders: [
        {
          time,
          id: orders.length + 1,
          entries,
          ...details,
          done: false,
        },
        ...orders,
      ],
      bag: {},
    });
    M("order");
  }
  function editOrder(id, change) {
    update({
      orders: orders.map((o) => (o.id === id ? { ...o, ...change } : o)),
    });
  }
  function reorder(o) {
    let b = { ...bag };
    for (let [i, q] of o.entries) b[i] = (b[i] || 0) + q;
    update({ bag: b });
    show("bag");
  }
  useEffect(() => {
    try {
      localStorage.setItem("indo.demo.v1", JSON.stringify(s));
    } catch {
      setStorage(false);
    }
  }, [s]);
  useEffect(() => {
    document.documentElement.dir = fa ? "rtl" : "ltr";
    document.documentElement.lang = fa ? "fa" : "en";
  }, [fa]);
  useEffect(() => {
    let prev = 0;
    function scroll() {
      let y = Math.max(0, scrollY);
      if (Math.abs(y - prev) > 12 || !y) {
        S(y > 60 && y > prev);
        prev = y;
      }
    }
    const back = () => {
      setPage(route());
      E(false);
      M("");
      S(false);
      window.scrollTo(0, 0);
    };
    addEventListener("hashchange", back);
    addEventListener("scroll", scroll, { passive: true });
    setTimeout(
      () => document.getElementById("load").classList.add("out"),
      matchMedia("(prefers-reduced-motion: reduce)").matches
        ? 0
        : Math.max(180, 1050 - performance.now()),
    );
    const tick = setInterval(() => N(Date.now()), 1000);
    return () => {
      clearInterval(tick);
      removeEventListener("scroll", scroll);
      removeEventListener("hashchange", back);
    };
  }, []);
  useEffect(() => {
    if (!expanded) return;
    const esc = (e) => {
      if (e.key === "Escape") {
        E(false);
        trigger.current.focus();
      }
    };
    document.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", esc);
      document.body.style.overflow = "";
    };
  }, [expanded]);
  const Arrow = fa ? ArrowLeft : ArrowRight,
    Current = icons[index];
  const demo = t(
    "Demo menu and prices. Orders stay on this device.",
    "منو و قیمت‌ها نمونه‌اند. سفارش‌ها فقط روی این دستگاه ذخیره می‌شوند.",
  );
  const addr = t(
    "Valiasr, end of Karim Khan St., Tabriz",
    "تبریز، ولیعصر، انتهای خیابان کریم‌خان",
  );
  const hours = t("09:00 – 23:59", "۰۹:۰۰ – ۲۳:۵۹");
  function qty(i) {
    return (
      <div className="qty" dir="ltr">
        <button
          onClick={() => add(i, -1)}
          aria-label={t("Remove one", "حذف یکی")}
        >
          <Minus />
        </button>
        {n(bag[i])}
        <button onClick={() => add(i)} aria-label={t("Add one", "افزودن یکی")}>
          <Plus />
        </button>
      </div>
    );
  }
  function cards(ids) {
    return (
      <div className="products">
        {ids.map((i) => (
          <article key={i}>
            <div className={"product p" + i}>
              <img src={items[i].image} alt="" />
              <button
                className={"heart " + (fav.includes(i) ? "liked" : "")}
                aria-pressed={fav.includes(i)}
                aria-label={t("Favorite ", "علاقه‌مندی ") + items[i].name}
                onClick={() =>
                  update({
                    fav: fav.includes(i)
                      ? fav.filter((x) => x !== i)
                      : [...fav, i],
                  })
                }
              >
                <Heart />
              </button>
            </div>
            <h3>{items[i].name}</h3>
            <small>{items[i].desc}</small>
            <div className="row cost">
              <b>{price(items[i].price)}</b>
              {bag[i] ? (
                qty(i)
              ) : (
                <button
                  className="round"
                  aria-label={t("Add ", "افزودن ") + items[i].name}
                  onClick={() => add(i)}
                >
                  <Plus />
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
    );
  }
  const photos = [4, 5, 8, 6, 7],
    captions = [
      t("Coffee & a cookie", "قهوه و کوکی"),
      t("Coffee to go", "قهوه بیرون‌بر"),
      t("Matcha break", "وقت ماچا"),
      t("Spanish latte", "اسپنیش لاته"),
      t("Table for two", "میز دونفره"),
    ];
  function next(d) {
    H((slide + d + 5) % 5);
  }
  const pad = (i) => n(0) + n(i);
  async function install() {
    if (window.installEvent) {
      const p = window.installEvent;
      window.installEvent = null;
      await p.prompt();
    } else show("install");
  }
  const orderItems = (o) =>
    o.entries
      .map(
        ([i, q]) =>
          items[i].name +
          " × " +
          n(q) +
          (items[i].custom ? " (" + items[i].desc + ")" : ""),
      )
      .join(" · ");
  return (
    <>
      <div inert={expanded}>
        <header className={"wrap top " + (page === "buffet" ? "game" : "")}>
          <button
            className="brand"
            onClick={() => go("home")}
            aria-label={labels[0]}
            dir="ltr"
          >
            <Mark />
            <Word />
          </button>
          <div className="headtools">
            {page === "buffet" && window.AudioContext && (
              <button
                className="soundToggle"
                aria-pressed={sound}
                onClick={toggleBarSound}
                aria-label={t("Bar sound effects", "صدای بار")}
              >
                {sound ? <Volume2 /> : <VolumeX />}
              </button>
            )}
            <a href={map} target="_blank" rel="noreferrer">
              <MapPin />
              {t("Tabriz", "تبریز")}
            </a>
            <button
              onClick={() => update({ fa: !fa })}
              aria-label={t("فارسی", "English")}
            >
              <Globe />
              {t("فا", "EN")}
            </button>
          </div>
        </header>
        {!storage && (
          <p role="alert">
            {t(
              "Storage unavailable. Changes last until reload.",
              "ذخیره‌سازی ممکن نیست. تغییرات تا بارگذاری مجدد باقی می‌مانند.",
            )}
          </p>
        )}
        <main key={page} className={page === "buffet" ? "" : "wrap enter"}>
          {page === "home" && (
            <>
              <section className="hero">
                <div className="intro">
                  <div className="eyebrow">
                    <i className={open ? "dot" : "dot off"} />
                    {open
                      ? t("Open now", "الان بازیم")
                      : t("Closed now", "الان بسته‌ایم")}
                    <span />
                    <bdi dir="ltr">{hours}</bdi>
                  </div>
                  <h1>
                    {t("One, two,", "این، دو، سه…")}
                    <br />
                    <em>{t("Indo.", "حاضره!")}</em>
                  </h1>
                  <p>
                    {t(
                      "Coffee, cold drinks & a bite to go.",
                      "قهوه، نوشیدنی خنک و یه لقمه برای راه.",
                    )}
                  </p>
                  <div className="actions">
                    <button className="btn dark" onClick={() => go("menu")}>
                      {t("Menu & order", "منو و سفارش")}
                      <Arrow />
                    </button>
                    <button className="btn" onClick={() => go("buffet")}>
                      <Box />
                      {t("3D coffee bar", "بار سه‌بعدی")}
                    </button>
                  </div>
                </div>
                <div className="campaign">
                  <div
                    className="photo"
                    onTouchStart={(e) => (swipe.current = e.touches[0].clientX)}
                    onTouchEnd={(e) => {
                      let d = swipe.current - e.changedTouches[0].clientX;
                      if (Math.abs(d) > 42) next(Math.sign(d) * (fa ? -1 : 1));
                    }}
                  >
                    <img
                      key={slide}
                      fetchPriority="high"
                      src={photos[slide] + ".webp"}
                      alt={captions[slide]}
                    />
                  </div>
                  <Seal />
                  <div className="caption row">
                    <div className="eyebrow">
                      <bdi dir="ltr">
                        {pad(slide + 1)} / {pad(5)}
                      </bdi>
                      <span />
                      {captions[slide]}
                    </div>
                    <div className="arrows">
                      {[-1, 1].map((d) => (
                        <button
                          key={d}
                          onClick={() => next(d)}
                          aria-label={
                            d === 1 ? t("Next", "بعدی") : t("Previous", "قبلی")
                          }
                        >
                          <Arrow
                            style={{ transform: d < 0 ? "rotate(180deg)" : "" }}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
              <section className="block">
                <div className="row">
                  <h2>{t("Indo picks", "پیشنهاد ایندو")}</h2>
                  <button className="link" onClick={() => go("menu")}>
                    {t("Full menu", "همهٔ منو")}
                    <Arrow />
                  </button>
                </div>
                <p className="hint">{demo}</p>
                {cards([0, 3, 4])}
              </section>
              <section className="visit block">
                <button
                  className="film"
                  onClick={() => {
                    F(false);
                    show("film");
                  }}
                >
                  <img src="kiosk.jpg" loading="lazy" alt="" />
                  <span className="btn">
                    <Play />
                    {t("Watch Indo", "تماشای ایندو")}
                  </span>
                </button>
                <div>
                  <h2>{t("At the window", "پای پنجرهٔ ایندو")}</h2>
                  <p>
                    {addr}
                    <br />
                    <bdi dir="ltr">{hours}</bdi>
                  </p>
                  <div className="actions">
                    <a
                      className="btn dark"
                      href={map}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <MapPin />
                      {t("Directions", "مسیریابی")}
                    </a>
                    <a
                      className="link"
                      href="https://instagram.com/indobuffet.ir"
                      target="_blank"
                      rel="noreferrer"
                    >
                      {t("Instagram", "اینستاگرام")}
                      <ArrowUpRight />
                    </a>
                  </div>
                </div>
              </section>
            </>
          )}
          {page === "menu" && (
            <>
              <div className="title">
                <h2>{t("Menu & order", "منو و سفارش")}</h2>
                <p className="hint">{demo}</p>
              </div>
              <button className="barpromo" onClick={() => go("buffet")}>
                <img
                  src={
                    drink(
                      { shots: 2, milk: "dairy", syrup: "caramel", iced: true },
                      t,
                    ).image
                  }
                  alt=""
                />
                <span>
                  <b>{t("Be the barista", "باریستا شو")}</b>
                  <small>
                    {t(
                      "Make a drink at the 3D bar",
                      "قهوه‌ت رو توی بار سه‌بعدی بساز",
                    )}
                  </small>
                </span>
                <Arrow />
              </button>
              <div className="filters">
                {[
                  t("All", "همه"),
                  t("Hot", "گرم"),
                  t("Iced", "سرد"),
                  t("Bites", "خوراکی"),
                  t("Favorites", "محبوب‌ها"),
                ].map((x, i) => (
                  <button
                    key={i}
                    className={i === cat ? "dark" : ""}
                    onClick={() => C(i)}
                  >
                    {x}
                  </button>
                ))}
              </div>
              {cat === 0 && s.recipes.length > 0 && (
                <section className="mydrinks">
                  <h3>{t("Your creations", "قهوه‌هایی که ساختی")}</h3>
                  {cards(s.recipes)}
                </section>
              )}
              {cards(
                cat === 4
                  ? fav
                  : items
                      .map((_, i) => i)
                      .filter((i) => !cat || Math.floor(i / 2) + 1 === cat),
              )}
              {cat === 4 && !fav.length && (
                <p>
                  {t(
                    "Tap a heart to save your favorites.",
                    "روی قلب بزن تا محبوب‌هات اینجا ذخیره بشن.",
                  )}
                </p>
              )}
            </>
          )}
          {page === "buffet" && (
            <SceneBoundary
              fallback={
                <div className="wrap">
                  <p>
                    {t(
                      "3D unavailable. Choose from the counter below.",
                      "سه‌بعدی در دسترس نیست. از بوفهٔ زیر انتخاب کن.",
                    )}
                  </p>
                  {cards([0, 1, 2, 3, 4, 5])}
                  <div style={{ height: 120 }} />
                </div>
              }
            >
              <Suspense
                fallback={
                  <div className="waiting">
                    <Mark />
                    {t("Warming up the bar…", "در حال آماده‌سازی بار…")}
                  </div>
                }
              >
                <Buffet {...{ t, items, add, addRecipe, go, price }} />
              </Suspense>
            </SceneBoundary>
          )}
          {page === "profile" && (
            <section className="account">
              <div className="row title">
                <h2>{name || t("My profile", "پروفایل من")}</h2>
                <button
                  className="round"
                  aria-label={t("Edit profile", "ویرایش پروفایل")}
                  onClick={() => show("edit")}
                >
                  <Pencil />
                </button>
              </div>
              <div className="accountgrid">
                <div>
                  <div className="club">
                    <div className="row">
                      <Word />
                      <span>{t("Indo Club", "باشگاه ایندو")}</span>
                    </div>
                    <div className="stamps">
                      {Array.from({ length: 6 }, (_, i) => (
                        <div
                          className={i < completed % 6 ? "stamped" : ""}
                          key={i}
                        >
                          {i === 5 ? <Gift /> : <Mark />}
                        </div>
                      ))}
                    </div>
                    <b>
                      {t(
                        "Every 6 completed orders earn a latte",
                        "هر ۶ سفارش دریافتی، یک لاته هدیه",
                      )}
                    </b>
                    <small>
                      {t(
                        "Sample reward · Redeem on the menu’s Caffè latte.",
                        "پاداش نمونه · برای کافه لاتهٔ منو قابل استفاده است.",
                      )}
                    </small>
                  </div>
                  <div className="row line">
                    <span>{t("Free lattes available", "لاته‌های هدیه")}</span>
                    <b>{n(rewards)}</b>
                  </div>
                  <button
                    className="row line"
                    onClick={() => {
                      go("menu");
                      C(4);
                    }}
                  >
                    <span>
                      <Heart /> {t("Favorites", "محبوب‌ها")} ({n(fav.length)})
                    </span>
                    <Arrow />
                  </button>
                  <button className="row line" onClick={() => show("crm")}>
                    <span>
                      <Users />{" "}
                      {t(
                        "Customer record · CRM demo",
                        "پروندهٔ مشتری · نمونه CRM",
                      )}
                    </span>
                    <Arrow />
                  </button>
                </div>
                <div>
                  <h3>{t("Order history", "سفارش‌های من")}</h3>
                  {!orders.length && (
                    <p>
                      {t(
                        "Your first order will appear here.",
                        "اولین سفارشت اینجا نمایش داده می‌شه.",
                      )}
                    </p>
                  )}
                  {orders.map((o) => (
                    <div key={o.id} className="history">
                      <div className="row">
                        <b>
                          #{n(o.id)} ·{" "}
                          {new Date(o.time).toLocaleDateString(locale)}
                        </b>
                        <b>{price(o.total)}</b>
                      </div>
                      <p>{orderItems(o)}</p>
                      <small>{summary(o, t)}</small>
                      <details>
                        <summary>{t("Receipt", "رسید")}</summary>
                        <Totals o={o} price={price} t={t} />
                      </details>
                      {o.note && <small>{o.note}</small>}
                      {!o.done ? (
                        <button
                          className="btn dark"
                          onClick={() => show("order")}
                        >
                          {status}
                          <Arrow />
                        </button>
                      ) : (
                        <div className="actions">
                          <button className="link" onClick={() => reorder(o)}>
                            <RotateCcw />
                            {t("Reorder", "سفارش دوباره")}
                          </button>
                          <button
                            className="link"
                            onClick={() => show("feedback" + o.id)}
                          >
                            <Star />
                            {o.score
                              ? n(o.score) + " / " + n(5)
                              : t("Rate order", "ثبت نظر")}
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}
        </main>
        {page !== "buffet" && (
          <footer className="wrap row">
            <small>{t("Demo by Alpha Agency", "دموی آلفا ایجنسی")}</small>
            <button className="link install" onClick={install}>
              <Download />
              {t("Install INDO", "نصب ایندو")}
            </button>
          </footer>
        )}
      </div>
      <div
        className={"veil " + (expanded ? "shown" : "")}
        onClick={() => E(false)}
      />
      <nav
        ref={island}
        className={
          "island " +
          (expanded ? "expanded" : small ? "small" : "") +
          (active ? " live" : "")
        }
        aria-label={t("Navigation", "راهبری")}
      >
        <div className="dest" inert={!expanded}>
          <div>
            {pages.map((p, i) => {
              const Icon = icons[i];
              return (
                <button
                  key={p}
                  onClick={() => go(p)}
                  aria-current={page === p ? "page" : undefined}
                >
                  <Icon />
                  {labels[i]}
                  {page === p && <i className="dot" />}
                </button>
              );
            })}
          </div>
          <button
            onClick={() =>
              active ? show("order") : go(page === "menu" ? "buffet" : "menu")
            }
          >
            {active
              ? status
              : page === "menu"
                ? t("Make your own coffee", "قهوه‌ت رو بساز")
                : t("Start an order", "شروع سفارش")}
            <Arrow />
          </button>
        </div>
        <div className="bar">
          <button
            ref={trigger}
            className="trigger"
            aria-label={t("Pages", "صفحه‌ها")}
            aria-expanded={expanded}
            onClick={() => E(!expanded)}
          >
            {expanded ? <ChevronDown /> : <Grid2X2 />}
          </button>
          <button
            className="where"
            tabIndex={small && !expanded && !active ? -1 : 0}
            onClick={() => (active ? show("order") : E(!expanded))}
          >
            {active ? (
              <>
                <i
                  className="meter"
                  style={{ "--progress": progress * 360 + "deg" }}
                />
                <span>{status}</span>
              </>
            ) : (
              <>
                <i className="dot" />
                {labels[index]}
              </>
            )}
          </button>
          <button
            className="bag"
            aria-label={t("Bag", "سبد سفارش") + " " + n(count)}
            onClick={() => show("bag")}
          >
            <ShoppingBag />
            <strong key={count}>{n(count)}</strong>
          </button>
        </div>
      </nav>
      {toast !== null && (
        <div role="status" className="toast">
          <Check />
          {items[toast].name} {t("added", "اضافه شد")}
        </div>
      )}
      {modal && (
        <Modal
          key={modal}
          label={t("Indo dialog", "پنجرهٔ ایندو")}
          close={() => M("")}
        >
          {modal === "bag" && (
            <Checkout
              {...{
                t,
                n,
                price,
                items,
                entries,
                count,
                qty,
                active,
                status,
                go,
                show,
                checkout,
                addr,
                name,
                draft,
                setDraft,
                reward,
                total,
              }}
            />
          )}
          {modal === "order" && active && (
            <>
              <h2>
                {t("Order", "سفارش")} #{n(active.id)}
              </h2>
              <p>{orderItems(active)}</p>
              <small>
                {active.alias} · {summary(active, t)}
              </small>
              <Totals o={active} t={t} price={price} />
              <ol className="tracksteps">
                {steps.map((x, i) => (
                  <li key={x} className={i <= currentStep ? "reached" : ""}>
                    {x}
                  </li>
                ))}
              </ol>
              <div className="tracking">
                <Clock />
                <h3>{status}</h3>
                <progress max="1" value={progress} />
                <small>
                  {t("Demo progress", "مراحل آزمایشی")}
                  {progress < 1 &&
                    " · " +
                      n(Math.ceil((1 - progress) * 60)) +
                      t(" sec", " ثانیه")}
                </small>
              </div>
              <button
                className="btn dark full"
                onClick={() => {
                  if (progress < 1)
                    editOrder(active.id, { time: active.time, ready: true });
                  else {
                    editOrder(active.id, { done: true });
                    go("profile");
                  }
                }}
              >
                {progress < 1
                  ? t("Skip demo timer", "رد کردن زمان انتظار")
                  : active.delivery
                    ? t("Mark as delivered", "سفارش رسید")
                    : t("Mark as collected", "تحویل گرفتم")}
                <Check />
              </button>
            </>
          )}
          {modal === "edit" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                update({ name: e.target.nickname.value.trim() });
                M("");
              }}
            >
              <h2>{t("Profile", "پروفایل")}</h2>
              <label>
                {t("Demo nickname", "نام نمایشی آزمایشی")}
                <input name="nickname" maxLength="24" defaultValue={name} />
              </label>
              <small>
                {t(
                  "Use a nickname. Saved on this device only.",
                  "از نام مستعار استفاده کن. فقط روی این دستگاه ذخیره می‌شود.",
                )}
              </small>
              <button className="btn dark full">{t("Save", "ذخیره")}</button>
            </form>
          )}
          {modal.startsWith("feedback") &&
            orders
              .filter((o) => "feedback" + o.id === modal)
              .map((o) => (
                <form
                  key={o.id}
                  onSubmit={(e) => {
                    e.preventDefault();
                    editOrder(o.id, {
                      score: +e.target.score.value,
                      review: e.target.review.value.trim(),
                      resolved: false,
                    });
                    M("");
                  }}
                >
                  <h2>{t("Feedback", "نظر شما")}</h2>
                  <label>
                    {t("Rating", "امتیاز")}
                    <select name="score" defaultValue={o.score || 5}>
                      {[5, 4, 3, 2, 1].map((x) => (
                        <option key={x} value={x}>
                          {"★".repeat(x)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {t("Comment", "توضیح")}
                    <input
                      name="review"
                      maxLength="180"
                      defaultValue={o.review}
                    />
                  </label>
                  <button className="btn dark full">
                    {t("Save on device", "ذخیره روی دستگاه")}
                  </button>
                </form>
              ))}
          {modal === "crm" && (
            <>
              <h2>{t("Customer record", "پروندهٔ مشتری")}</h2>
              <p className="hint">
                {t(
                  "Staff preview · This device only. Use sample data.",
                  "پیش‌نمایش کارکنان · فقط همین دستگاه. از اطلاعات نمونه استفاده کن.",
                )}
              </p>
              <h3>{name || t("Guest", "مهمان")}</h3>
              {[
                [t("Completed orders", "سفارش‌های تکمیل‌شده"), n(completed)],
                [
                  t("Order value collected", "ارزش سفارش‌های دریافتی"),
                  price(orders.reduce((a, o) => a + (o.done ? o.total : 0), 0)),
                ],
                [
                  t("Favorites", "محبوب‌ها"),
                  fav
                    .map(
                      (i) =>
                        items[i].name +
                        (items[i].custom ? " (" + items[i].desc + ")" : ""),
                    )
                    .join(" · ") || "—",
                ],
              ].map(([k, v]) => (
                <div className="line row" key={k}>
                  <b>{k}</b>
                  <span>{v}</span>
                </div>
              ))}
              <label>
                {t("Staff note", "یادداشت کارکنان")}
                <input
                  value={s.memo || ""}
                  maxLength="180"
                  onChange={(e) => update({ memo: e.target.value })}
                />
              </label>
              <h3>{t("Feedback inbox", "صندوق نظرات")}</h3>
              {!orders.some((o) => o.score) && (
                <p>
                  {t(
                    "Rate an order to see it here.",
                    "بعد از دریافت سفارش، امتیاز بده تا اینجا ببینیش.",
                  )}
                </p>
              )}
              {orders
                .filter((o) => o.score)
                .map((o) => (
                  <div className="history" key={o.id}>
                    #{n(o.id)} · {"★".repeat(o.score)}
                    <p>{o.review}</p>
                    <button
                      className="link"
                      onClick={() => editOrder(o.id, { resolved: !o.resolved })}
                    >
                      {o.resolved ? <CheckCheck /> : <Check />}
                      {o.resolved
                        ? t("Reviewed · reopen", "بررسی شد · بازگشایی")
                        : t("Mark reviewed", "ثبت بررسی")}
                    </button>
                  </div>
                ))}
            </>
          )}
          {modal === "install" && (
            <>
              <h2>{t("Install INDO", "نصب ایندو")}</h2>
              <p>
                {t(
                  "On iPhone, open in Safari, tap Share, then Add to Home Screen. On Android, choose Install app or Add to Home screen in Chrome’s menu.",
                  "در آیفون، در سافاری روی Share و بعد Add to Home Screen بزن. در اندروید، از منوی کروم «نصب برنامه» یا «افزودن به صفحه اصلی» رو انتخاب کن.",
                )}
              </p>
            </>
          )}
          {modal === "film" && (
            <>
              <h2>{t("At Indo", "در ایندو")}</h2>
              {filmError ? (
                <p>
                  {t(
                    "Connect to watch the film.",
                    "برای تماشای ویدیو به اینترنت وصل شو.",
                  )}
                </p>
              ) : (
                <video
                  controls
                  playsInline
                  autoPlay
                  muted
                  poster="kiosk.jpg"
                  src="film.mp4"
                  onError={() => F(true)}
                />
              )}
            </>
          )}
        </Modal>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js").catch(console.warn);
