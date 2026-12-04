const milks = ["none", "dairy", "oat"],
  flavors = ["none", "vanilla", "caramel"];
export function recipeId({ shots, iced, milk, syrup }) {
  return ["bar", shots, Number(iced), milk, syrup].join("-");
}
export function fromId(id) {
  let [, shots, iced, milk, syrup] = id.split("-");
  return { shots: +shots, iced: !!+iced, milk, syrup };
}
export function drink({ shots, iced, milk, syrup }, t) {
  const m = milks.indexOf(milk),
    f = flavors.indexOf(syrup);
  return {
    name: m
      ? iced
        ? t("Iced latte", "آیس لاته")
        : t("Latte", "لاته")
      : iced
        ? t("Iced espresso", "آیس اسپرسو")
        : t("Espresso", "اسپرسو"),
    desc: [
      shots === 2 ? t("Double shot", "دو شات") : t("Single shot", "یک شات"),
      [
        t("No milk", "بدون شیر"),
        t("Dairy milk", "شیر گاو"),
        t("Oat milk", "شیر جو دوسر"),
      ][m],
      [
        t("No syrup", "بدون سیروپ"),
        t("Vanilla", "وانیل"),
        t("Caramel", "کارامل"),
      ][f],
    ].join(" · "),
    price:
      75 + (shots - 1) * 20 + [0, 30, 45][m] + (f ? 15 : 0) + (iced ? 10 : 0),
    image: glass({ shots, iced, milk, syrup }),
    custom: true,
  };
}

// Same layered glass as the bar, including the recipe's crema, milk, ice and syrup.
const thumbnails = new Map();
function glass(r) {
  const id = recipeId(r);
  if (thumbnails.has(id)) return thumbnails.get(id);
  const m = r.milk !== "none",
    body = m ? (r.milk === "dairy" ? "#fff1d8" : "#ecc48e") : "#3d1b12";
  const rim = m || r.iced ? 30 : 65,
    y = rim + 14 + (r.shots === 1 && !m ? 16 : 0);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
 <defs>
 <linearGradient id="brew" x2="0" y2="1" gradientUnits="objectBoundingBox">
 <stop stop-color="#773214"/><stop offset="${r.shots == 2 ? 0.3 : 0.16}" stop-color="${m ? "#a45521" : "#532211"}"/>
 <stop offset=".58" stop-color="${body}"/><stop offset=".93" stop-color="${body}"/><stop offset="1" stop-color="${r.syrup === "none" ? body : r.syrup === "caramel" ? "#ae561d" : "#d7ae58"}"/></linearGradient>
 <linearGradient id="light"><stop stop-color="white" stop-opacity=".6"/><stop offset=".08" stop-color="#5d371a" stop-opacity=".3"/>
 <stop offset=".22" stop-color="white" stop-opacity=".34"/><stop offset=".34" stop-color="white" stop-opacity=".05"/>
 <stop offset=".65" stop-color="#503521" stop-opacity=".03"/><stop offset=".88" stop-color="#503521" stop-opacity=".34"/><stop offset="1" stop-color="white" stop-opacity=".36"/></linearGradient>
 </defs>
 <path fill="#ffffff70" stroke="#c1aa93" d="M45 ${rim}a55 14 0 0 1 110 0V163a55 14 0 0 1-110 0Z"/>
 <path fill="url(#brew)" d="M48 ${y}H152V156a52 14 0 0 1-104 0Z"/>
 <ellipse fill="#d99048" stroke="#ecbc7b" stroke-width="3" cx="100" cy="${y}" rx="51" ry="12"/>
 ${r.iced ? [65, 103, 125, 84].map((x, i) => `<rect fill="#915022" stroke="#f7daaa" stroke-width="3" rx="5" width="20" height="22" x="${x - 10}" y="${y - 18 + i * 5}" transform="rotate(${i * 27 - 11} ${x} ${y})"/>`).join("") : ""}
 <path fill="url(#light)" stroke="#fff9" d="M45 ${rim}a55 14 0 0 0 110 0V163a55 14 0 0 1-110 0Z"/>
 <ellipse fill="none" stroke="white" stroke-width="2" cx="100" cy="${rim}" rx="55" ry="14"/>
 <g transform="translate(83 ${m ? 94 : 105}) scale(.14)" fill="none" stroke="${m ? "#aa360b" : "#ffe5b9"}" stroke-width="28"><ellipse cx="120" cy="116" rx="106" ry="102"/><path d="M19 279V222A101 101 0 0 1 221 222V279Z"/></g>
 </svg>`;
  const src = "data:image/svg+xml," + encodeURIComponent(svg);
  thumbnails.set(id, src);
  return src;
}
