import React, { useRef, useEffect, useState } from "react";
import { english, normalize } from "./street-names";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import data from "./streets.json";
import { inside, zone, cafe } from "./zone";
import { LocateFixed, MapPin, Scan, Plus, Minus, Check } from "lucide-react";
const coord = ([y, x]) => [38 + y / 1e5, 46 + x / 1e5];
const roads = data.transportation_name.sort(
  (a, b) => b[1].length - a[1].length,
);
for (let r of roads) r[3] = english(r[2], r[3]);
const names = new Map();
for (const [cls, pts, name, en] of roads) {
  const p = pts.map(coord).filter(inside);
  if (p.length && !names.has(name))
    names.set(name, { p: p[p.length >> 1], en });
}
export default function DeliveryMap({ t, pin, onPin, onStreet }) {
  const node = useRef(),
    instance = useRef(),
    select = useRef(),
    rev = useRef(0);
  const [message, M] = useState("");
  const [search, Q] = useState("");
  const key = (s) => normalize(s).replaceAll(" ", "");
  const matches = search.trim()
    ? [...names]
        .filter(
          ([name, { en }]) =>
            key(name).includes(key(search)) || key(en).includes(key(search)),
        )
        .slice(0, 6)
    : [];
  const update = useRef();
  update.current = onPin;
  useEffect(() => {
    const map = (instance.current = L.map(node.current, {
      attributionControl: false,
      zoomControl: false,
      preferCanvas: true,
      zoomAnimation: false,
      minZoom: 14,
      maxZoom: 19,
      maxBounds: [
        [38.042, 46.338],
        [38.076, 46.378],
      ],
      maxBoundsViscosity: 1,
      scrollWheelZoom: false,
    }));
    if (pin && inside(pin)) map.setView(pin, 17);
    else map.fitBounds(zone, { padding: [14, 14] });
    for (let key of ["park", "landuse", "landcover"]) {
      for (let [cls, pts] of data[key] || [])
        if (pts.length >= 3)
          L.polygon(pts.map(coord), {
            stroke: false,
            fillColor: "#bdcfac",
            fillOpacity: 0.8,
            interactive: false,
          }).addTo(map);
    }
    let classes = {};
    for (let [cl, p] of data.transportation) {
      const w = [
        "motorway",
        "trunk",
        "primary",
        "secondary",
        "tertiary",
      ].includes(cl)
        ? 3
        : cl === "minor"
          ? 2
          : 1;
      (classes[w] ??= []).push(p.map(coord));
    }
    const lines = Object.entries(classes).map(([w, paths]) => [
      +w,
      L.polyline(paths, {
        color: w == 3 ? "#fff5bd" : "white",
        interactive: false,
      }).addTo(map),
    ]);
    function style() {
      for (let [w, l] of lines)
        l.setStyle({ weight: w * Math.pow(1.53, map.getZoom() - 15) });
    }
    style();
    map.on("zoomend", style);
    L.polygon(zone, {
      color: "#c73e11",
      fillColor: "#f97337",
      fillOpacity: 0.13,
      weight: 2,
      dashArray: "6 4",
      interactive: false,
    }).addTo(map);
    const labels = L.layerGroup().addTo(map);
    function labelRoads() {
      labels.clearLayers();
      const bounds = map.getBounds(),
        points = [map.latLngToContainerPoint(cafe)],
        used = new Set();
      for (let [cls, path, name, en] of roads) {
        if (used.has(name) || (map.getZoom() < 16 && cls === "minor")) continue;
        let p = path.map(coord).filter((pt) => bounds.contains(pt));
        if (!p.length) continue;
        let ll = p[p.length >> 1],
          pt = map.latLngToContainerPoint(ll);
        if (
          points.some(
            (q) => Math.abs(q.x - pt.x) < 95 && Math.abs(q.y - pt.y) < 32,
          )
        )
          continue;
        used.add(name);
        points.push(pt);
        let el = document.createElement("span");
        el.textContent = t(en || name, name);
        L.marker(ll, {
          icon: L.divIcon({
            className: "road-name",
            html: el,
            iconSize: [92, 24],
          }),
          interactive: false,
          keyboard: false,
        }).addTo(labels);
      }
    }
    labelRoads();
    map.on("moveend", labelRoads);
    L.marker(cafe, {
      icon: L.divIcon({
        className: "cafe-pin",
        html: "INDO",
        iconSize: [42, 22],
      }),
      keyboard: false,
      interactive: false,
      zIndexOffset: 400,
    }).addTo(map);
    let marker;
    select.current = (p, zoom = false) => {
      rev.current++;
      M("");
      if (marker) marker.remove();
      marker = L.marker(p, {
        draggable: true,
        keyboard: false,
        icon: L.divIcon({
          className: "chosen-pin " + (inside(p) ? "" : "invalid"),
          iconSize: [30, 30],
          iconAnchor: [15, 36],
        }),
        zIndexOffset: 900,
      }).addTo(map);
      marker.on("dragend", () => {
        let pos = marker.getLatLng();
        select.current([pos.lat, pos.lng]);
      });
      if (zoom) map.setView(p, 18);
      update.current(p);
    };
    if (pin) select.current(pin);
    map.on("click", ({ latlng }) => select.current([latlng.lat, latlng.lng]));
    const obs = new ResizeObserver(() => map.invalidateSize());
    obs.observe(node.current);
    return () => {
      rev.current++;
      obs.disconnect();
      map.remove();
    };
  }, []);
  function locate() {
    let token = ++rev.current;
    const fail = () => {
      if (token === rev.current)
        M(
          t(
            "Location unavailable. Tap the map instead.",
            "موقعیت در دسترس نیست. روی نقشه بزن.",
          ),
        );
    };
    if (!navigator.geolocation) return fail();
    M(t("Locating…", "در حال پیدا کردن موقعیت…"));
    navigator.geolocation.getCurrentPosition(
      ({ coords: c }) => {
        if (token !== rev.current) return;
        let p = [c.latitude, c.longitude];
        select.current(p, inside(p));
      },
      fail,
      { timeout: 9000, enableHighAccuracy: true },
    );
  }
  const m = () => instance.current;
  return (
    <div className="mapbox">
      <small>
        {t(
          "Tap inside the orange zone. Zoom in and drag the pin to your door.",
          "داخل محدودهٔ نارنجی بزن. نقشه رو بزرگ کن و پین رو تا در خونه بکش.",
        )}
      </small>
      <input
        type="search"
        value={search}
        onChange={(e) => Q(e.target.value)}
        aria-label={t("Search streets", "جستجوی خیابان")}
        placeholder={t(
          "Search a street, e.g. Karim Khan",
          "جستجوی خیابان، مثلاً کریم‌خان",
        )}
      />
      {search.trim() && (
        <div className="matches">
          {matches.length ? (
            matches.map(([name, { p, en }]) => (
              <button
                key={name}
                onClick={() => {
                  Q("");
                  select.current(p, true);
                  onStreet(t(en, name));
                }}
              >
                <MapPin />
                {t(en, name)}
              </button>
            ))
          ) : (
            <small>
              {t(
                "No street found. Select a pin manually.",
                "خیابانی پیدا نشد. روی نقشه بزن.",
              )}
            </small>
          )}
        </div>
      )}
      <div className="mapwrap" dir="ltr">
        <div
          ref={node}
          className="streetmap"
          aria-label={t("Map of Valiasr, Tabriz", "نقشه ولیعصر تبریز")}
        />
        <div className="mapbuttons">
          {[
            [Plus, t("Zoom in", "بزرگ‌نمایی"), () => m().zoomIn()],
            [Minus, t("Zoom out", "کوچک‌نمایی"), () => m().zoomOut()],
            [
              Scan,
              t("Show zone", "نمایش محدوده"),
              () => m().fitBounds(zone, { padding: [14, 14] }),
            ],
          ].map(([Icon, title, action]) => (
            <button key={title} aria-label={title} onClick={action}>
              <Icon />
            </button>
          ))}
        </div>
        <div className="credits">
          <a href="https://openfreemap.org" target="_blank" rel="noreferrer">
            OpenFreeMap
          </a>{" "}
          ·{" "}
          <a href="https://openmaptiles.org" target="_blank" rel="noreferrer">
            © OpenMapTiles
          </a>{" "}
          ·{" "}
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noreferrer"
          >
            © OpenStreetMap
          </a>
        </div>
      </div>
      <div className="row">
        <button className="link" onClick={locate}>
          <LocateFixed />
          {t("Use my location", "موقعیت من")}
        </button>
        <button
          className="link"
          onClick={() => {
            let c = m().getCenter();
            select.current([c.lat, c.lng]);
          }}
        >
          <MapPin />
          {t("Pin center", "پین وسط نقشه")}
        </button>
      </div>
      <div role="status">
        {message && <small>{message}</small>}
        {pin &&
          (inside(pin) ? (
            <small className="ok">
              <Check /> {t("In zone", "داخل محدوده")} ·{" "}
              <bdi dir="ltr">{pin.map((x) => x.toFixed(5)).join(", ")}</bdi>
            </small>
          ) : (
            <small className="bad">
              {t(
                "Outside the Valiasr demo zone. Move your pin or choose pickup.",
                "خارج از محدودهٔ نمونهٔ ولیعصره. پین رو جابه‌جا کن یا حضوری تحویل بگیر.",
              )}
            </small>
          ))}
      </div>
    </div>
  );
}
