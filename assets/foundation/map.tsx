import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";

export type MapPoint = { id: string; name: string; lat: number; lng: number };

/**
 * A map with named points. Needs `leaflet` and only works in a browser, so load it where it is shown:
 * `const PointMap = lazy(() => import("./foundation/map"));`. The pictures of the map come from OpenStreetMap, who
 * then see the visitor's address: it belongs in the legal facts. For many visitors choose a paid supplier of maps.
 */
export default function PointMap({
  label,
  points,
  start = [62, 15],
}: {
  label: string;
  points: readonly MapPoint[];
  /** Shown while there are no points. */
  start?: [number, number];
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<{ map: L.Map; layer: L.LayerGroup } | null>(null);
  const fitted = useRef("");
  const first = useRef(start);

  useEffect(() => {
    if (!box.current) return undefined;
    const m = L.map(box.current).setView(first.current, 4);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "© OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(m);
    map.current = { map: m, layer: L.layerGroup().addTo(m) };
    return () => {
      m.remove();
      map.current = null;
      fitted.current = "";
    };
  }, []);

  useEffect(() => {
    if (!map.current) return;
    const { map: m, layer } = map.current;
    layer.clearLayers();
    for (const p of points) {
      // A tooltip is HTML, and a name is something someone else has written.
      const name = document.createElement("span");
      name.textContent = p.name;
      L.circleMarker([p.lat, p.lng], {
        radius: 9,
        weight: 3,
        color: "currentColor",
        fillColor: "currentColor",
        fillOpacity: 0.35,
      })
        .bindTooltip(name, { permanent: true, direction: "top", offset: [0, -8] })
        .addTo(layer);
    }
    // The view moves only when others are shown, so that whoever has zoomed in keeps the view.
    const shown = points.map((p) => p.id).sort().join();
    if (shown === fitted.current || points.length === 0) return;
    fitted.current = shown;
    m.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng])).pad(0.2), { maxZoom: 14 });
  }, [points]);

  return <div ref={box} role="region" aria-label={label} className="fd-map" />;
}
