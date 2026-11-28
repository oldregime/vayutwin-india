import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  AirQualitySnapshot,
  RiverFloodSnapshot,
} from "../services/publicTelemetryService";
import { WHO_24H_PM25_GUIDELINE_UG_M3 } from "../services/scientificEngine";

interface TelemetryChartsProps {
  cityName: string;
  basinName: string;
  airQuality: AirQualitySnapshot | null;
  floodData: RiverFloodSnapshot | null;
}

export function TelemetryCharts({
  cityName,
  basinName,
  airQuality,
  floodData,
}: TelemetryChartsProps) {
  const aqData = airQuality?.hourly.slice(0, 24) ?? [];
  const riverData = floodData?.series ?? [];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-sm font-semibold text-white">
              Next 24 Hours: Air Quality in {cityName}
            </h3>
            <p className="text-xs text-slate-400">
              Lower is cleaner — dashed green line shows the WHO Safe Air Target
            </p>
          </div>
          {airQuality?.fromCache && (
            <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
              Saved Offline Data
            </span>
          )}
        </div>

        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={aqData}>
              <defs>
                <linearGradient id="pm25Grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.5} />
                  <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis
                dataKey="label"
                stroke="#64748b"
                tick={{ fontSize: 10 }}
                interval={3}
              />
              <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0f172a",
                  borderColor: "#334155",
                  borderRadius: "10px",
                  fontSize: "12px",
                }}
              />
              <ReferenceLine
                y={WHO_24H_PM25_GUIDELINE_UG_M3}
                stroke="#10b981"
                strokeDasharray="4 4"
                label={{
                  value: "Safe Target",
                  fill: "#10b981",
                  fontSize: 10,
                  position: "insideTopRight",
                }}
              />
              <Area
                type="monotone"
                dataKey="pm2_5"
                name="Fine Smoke (PM2.5)"
                stroke="#fb7185"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#pm25Grad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-sm font-semibold text-white">
              River Flood Outlook: {basinName}
            </h3>
            <p className="text-xs text-slate-400">
              Past 7 days + next 14 days of river water flow (spikes show flood risk)
            </p>
          </div>
          {floodData?.fromCache && (
            <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
              Saved Offline Data
            </span>
          )}
        </div>

        <div className="h-52 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={riverData}>
              <defs>
                <linearGradient id="floodGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.5} />
                  <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis
                dataKey="date"
                stroke="#64748b"
                tick={{ fontSize: 10 }}
                tickFormatter={(d: string) => d.slice(5)}
                interval={3}
              />
              <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0f172a",
                  borderColor: "#334155",
                  borderRadius: "10px",
                  fontSize: "12px",
                }}
              />
              <Area
                type="monotone"
                dataKey="dischargeMax"
                name="River Flow (m³/s)"
                stroke="#22d3ee"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#floodGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
