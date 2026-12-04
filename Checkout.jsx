import React, {
  useState,
  useLayoutEffect,
  useRef,
  lazy,
  Suspense,
} from "react";
import {
  Check,
  MapPin,
  Store,
  Bike,
  CreditCard,
  Wallet,
  ArrowLeft,
  ArrowRight,
  Clock,
  Ticket,
  Receipt,
  Gift,
} from "lucide-react";
import { inside } from "./zone";
import "./checkout.css";
const DeliveryMap = lazy(() => import("./DeliveryMap"));
const tz = "Asia/Tehran";
const hr = new Intl.DateTimeFormat("en-GB", {
  timeZone: tz,
  hour: "2-digit",
  hourCycle: "h23",
});
function slots(delivery) {
  const start = Date.now() + (delivery ? 45 : 15) * 60000;
  const list = [];
  for (
    let ts = Math.ceil(start / 1800000) * 1800000;
    list.length < 14;
    ts += 1800000
  ) {
    if (+hr.format(ts) >= 9) list.push(ts);
  }
  return list;
}
const format = (ts, t) =>
  new Intl.DateTimeFormat(t("en-GB", "fa-IR"), {
    timeZone: tz,
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(ts);
const method = (d, t) =>
  d
    ? t("Valiasr delivery", "ارسال به ولیعصر")
    : t("Window pickup", "دریافت حضوری");
const pay = (p, t) =>
  p === "online"
    ? t("Online · simulated", "آنلاین · شبیه‌سازی")
    : t("Pay on receipt", "پرداخت هنگام دریافت");
export function summary(o, t) {
  return [
    method(o.delivery, t),
    o.slot && format(o.slot, t),
    o.payment && pay(o.payment, t),
  ]
    .filter(Boolean)
    .join(" · ");
}
export function stages(d, t) {
  return [
    t("Confirmed", "ثبت شد"),
    t("Preparing", "در حال آماده‌سازی"),
    ...(d
      ? [
          t("Packed", "بسته‌بندی شد"),
          t("On the way", "در مسیر"),
          t("At your door", "رسیده به مقصد"),
        ]
      : [t("Ready for pickup", "آمادهٔ دریافت")]),
  ];
}
export function stage(d, p) {
  return p >= 1
    ? d
      ? 4
      : 2
    : p < 0.13
      ? 0
      : !d || p < 0.48
        ? 1
        : p < 0.6
          ? 2
          : 3;
}
export function Totals({ o, price, t }) {
  return (
    <div className="totals">
      {[
        [t("Items", "آیتم‌ها"), o.subtotal],
        [t("Club latte", "لاتهٔ باشگاه"), -o.club],
        [t("INDO10 discount", "تخفیف INDO10"), -o.discount],
        [t("Delivery fee", "هزینهٔ ارسال"), o.fee],
        [t("Total", "جمع کل"), o.total],
      ].map(([k, v], i) =>
        v || i === 4 ? (
          <div className="row" key={k}>
            <span>{k}</span>
            <bdi>{(v < 0 ? "− " : "") + price(Math.abs(v))}</bdi>
          </div>
        ) : null,
      )}
    </div>
  );
}
class MapBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <p>{this.props.warning}</p>
    ) : (
      this.props.children
    );
  }
}
export const newDraft = () => ({
  delivery: false,
  pin: null,
  address: "",
  unit: "",
  alias: null,
  note: "",
  slot: 0,
  payment: "receipt",
  promo: "",
  useClub: true,
});
export default function Checkout({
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
  draft: d,
  setDraft,
  reward,
  total,
}) {
  const [step, S] = useState(0);
  const top = useRef();
  const patch = (x) => setDraft((old) => ({ ...old, ...x }));
  useLayoutEffect(() => {
    top.current.focus({ preventScroll: true });
    top.current.closest("dialog").scrollTop = 0;
  }, [step]);
  const delivery = d.delivery,
    club = reward && d.useClub ? items[0].price : 0,
    subtotal = total + (reward ? items[0].price : 0),
    fee = delivery ? 35 : 0;
  const validPromo = d.promo.trim().toUpperCase() === "INDO10";
  const discount = validPromo ? (subtotal - club) / 10 : 0;
  const bill = {
    subtotal,
    club,
    fee,
    discount,
    total: subtotal - club - discount + fee,
  };
  const validZone =
    !delivery ||
    (inside(d.pin) && d.address.trim().length >= 3 && d.unit.trim());
  const alias = (d.alias ?? name).trim();
  const times = slots(delivery),
    slot = d.slot || times[0];
  const validTime = times.includes(slot);
  const steps = [
    t("Bag", "سبد"),
    t("Handoff", "تحویل"),
    t("Details", "جزئیات"),
    t("Review", "تأیید"),
  ];
  const F = t(ArrowRight, ArrowLeft),
    B = t(ArrowLeft, ArrowRight);
  const choice = (Icon, label, checked, action) => (
    <button className="choice" aria-pressed={checked} onClick={action}>
      <Icon />
      {label}
      {checked && <Check />}
    </button>
  );
  const lines = entries.map(([i, q]) => (
    <div className="row line" key={i}>
      <img src={items[i].image} alt="" />
      <div className="grow">
        <b>
          {items[i].name}
          {step === 3 ? " × " + n(q) : ""}
        </b>
        {items[i].custom && <small>{items[i].desc}</small>}
        <small>{price(items[i].price * q)}</small>
      </div>
      {!step && qty(i)}
    </div>
  ));
  const disabled =
    step === 1
      ? !validZone
      : step >= 2
        ? !validZone ||
          !alias ||
          !validTime ||
          !!(d.promo.trim() && !validPromo)
        : false;
  const changeStep = (i) => S(i);
  function next() {
    if (disabled || !count || active) return;
    if (step < 3) {
      if (step === 2) patch({ slot });
      S(step + 1);
      return;
    }
    checkout(
      {
        ...bill,
        reward: club > 0,
        alias,
        note: d.note.trim(),
        slot,
        delivery,
        payment: d.payment,
      },
      delivery ? d.pin : null,
    );
  }
  return (
    <div className="checkout">
      <h2 tabIndex={-1} ref={top}>
        {
          [
            t("Your bag", "سبد سفارش"),
            t("Pickup or delivery?", "روش تحویل"),
            t("Order details", "جزئیات سفارش"),
            t("Review order", "بررسی سفارش"),
          ][step]
        }
      </h2>
      {count > 0 && (
        <div className="steps">
          {steps.map((x, i) => (
            <button
              key={x}
              aria-current={step === i ? "step" : undefined}
              disabled={step < i}
              onClick={() => changeStep(i)}
            >
              <b>{i < step ? "✓" : n(i + 1)}</b>
              {x}
            </button>
          ))}
        </div>
      )}
      <div className="orderbody" key={step}>
        {step === 0 && (
          <>
            <small>
              {t(
                "Sample prices. This order stays on your device.",
                "قیمت‌ها نمونه‌اند. سفارش فقط روی همین دستگاه می‌مونه.",
              )}
            </small>
            {lines}
            {count === 0 && <p>{t("Your bag is empty.", "سبدت خالیه.")}</p>}
            <button className="link" onClick={() => go("menu")}>
              + {t("Add from menu", "افزودن از منو")}
            </button>
            {active && (
              <>
                <p>
                  {t(
                    "Finish your current order first.",
                    "اول سفارش فعلی رو تحویل بگیر.",
                  )}
                </p>
                <button className="btn dark full" onClick={() => show("order")}>
                  {status}
                </button>
              </>
            )}
          </>
        )}
        {step === 1 && (
          <>
            <div className="choices">
              {choice(Store, t("Pickup", "حضوری"), !delivery, () =>
                patch({ delivery: false, slot: 0 }),
              )}
              {choice(Bike, t("Delivery", "ارسال با پیک"), delivery, () =>
                patch({ delivery: true, slot: 0 }),
              )}
            </div>
            {!delivery ? (
              <div className="summary">
                <Store />
                <div>
                  <b>{t("INDO window", "پنجرهٔ ایندو")}</b>
                  <small>{addr}</small>
                </div>
              </div>
            ) : (
              <>
                <div className="summary">
                  <MapPin />
                  <div>
                    <b>{t("Valiasr, Tabriz only", "فقط ولیعصر تبریز")}</b>
                    <small>
                      {t(
                        "Demo zone · Sample fee",
                        "محدودهٔ آزمایشی · کرایهٔ نمونه",
                      )}{" "}
                      {price(fee)}
                    </small>
                  </div>
                </div>
                <MapBoundary
                  warning={t(
                    "Map unavailable. Try pickup or reopen delivery.",
                    "نقشه در دسترس نیست. دریافت حضوری رو بزن یا ارسال رو دوباره باز کن.",
                  )}
                >
                  <Suspense
                    fallback={
                      <p>
                        {t("Loading streets…", "در حال بارگذاری خیابان‌ها…")}
                      </p>
                    }
                  >
                    <DeliveryMap
                      onStreet={(address) => patch({ address })}
                      t={t}
                      pin={d.pin}
                      onPin={(pin) => patch({ pin })}
                    />
                  </Suspense>
                </MapBoundary>
                <label>
                  {t("Street & alley", "خیابان و کوچه")}
                  <input
                    autoComplete="off"
                    maxLength="140"
                    required
                    minLength={3}
                    value={d.address}
                    onChange={(e) => patch({ address: e.target.value })}
                  />
                </label>
                <label>
                  {t("Building & unit", "پلاک و واحد")}
                  <input
                    autoComplete="off"
                    maxLength="50"
                    required
                    value={d.unit}
                    onChange={(e) => patch({ unit: e.target.value })}
                  />
                </label>
                <small>
                  {t(
                    "Use sample details. The pin and address are cleared after checkout.",
                    "اطلاعات نمونه وارد کن. پین و نشانی بعد از ثبت سفارش پاک می‌شن.",
                  )}
                </small>
              </>
            )}
          </>
        )}
        {step === 2 && (
          <>
            <label>
              {t("Order nickname", "نام مستعار سفارش")}
              <input
                maxLength="32"
                required
                value={d.alias ?? name}
                placeholder={t("Use a sample name", "یک اسم نمونه بنویس")}
                onChange={(e) => patch({ alias: e.target.value })}
              />
            </label>
            <label>
              {delivery
                ? t("Delivery time · Tabriz", "زمان ارسال · تبریز")
                : t("Pickup time · Tabriz", "زمان دریافت · تبریز")}
              <select
                value={d.slot}
                onChange={(e) => patch({ slot: +e.target.value })}
              >
                <option value={0}>
                  {t("Earliest", "نزدیک‌ترین")} · {format(times[0], t)}
                </option>
                {!validTime && (
                  <option value={d.slot} disabled>
                    {t("Choose a new time", "زمان جدید انتخاب کن")}
                  </option>
                )}
                {times.map((ts) => (
                  <option value={ts} key={ts}>
                    {format(ts, t)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("Preparation note (optional)", "توضیح آماده‌سازی (اختیاری)")}
              <input
                value={d.note}
                maxLength="150"
                placeholder={t(
                  "Less ice, sugar on the side…",
                  "یخ کمتر، شکر جدا…",
                )}
                onChange={(e) => patch({ note: e.target.value })}
              />
            </label>
            <label>
              {t("Promo code (optional)", "کد تخفیف (اختیاری)")}
              <input
                dir="ltr"
                maxLength="18"
                value={d.promo}
                placeholder="INDO10"
                onChange={(e) => patch({ promo: e.target.value })}
              />
            </label>
            <small className={validPromo ? "ok" : d.promo.trim() ? "bad" : ""}>
              {validPromo
                ? t("10% off items applied", "۱۰٪ تخفیف روی آیتم‌ها اعمال شد")
                : d.promo.trim()
                  ? t(
                      "Unknown code. Clear it or use INDO10.",
                      "کد نامعتبره. پاکش کن یا INDO10 بزن.",
                    )
                  : t(
                      "Try INDO10 for 10% off items.",
                      "برای ۱۰٪ تخفیف نمونه INDO10 رو بزن.",
                    )}
            </small>
            {reward && (
              <label className="useclub">
                <input
                  type="checkbox"
                  checked={d.useClub}
                  onChange={(e) => patch({ useClub: e.target.checked })}
                />
                {t("Redeem my free latte", "استفاده از لاتهٔ هدیه")}
              </label>
            )}
            <h3>{t("Payment preview", "روش پرداخت نمونه")}</h3>
            <div className="choices">
              {["receipt", "online"].map((p, i) => (
                <React.Fragment key={p}>
                  {choice(
                    i ? CreditCard : Wallet,
                    pay(p, t),
                    d.payment === p,
                    () => patch({ payment: p }),
                  )}
                </React.Fragment>
              ))}
            </div>
          </>
        )}
        {step === 3 && (
          <>
            <div className="summary">
              <Receipt />
              <div>
                <b>
                  {alias} · {method(delivery, t)}
                </b>
                <small>{delivery ? d.address + " · " + d.unit : addr}</small>
                {delivery && (
                  <small>
                    <bdi dir="ltr">
                      {d.pin.map((x) => x.toFixed(5)).join(", ")}
                    </bdi>
                  </small>
                )}
                <small>
                  {format(slot, t)} · {pay(d.payment, t)}
                </small>
                {d.note && <small>{d.note}</small>}
              </div>
            </div>
            {lines}
            <Totals o={bill} t={t} price={price} />
            <small>
              {t(
                "Demo only. The timer runs in 60 seconds. No charge or dispatch.",
                "فقط آزمایشی. مراحل در ۶۰ ثانیه شبیه‌سازی می‌شن. پرداخت و ارسال واقعی انجام نمی‌شه.",
              )}
            </small>
          </>
        )}
        {step >= 2 && !validTime && (
          <button className="link bad" onClick={() => S(2)}>
            {t(
              "Time expired. Choose another.",
              "زمان گذشته. یک زمان دیگه انتخاب کن.",
            )}
          </button>
        )}
      </div>
      {!!count && !active && (
        <div className="advance">
          {step > 0 && (
            <button
              className="round"
              aria-label={t("Back", "قبلی")}
              onClick={() => S(step - 1)}
            >
              <B />
            </button>
          )}
          <button className="btn dark" disabled={disabled} onClick={next}>
            {step === 3
              ? t("Place demo order", "ثبت سفارش آزمایشی")
              : step === 2
                ? t("Review", "بررسی سفارش")
                : t("Continue", "ادامه")}{" "}
            {step !== 3 && <span>{price(bill.total)}</span>}
            <F />
          </button>
        </div>
      )}
    </div>
  );
}
