import { VectorTile } from "@mapbox/vector-tile";
import { PbfReader } from "pbf";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
const get = (url) =>
  execFileSync("curl", ["-fsSL", "--compressed", "--retry", "2", url], {
    maxBuffer: 1e7,
  });
const template = JSON.parse(get("https://tiles.openfreemap.org/planet"))
  .tiles[0];
const x = (a) => Math.floor(((a + 180) * 16384) / 360),
  y = (a) =>
    Math.floor(
      (1 - Math.asinh(Math.tan((a * Math.PI) / 180)) / Math.PI) * 8192,
    );
let data = {};
for (let i = x(46.335); i <= x(46.38); i++)
  for (let j = y(38.078); j <= y(38.037); j++) {
    let url = template.replace("{z}", 14).replace("{x}", i).replace("{y}", j);
    let layers = new VectorTile(new PbfReader(get(url))).layers;
    for (let name of [
      "transportation",
      "transportation_name",
      "park",
      "landuse",
      "landcover",
      "place",
    ]) {
      let l = layers[name];
      for (let k = 0; k < (l?.length || 0); k++) {
        let { properties: p, geometry: g } = l.feature(k).toGeoJSON(i, j, 14);
        if (name === "place") {
          console.log(p.name, g.coordinates);
          continue;
        }
        if (
          name === "landuse" &&
          !["park", "recreation_ground", "pitch"].includes(p.class)
        )
          continue;
        if (name === "transportation_name" && !p.name) continue;
        if (g.type.includes("Point")) continue;
        let paths =
          g.type === "LineString"
            ? [g.coordinates]
            : g.type === "MultiPolygon"
              ? g.coordinates.flat()
              : g.coordinates;
        for (let path of paths) {
          if (
            !path.some(
              ([a, b]) =>
                a >= 46.335 && a <= 46.38 && b >= 38.037 && b <= 38.078,
            )
          )
            continue;
          const pts = path.map(([a, b]) => [
            Math.round((b - 38) * 1e5),
            Math.round((a - 46) * 1e5),
          ]);
          (data[name] ??= []).push([
            p.class,
            pts,
            ...(name === "transportation_name"
              ? [p.name, p["name:en"] || p.name_en || ""]
              : []),
          ]);
        }
      }
    }
  }
fs.writeFileSync("streets.json", JSON.stringify(data));
