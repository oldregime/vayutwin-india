import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, Satellite } from "lucide-react";
import {
  appCheckStatus,
  DEFAULT_ROUTING_CONFIG,
  isFirebaseConfigured,
  loadRemoteRoutingConfig,
  type RemoteRoutingConfig,
} from "./config/firebase";
import {
  CRISIS_PRESETS,
  INDIA_CITIES,
  INDIA_RIVER_BASINS,
  type CitizenProfile,
  type CrisisPreset,
  type IndiaCityStation,
  type IndiaRiverBasin,
} from "./data/indiaStations";
import {
  checkChromeNanoAvailability,
  fetchRecentRegionalBriefs,
  runCloudRegionalSynthesis,
  runEdgePersonalTriage,
  type ChromeNanoStatus,
  type CloudSynthesisResponse,
  type EdgeTriageResponse,
  type SavedRegionalBrief,
} from "./services/hybridAIService";
import {
  fetchIndiaAirQuality,
  fetchIndiaEonetHazards,
  fetchIndiaRiverFlood,
  type AirQualitySnapshot,
  type EonetSnapshot,
  type RiverFloodSnapshot,
} from "./services/publicTelemetryService";
import {
  buildAnonymizedCloudPayload,
  computeFloodAnomaly,
  computeWhoInhalationDose,
} from "./services/scientificEngine";
import { IndiaGeospatialMap } from "./components/IndiaGeospatialMap";
import { SplitBrainHud } from "./components/SplitBrainHud";
import { TelemetryCharts } from "./components/TelemetryCharts";
import { TriageAndSciencePanel } from "./components/TriageAndSciencePanel";

export default function App() {
  const [selectedCity, setSelectedCity] = useState<IndiaCityStation>(
    INDIA_CITIES[0],
  );
  const [selectedBasin, setSelectedBasin] = useState<IndiaRiverBasin>(
    INDIA_RIVER_BASINS[2],
  );
  const [profile, setProfile] = useState<CitizenProfile>(
    CRISIS_PRESETS[0].profile,
  );
  const [simulateBlackout, setSimulateBlackout] = useState(false);
  const [strictOnDeviceOnly, setStrictOnDeviceOnly] = useState(false);

  const [cityPm25Map, setCityPm25Map] = useState<Record<string, number>>({});
  const [airQuality, setAirQuality] = useState<AirQualitySnapshot | null>(null);
  const [floodData, setFloodData] = useState<RiverFloodSnapshot | null>(null);
  const [eonet, setEonet] = useState<EonetSnapshot | null>(null);
  const [telemetryError, setTelemetryError] = useState<string | null>(null);
  const [loadingTelemetry, setLoadingTelemetry] = useState(false);

  const [nanoStatus, setNanoStatus] = useState<ChromeNanoStatus>({
    supported: false,
    statusLabel: "Probing Chrome Prompt API...",
  });
  const [routingConfig, setRoutingConfig] = useState<RemoteRoutingConfig>(
    DEFAULT_ROUTING_CONFIG,
  );

  const [edgeResponse, setEdgeResponse] = useState<EdgeTriageResponse | null>(
    null,
  );
  const [cloudResponse, setCloudResponse] =
    useState<CloudSynthesisResponse | null>(null);
  const [recentBriefs, setRecentBriefs] = useState<SavedRegionalBrief[]>([]);
  const [loadingEdge, setLoadingEdge] = useState(false);
  const [loadingCloud, setLoadingCloud] = useState(false);

  useEffect(() => {
    checkChromeNanoAvailability().then(setNanoStatus);
    loadRemoteRoutingConfig().then(setRoutingConfig);
    fetchRecentRegionalBriefs().then(setRecentBriefs);
  }, []);

  const refreshTelemetry = useCallback(
    async (
      city: IndiaCityStation,
      basin: IndiaRiverBasin,
      offline: boolean,
    ) => {
      setLoadingTelemetry(true);
      setTelemetryError(null);
      try {
        const [aq, flood, hazards] = await Promise.all([
          fetchIndiaAirQuality(city.id, city.latitude, city.longitude, offline),
          fetchIndiaRiverFlood(
            basin.id,
            basin.latitude,
            basin.longitude,
            offline,
          ),
          fetchIndiaEonetHazards(offline),
        ]);
        setAirQuality(aq);
        setFloodData(flood);
        setEonet(hazards);
        setCityPm25Map((prev) => ({
          ...prev,
          [city.id]: aq.current.pm2_5,
        }));

        // Warm map bubbles across all 8 Indian cities asynchronously
        if (!offline) {
          Promise.allSettled(
            INDIA_CITIES.filter((c) => c.id !== city.id).map((c) =>
              fetchIndiaAirQuality(c.id, c.latitude, c.longitude, false).then(
                (snap) => ({ id: c.id, pm25: snap.current.pm2_5 }),
              ),
            ),
          ).then((results) => {
            const updates: Record<string, number> = {};
            for (const r of results) {
              if (r.status === "fulfilled") {
                updates[r.value.id] = r.value.pm25;
              }
            }
            setCityPm25Map((prev) => ({ ...prev, ...updates }));
          });
        }
      } catch (err) {
        setTelemetryError(
          err instanceof Error ? err.message : "Failed to load live telemetry",
        );
      } finally {
        setLoadingTelemetry(false);
      }
    },
    [],
  );

  useEffect(() => {
    refreshTelemetry(selectedCity, selectedBasin, simulateBlackout);
  }, [selectedCity, selectedBasin, simulateBlackout, refreshTelemetry]);

  const dose = useMemo(
    () =>
      computeWhoInhalationDose({
        pm25UgM3: airQuality?.current.pm2_5 ?? 0,
        activity: profile.activity,
        mask: profile.mask,
        exposureMinutes: profile.exposureMinutes,
        sensitivity: profile.sensitivity,
      }),
    [airQuality, profile],
  );

  const floodAnomaly = useMemo(
    () =>
      computeFloodAnomaly(
        floodData?.rawTimes ?? [],
        floodData?.rawDischarges ?? [],
      ),
    [floodData],
  );

  const anonymizedPreview = useMemo(
    () =>
      buildAnonymizedCloudPayload({
        cityName: selectedCity.name,
        state: selectedCity.state,
        pm25UgM3: airQuality?.current.pm2_5 ?? 0,
        pm10UgM3: airQuality?.current.pm10 ?? 0,
        europeanAqi: airQuality?.current.european_aqi ?? 0,
        dose,
        profile,
        basinName: selectedBasin.name,
        floodAnomaly,
        activeIndiaHazardsCount: eonet?.indiaEvents.length ?? 0,
      }),
    [
      selectedCity,
      selectedBasin,
      airQuality,
      dose,
      profile,
      floodAnomaly,
      eonet,
    ],
  );

  const handleRunEdgeTriage = async () => {
    setLoadingEdge(true);
    try {
      const res = await runEdgePersonalTriage({
        cityName: selectedCity.name,
        profile,
        dose,
        flood: floodAnomaly,
        strictOnDeviceOnly,
        simulateBlackout,
        cloudModelName: routingConfig.cloudModelName,
      });
      setEdgeResponse(res);
    } finally {
      setLoadingEdge(false);
    }
  };

  const handleRunCloudSynthesis = async () => {
    setLoadingCloud(true);
    try {
      const res = await runCloudRegionalSynthesis({
        cityName: selectedCity.name,
        state: selectedCity.state,
        pm25UgM3: airQuality?.current.pm2_5 ?? 0,
        pm10UgM3: airQuality?.current.pm10 ?? 0,
        europeanAqi: airQuality?.current.european_aqi ?? 0,
        dose,
        profile,
        basinName: selectedBasin.name,
        floodAnomaly,
        activeIndiaHazardsCount: eonet?.indiaEvents.length ?? 0,
        hazardTitles: eonet?.indiaEvents.map((e) => e.title) ?? [],
        cloudModelName: routingConfig.cloudModelName,
        simulateBlackout,
      });
      setCloudResponse(res);
      if (res.savedToFirestore) {
        fetchRecentRegionalBriefs().then(setRecentBriefs);
      }
    } finally {
      setLoadingCloud(false);
    }
  };

  const handleApplyPreset = (preset: CrisisPreset) => {
    const city =
      INDIA_CITIES.find((c) => c.id === preset.cityId) ?? INDIA_CITIES[0];
    const basin =
      INDIA_RIVER_BASINS.find((b) => b.id === preset.basinId) ??
      INDIA_RIVER_BASINS[0];
    setSelectedCity(city);
    setSelectedBasin(basin);
    setProfile(preset.profile);
    setSimulateBlackout(preset.simulateBlackout);
    setStrictOnDeviceOnly(preset.strictOnDeviceOnly);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <SplitBrainHud
        nanoStatus={nanoStatus}
        appCheckStatus={appCheckStatus}
        isFirebaseConfigured={isFirebaseConfigured}
        remoteConfigSource={routingConfig.source}
        cloudModelName={routingConfig.cloudModelName}
        simulateBlackout={simulateBlackout}
        onToggleBlackout={() => setSimulateBlackout((v) => !v)}
        strictOnDeviceOnly={strictOnDeviceOnly}
        onToggleStrictLocal={() => setStrictOnDeviceOnly((v) => !v)}
        lastEdgeSource={edgeResponse?.source ?? null}
        lastEdgeLatencyMs={edgeResponse?.latencyMs ?? null}
        lastCloudLatencyMs={cloudResponse?.latencyMs ?? null}
      />

      <main className="max-w-7xl w-full mx-auto px-4 py-5 space-y-5 flex-1">
        {/* Station Selector + NASA EONET Banner */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 px-4 py-3">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="flex items-center gap-2">
              <span className="text-slate-400">City AQ Station:</span>
              <select
                value={selectedCity.id}
                onChange={(e) => {
                  const found = INDIA_CITIES.find(
                    (c) => c.id === e.target.value,
                  );
                  if (found) setSelectedCity(found);
                }}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-white font-medium"
              >
                {INDIA_CITIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.state})
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-2">
              <span className="text-slate-400">River Basin:</span>
              <select
                value={selectedBasin.id}
                onChange={(e) => {
                  const found = INDIA_RIVER_BASINS.find(
                    (b) => b.id === e.target.value,
                  );
                  if (found) setSelectedBasin(found);
                }}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-white font-medium"
              >
                {INDIA_RIVER_BASINS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.river} @ {b.city}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 text-amber-300">
              <Satellite className="h-3.5 w-3.5" />
              NASA EONET India Hazards:{" "}
              <strong className="font-mono">
                {eonet?.indiaEvents.length ?? 0}
              </strong>
              <span className="text-slate-500">
                ({eonet?.totalGlobalOpen ?? 0} global tracked)
              </span>
            </span>

            <button
              type="button"
              onClick={() =>
                refreshTelemetry(selectedCity, selectedBasin, simulateBlackout)
              }
              disabled={loadingTelemetry}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-200 hover:border-slate-500 cursor-pointer"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loadingTelemetry ? "animate-spin" : ""}`}
              />
              <span>Refresh Live Feeds</span>
            </button>
          </div>
        </div>

        {telemetryError && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
            Telemetry Notice: {telemetryError}
          </div>
        )}

        <TriageAndSciencePanel
          cityName={selectedCity.name}
          basinName={selectedBasin.name}
          profile={profile}
          onChangeProfile={setProfile}
          onApplyPreset={handleApplyPreset}
          dose={dose}
          flood={floodAnomaly}
          anonymizedPreview={anonymizedPreview}
          edgeResponse={edgeResponse}
          cloudResponse={cloudResponse}
          recentBriefs={recentBriefs}
          loadingEdge={loadingEdge}
          loadingCloud={loadingCloud}
          onRunEdgeTriage={handleRunEdgeTriage}
          onRunCloudSynthesis={handleRunCloudSynthesis}
        />

        <IndiaGeospatialMap
          selectedCityId={selectedCity.id}
          selectedBasinId={selectedBasin.id}
          cityPm25Map={cityPm25Map}
          eonetEvents={eonet?.indiaEvents ?? []}
          onSelectCity={(c) => setSelectedCity(c)}
          onSelectBasin={(b) => setSelectedBasin(b)}
        />

        <TelemetryCharts
          cityName={selectedCity.name}
          basinName={selectedBasin.name}
          airQuality={airQuality}
          floodData={floodData}
        />
      </main>

      <footer className="border-t border-slate-900 py-3 px-4 text-center text-[11px] text-slate-500">
        VayuTwin India · Apache-2.0 Open Source · Live Public Telemetry: Open-Meteo AQ, GloFAS Flood & NASA EONET · Hybrid Edge-Cloud via Firebase AI Logic
      </footer>
    </div>
  );
}
