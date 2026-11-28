import { useCallback, useEffect, useMemo, useState } from "react";
import { MapPin, RefreshCw, Satellite } from "lucide-react";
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
  askVayuTwinLaymanQuestion,
  checkChromeNanoAvailability,
  fetchRecentRegionalBriefs,
  generateLaymanSummaryAndTips,
  runCloudRegionalSynthesis,
  type ChromeNanoStatus,
  type CloudSynthesisResponse,
  type LaymanQaResponse,
  type LaymanSummaryAndTips,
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
  findCleanestOutdoorWindow,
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
    statusLabel: "Checking browser AI...",
  });
  const [routingConfig, setRoutingConfig] = useState<RemoteRoutingConfig>(
    DEFAULT_ROUTING_CONFIG,
  );

  const [summaryAndTips, setSummaryAndTips] =
    useState<LaymanSummaryAndTips | null>(null);
  const [qaResponse, setQaResponse] = useState<LaymanQaResponse | null>(null);
  const [cloudResponse, setCloudResponse] =
    useState<CloudSynthesisResponse | null>(null);
  const [recentBriefs, setRecentBriefs] = useState<SavedRegionalBrief[]>([]);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [loadingQa, setLoadingQa] = useState(false);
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
        7,
        selectedBasin.nominalFlowM3s,
      ),
    [floodData, selectedBasin.nominalFlowM3s],
  );

  const cleanestWindow = useMemo(
    () => findCleanestOutdoorWindow(airQuality?.hourly ?? []),
    [airQuality],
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

  const runSummary = useCallback(async () => {
    if (!airQuality || !floodData) return;
    setLoadingSummary(true);
    try {
      const res = await generateLaymanSummaryAndTips({
        cityName: selectedCity.name,
        basinName: selectedBasin.name,
        profile,
        dose,
        flood: floodAnomaly,
        hazardsCount: eonet?.indiaEvents.length ?? 0,
        hazardTitles: eonet?.indiaEvents.map((e) => e.title) ?? [],
        strictOnDeviceOnly,
        simulateBlackout,
        cloudModelName: routingConfig.cloudModelName,
      });
      setSummaryAndTips(res);
    } finally {
      setLoadingSummary(false);
    }
  }, [
    airQuality,
    floodData,
    selectedCity.name,
    selectedBasin.name,
    profile,
    dose,
    floodAnomaly,
    eonet,
    strictOnDeviceOnly,
    simulateBlackout,
    routingConfig.cloudModelName,
  ]);

  useEffect(() => {
    if (!airQuality || !floodData) return;
    const timer = window.setTimeout(() => {
      void runSummary();
    }, 700);
    return () => window.clearTimeout(timer);
  }, [runSummary, airQuality, floodData]);

  const handleAskQuestion = async (question: string) => {
    setLoadingQa(true);
    try {
      const windowLabel = cleanestWindow
        ? `${cleanestWindow.startLabel}-${cleanestWindow.endLabel} (${cleanestWindow.avgPm25} ug/m3)`
        : "Midday hours";
      const res = await askVayuTwinLaymanQuestion({
        question,
        cityName: selectedCity.name,
        basinName: selectedBasin.name,
        profile,
        dose,
        flood: floodAnomaly,
        cleanestWindowLabel: windowLabel,
        strictOnDeviceOnly,
        simulateBlackout,
        cloudModelName: routingConfig.cloudModelName,
      });
      setQaResponse(res);
    } finally {
      setLoadingQa(false);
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

  const handleSelectCity = (city: IndiaCityStation) => {
    setSelectedCity(city);
    const matchingBasin = INDIA_RIVER_BASINS.find((b) => b.id === city.basinId);
    if (matchingBasin) setSelectedBasin(matchingBasin);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <SplitBrainHud
        nanoStatus={nanoStatus}
        simulateBlackout={simulateBlackout}
        onToggleBlackout={() => setSimulateBlackout((v) => !v)}
        strictOnDeviceOnly={strictOnDeviceOnly}
        onToggleStrictLocal={() => setStrictOnDeviceOnly((v) => !v)}
        lastEdgeSource={summaryAndTips?.source ?? null}
        lastEdgeLatencyMs={summaryAndTips?.latencyMs ?? null}
      />

      <main className="max-w-7xl w-full mx-auto px-4 py-5 space-y-5 flex-1">
        {/* Quick City Chips + Live Refresh */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-xs text-slate-400 mr-1">
              <MapPin className="h-3.5 w-3.5 text-emerald-400" /> City:
            </span>
            {INDIA_CITIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => handleSelectCity(c)}
                className={`px-3 py-1 rounded-full text-xs font-medium border transition cursor-pointer ${
                  selectedCity.id === c.id
                    ? "bg-white text-slate-950 border-white font-semibold"
                    : "bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600"
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 text-amber-300">
              <Satellite className="h-3.5 w-3.5" />
              India Alerts: <strong>{eonet?.indiaEvents.length ?? 0}</strong>
            </span>
            <button
              type="button"
              onClick={() =>
                refreshTelemetry(selectedCity, selectedBasin, simulateBlackout)
              }
              disabled={loadingTelemetry}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-slate-200 hover:border-slate-500 cursor-pointer"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loadingTelemetry ? "animate-spin" : ""}`}
              />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {telemetryError && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
            Notice: {telemetryError}
          </div>
        )}

        <TriageAndSciencePanel
          cityName={selectedCity.name}
          selectedCityId={selectedCity.id}
          basinName={selectedBasin.name}
          cityPm25Map={cityPm25Map}
          onSelectCity={handleSelectCity}
          profile={profile}
          onChangeProfile={setProfile}
          onApplyPreset={handleApplyPreset}
          dose={dose}
          flood={floodAnomaly}
          cleanestWindow={cleanestWindow}
          anonymizedPreview={anonymizedPreview}
          summaryAndTips={summaryAndTips}
          qaResponse={qaResponse}
          cloudResponse={cloudResponse}
          recentBriefs={recentBriefs}
          loadingSummary={loadingSummary}
          loadingQa={loadingQa}
          loadingCloud={loadingCloud}
          onRefreshSummary={() => void runSummary()}
          onAskQuestion={(q) => void handleAskQuestion(q)}
          onRunCloudSynthesis={handleRunCloudSynthesis}
          nanoStatus={nanoStatus}
          appCheckStatus={appCheckStatus}
          isFirebaseConfigured={isFirebaseConfigured}
          remoteConfigSource={routingConfig.source}
          cloudModelName={routingConfig.cloudModelName}
        />

        <IndiaGeospatialMap
          selectedCityId={selectedCity.id}
          selectedBasinId={selectedBasin.id}
          cityPm25Map={cityPm25Map}
          eonetEvents={eonet?.indiaEvents ?? []}
          onSelectCity={handleSelectCity}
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
        VayuTwin India · Apache-2.0 Open Source · Live Public Telemetry: Open-Meteo & NASA EONET · Hybrid Edge-Cloud via Firebase AI Logic
      </footer>
    </div>
  );
}
