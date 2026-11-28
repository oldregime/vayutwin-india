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
            Live India Geospatial Telemetry Map
          </h2>
          <p className="text-xs text-slate-400">
            Click any city (PM2.5 plume), river basin (GloFAS), or NASA EONET hazard pin
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-slate-300">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-fuchsia-500" /> Severe PM2.5
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" /> River Basin
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> NASA EONET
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
            <TileLayer
              url={DEFAULT_REF_TILE_URL}
              maxZoom={16}
            />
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
                  fillOpacity: 0.72,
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
                    <div>
                      Live PM2.5:{" "}
                      <span className="font-mono font-semibold">
                        {pm25 !== undefined ? `${pm25.toFixed(1)} µg/m³` : "Loading..."}
                      </span>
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
                  fillOpacity: 0.55,
                }}
                eventHandlers={{
                  click: () => onSelectBasin(basin),
                }}
              >
                <Popup>
                  <div className="text-xs space-y-1">
                    <div className="font-bold text-cyan-300">{basin.name}</div>
                    <div>
                      {basin.river} @ {basin.city}
                    </div>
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
