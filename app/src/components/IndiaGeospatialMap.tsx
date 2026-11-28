import {
  CircleMarker,
  MapContainer,
  Popup,
  TileLayer,
} from "react-leaflet";
import {
  INDIA_CITIES,
  INDIA_RIVER_BASINS,
  type IndiaCityStation,
  type IndiaRiverBasin,
} from "../data/indiaStations";
import type { IndiaHazardEvent } from "../services/publicTelemetryService";

interface IndiaGeospatialMapProps {
  selectedCityId: string;
  selectedBasinId: string;
  cityPm25Map: Record<string, number>;
  eonetEvents: IndiaHazardEvent[];
  onSelectCity: (city: IndiaCityStation) => void;
  onSelectBasin: (basin: IndiaRiverBasin) => void;
}

function getPm25Color(pm25: number | undefined): string {
  if (pm25 === undefined) return "#38bdf8";
  if (pm25 <= 30) return "#10b981";
  if (pm25 <= 60) return "#facc15";
  if (pm25 <= 90) return "#f97316";
  if (pm25 <= 120) return "#ef4444";
  return "#c026d3";
}

function getLaymanAirLabel(pm25: number | undefined): string {
  if (pm25 === undefined) return "Checking...";
  if (pm25 <= 30) return "Clean & Safe";
  if (pm25 <= 60) return "Moderate";
  if (pm25 <= 90) return "Unhealthy for Sensitive";
  if (pm25 <= 120) return "Very Unhealthy";
  return "Severe Smog";
}

const DEFAULT_BASE_TILE_URL =
  import.meta.env.VITE_BASEMAP_TILE_URL ||
  "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}";
const DEFAULT_REF_TILE_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}";

export function IndiaGeospatialMap({
  selectedCityId,
  selectedBasinId,
  cityPm25Map,
  eonetEvents,
  onSelectCity,
  onSelectBasin,
}: IndiaGeospatialMapProps) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 overflow-hidden shadow-xl">
      <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between flex-wrap gap-2">
        <div>
          <h2 className="text-sm font-semibold text-white">
            India Live Air & River Safety Map
          </h2>
          <p className="text-xs text-slate-400">
            Tap any colored circle to check air quality or river flood status in that city
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-300">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Safe Air
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-orange-500" /> Unhealthy
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-fuchsia-500" /> Severe Smog
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" /> River Monitor
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Storm / Fire Alert
          </span>
        </div>
      </div>

      <div className="h-[340px] w-full">
        <MapContainer
          center={[22.5, 79.5]}
          zoom={4.5}
          scrollWheelZoom={false}
          className="h-full w-full"
        >
          <TileLayer
            attribution="Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ"
            url={DEFAULT_BASE_TILE_URL}
            maxZoom={16}
          />
          {!import.meta.env.VITE_BASEMAP_TILE_URL && (
            <TileLayer url={DEFAULT_REF_TILE_URL} maxZoom={16} />
          )}

          {INDIA_CITIES.map((city) => {
            const pm25 = cityPm25Map[city.id];
            const isSelected = city.id === selectedCityId;
            const color = getPm25Color(pm25);
            return (
              <CircleMarker
                key={city.id}
                center={[city.latitude, city.longitude]}
                radius={isSelected ? 13 : 9}
                pathOptions={{
                  color: isSelected ? "#ffffff" : color,
                  weight: isSelected ? 2.5 : 1.5,
                  fillColor: color,
                  fillOpacity: 0.78,
                }}
                eventHandlers={{
                  click: () => onSelectCity(city),
                }}
              >
                <Popup>
                  <div className="text-xs space-y-1">
                    <div className="font-bold text-white">
                      {city.name}, {city.state}
                    </div>
                    <div className="text-slate-200">
                      Status: <strong>{getLaymanAirLabel(pm25)}</strong>
                    </div>
                    <div className="text-slate-400">
                      PM2.5: {pm25 !== undefined ? `${pm25.toFixed(1)} µg/m³` : "Loading..."}
                    </div>
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}

          {INDIA_RIVER_BASINS.map((basin) => {
            const isSelected = basin.id === selectedBasinId;
            return (
              <CircleMarker
                key={basin.id}
                center={[basin.latitude, basin.longitude]}
                radius={isSelected ? 11 : 7}
                pathOptions={{
                  color: isSelected ? "#ffffff" : "#22d3ee",
                  weight: isSelected ? 2.5 : 1.5,
                  fillColor: "#06b6d4",
                  fillOpacity: 0.6,
                }}
                eventHandlers={{
                  click: () => onSelectBasin(basin),
                }}
              >
                <Popup>
                  <div className="text-xs space-y-1">
                    <div className="font-bold text-cyan-300">
                      {basin.river} River @ {basin.city}
                    </div>
                    <div>Click to view 14-day flood outlook</div>
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}

          {eonetEvents.map((ev) => (
            <CircleMarker
              key={ev.id}
              center={[ev.latitude, ev.longitude]}
              radius={8}
              pathOptions={{
                color: "#fbbf24",
                weight: 2,
                fillColor: "#f59e0b",
                fillOpacity: 0.85,
              }}
            >
              <Popup>
                <div className="text-xs space-y-1">
                  <div className="font-bold text-amber-300">{ev.category}</div>
                  <div>{ev.title}</div>
                </div>
              </Popup>
            </CircleMarker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
}
