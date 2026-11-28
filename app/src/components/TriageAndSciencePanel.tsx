import { useState } from "react";
import {
  AlertTriangle,
  Cloud,
  Cpu,
  Database,
  Eye,
  Flame,
  Loader2,
  ShieldAlert,
  Sparkles,
  Waves,
  Wind,
} from "lucide-react";
import {
  CRISIS_PRESETS,
  type ActivityLevel,
  type CitizenProfile,
  type CrisisPreset,
  type MaskType,
  type SensitivityGroup,
} from "../data/indiaStations";
import type {
  CloudSynthesisResponse,
  EdgeTriageResponse,
  SavedRegionalBrief,
} from "../services/hybridAIService";
import type {
  AnonymizedCloudPayload,
  FloodAnomalyResult,
  WhoDoseResult,
} from "../services/scientificEngine";

interface TriageAndSciencePanelProps {
  cityName: string;
  basinName: string;
  profile: CitizenProfile;
  onChangeProfile: (next: CitizenProfile) => void;
  onApplyPreset: (preset: CrisisPreset) => void;
  dose: WhoDoseResult;
  flood: FloodAnomalyResult;
  anonymizedPreview: AnonymizedCloudPayload;
  edgeResponse: EdgeTriageResponse | null;
  cloudResponse: CloudSynthesisResponse | null;
  recentBriefs: SavedRegionalBrief[];
  loadingEdge: boolean;
  loadingCloud: boolean;
  onRunEdgeTriage: () => void;
  onRunCloudSynthesis: () => void;
}

export function TriageAndSciencePanel({
  cityName,
  basinName,
  profile,
  onChangeProfile,
  onApplyPreset,
  dose,
  flood,
  anonymizedPreview,
  edgeResponse,
  cloudResponse,
  recentBriefs,
  loadingEdge,
  loadingCloud,
  onRunEdgeTriage,
  onRunCloudSynthesis,
}: TriageAndSciencePanelProps) {
  const [showPayloadProof, setShowPayloadProof] = useState(false);

  return (
    <div className="space-y-4">
      {/* One-Click Crisis Presets */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-400" />
            <h2 className="text-sm font-semibold text-white">
              One-Click India Crisis Scenarios
            </h2>
          </div>
          <span className="text-xs text-slate-400">
            Zero-login live demo presets — auto-loads telemetry & hybrid routing
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {CRISIS_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onApplyPreset(preset)}
              className="text-left rounded-xl border border-slate-800 bg-slate-950/70 hover:border-cyan-500/60 hover:bg-slate-900 p-3 transition cursor-pointer"
            >
              <div className="text-xs font-semibold text-cyan-300 mb-1">
                {preset.title}
              </div>
              <div className="text-[11px] text-slate-400 leading-relaxed">
                {preset.subtitle}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Deterministic Scientific Telemetry Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Live PM2.5 ({cityName})</span>
            <Wind className="h-4 w-4 text-rose-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-white">
            {dose.pm25UgM3} <span className="text-xs font-normal text-slate-400">µg/m³</span>
          </div>
          <div className="text-[11px] text-rose-300 mt-1">
            {dose.band} · {dose.who24hRatio}× WHO 24h limit
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Inhaled Dose ({profile.exposureMinutes}m)</span>
            <Flame className="h-4 w-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-white">
            {dose.inhaledMassUg} <span className="text-xs font-normal text-slate-400">µg</span>
          </div>
          <div className="text-[11px] text-emerald-300 mt-1">
            N95 saves {dose.doseReductionWithN95Ug} µg · ~{dose.dailyCigaretteEquivalent} cig/d eq
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>{basinName} Peak</span>
            <Waves className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-white">
            {flood.peakForecastM3s}{" "}
            <span className="text-xs font-normal text-slate-400">m³/s</span>
          </div>
          <div className="text-[11px] text-cyan-300 mt-1">
            {flood.alertLevel} · Z={flood.zScore} ({flood.surgePercent >= 0 ? "+" : ""}
            {flood.surgePercent}%)
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Privacy Boundary</span>
            <ShieldAlert className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-mono text-emerald-300">
            0 KB PII
          </div>
          <div className="text-[11px] text-slate-300 mt-1">
            {anonymizedPreview.redactedFieldsCount} local PII fields stripped before cloud
          </div>
        </div>
      </div>

      {/* Private Local Profile Controls + Split-Brain AI Outputs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Citizen Exposure & PII Form (stays 100% local) */}
        <div className="lg:col-span-4 rounded-2xl border border-emerald-500/30 bg-slate-900/80 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-emerald-300">
              Private Citizen Context (On-Device Only)
            </h3>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              NEVER SENT TO CLOUD
            </span>
          </div>

          <div className="space-y-2.5 text-xs">
            <label className="block">
              <span className="text-slate-400">Patient / Citizen Identifier (PII)</span>
              <input
                type="text"
                value={profile.patientLabel}
                onChange={(e) =>
                  onChangeProfile({ ...profile, patientLabel: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-100"
              />
            </label>

            <label className="block">
              <span className="text-slate-400">Local Contact / Shelter Note (PII)</span>
              <input
                type="text"
                value={profile.emergencyContactNote}
                onChange={(e) =>
                  onChangeProfile({
                    ...profile,
                    emergencyContactNote: e.target.value,
                  })
                }
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-slate-100"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="text-slate-400">Sensitivity</span>
                <select
                  value={profile.sensitivity}
                  onChange={(e) =>
                    onChangeProfile({
                      ...profile,
                      sensitivity: e.target.value as SensitivityGroup,
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-100"
                >
                  <option value="general">General Adult</option>
                  <option value="asthma_copd">Asthma / COPD</option>
                  <option value="elderly_cardiac">Elderly / Cardiac</option>
                  <option value="child_outdoor">Child Outdoor</option>
                </select>
              </label>

              <label className="block">
                <span className="text-slate-400">Activity</span>
                <select
                  value={profile.activity}
                  onChange={(e) =>
                    onChangeProfile({
                      ...profile,
                      activity: e.target.value as ActivityLevel,
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-100"
                >
                  <option value="resting">Resting (0.48 m³/h)</option>
                  <option value="walking">Walking (1.2 m³/h)</option>
                  <option value="cycling_labor">Cycling/Labor (2.4 m³/h)</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="text-slate-400">Mask Filtration</span>
                <select
                  value={profile.mask}
                  onChange={(e) =>
                    onChangeProfile({
                      ...profile,
                      mask: e.target.value as MaskType,
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-slate-100"
                >
                  <option value="none">No Mask (0%)</option>
                  <option value="cloth">Cloth (25%)</option>
                  <option value="surgical">Surgical (45%)</option>
                  <option value="n95">N95 / FFP2 (95%)</option>
                </select>
              </label>

              <label className="block">
                <span className="text-slate-400">
                  Exposure: {profile.exposureMinutes} min
                </span>
                <input
                  type="range"
                  min={10}
                  max={240}
                  step={5}
                  value={profile.exposureMinutes}
                  onChange={(e) =>
                    onChangeProfile({
                      ...profile,
                      exposureMinutes: Number(e.target.value),
                    })
                  }
                  className="mt-2.5 w-full accent-emerald-400"
                />
              </label>
            </div>
          </div>

          <div className="pt-2 flex flex-col gap-2">
            <button
              type="button"
              onClick={onRunEdgeTriage}
              disabled={loadingEdge}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-semibold text-xs py-2.5 px-3 transition cursor-pointer"
            >
              {loadingEdge ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Cpu className="h-4 w-4" />
              )}
              <span>Run Personal Edge Triage (Gemini Nano / Hybrid)</span>
            </button>

            <button
              type="button"
              onClick={onRunCloudSynthesis}
              disabled={loadingCloud}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-slate-950 font-semibold text-xs py-2.5 px-3 transition cursor-pointer"
            >
              {loadingCloud ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Cloud className="h-4 w-4" />
              )}
              <span>Run Anonymized Cloud Synthesis (App Check)</span>
            </button>
          </div>
        </div>

        {/* Right: Split-Brain AI Outputs & Privacy Proof */}
        <div className="lg:col-span-8 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Edge Output Card */}
            <div className="rounded-2xl border border-emerald-500/30 bg-slate-900/80 p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                    <Cpu className="h-4 w-4" />
                    <span>Edge Personal Triage</span>
                  </div>
                  {edgeResponse && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-200">
                      {edgeResponse.source} · {edgeResponse.latencyMs}ms
                    </span>
                  )}
                </div>

                <div className="text-xs text-slate-200 whitespace-pre-wrap leading-relaxed min-h-[140px]">
                  {edgeResponse
                    ? edgeResponse.text
                    : "Click 'Run Personal Edge Triage' or select any crisis preset above."}
                </div>
              </div>

              {edgeResponse?.diagnosticNote && (
                <div className="mt-3 pt-2 border-t border-slate-800 flex items-start gap-1.5 text-[11px] text-amber-300">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                  <span>{edgeResponse.diagnosticNote}</span>
                </div>
              )}
            </div>

            {/* Cloud Output Card */}
            <div className="rounded-2xl border border-sky-500/30 bg-slate-900/80 p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-300">
                    <Cloud className="h-4 w-4" />
                    <span>Cloud Regional Synthesis</span>
                  </div>
                  {cloudResponse && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-200">
                      {cloudResponse.source} · {cloudResponse.latencyMs}ms
                    </span>
                  )}
                </div>

                <div className="text-xs text-slate-200 whitespace-pre-wrap leading-relaxed min-h-[140px]">
                  {cloudResponse
                    ? cloudResponse.text
                    : "Click 'Run Anonymized Cloud Synthesis' to generate regional advisories protected by App Check."}
                </div>
              </div>

              <div className="mt-3 pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                <button
                  type="button"
                  onClick={() => setShowPayloadProof((v) => !v)}
                  className="inline-flex items-center gap-1 text-sky-300 hover:underline cursor-pointer"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>
                    {showPayloadProof ? "Hide" : "Inspect"} Zero-PII Cloud Payload
                  </span>
                </button>
                {cloudResponse?.savedToFirestore && (
                  <span className="inline-flex items-center gap-1 text-emerald-300">
                    <Database className="h-3 w-3" /> Saved to Firestore
                  </span>
                )}
              </div>
            </div>
          </div>

          {showPayloadProof && (
            <div className="rounded-xl border border-slate-700 bg-slate-950 p-3">
              <div className="text-[11px] font-mono text-emerald-300 mb-1">
                Exact JSON Payload Permitted to Leave Device (piiIncluded: false):
              </div>
              <pre className="text-[11px] font-mono text-slate-300 overflow-x-auto">
                {JSON.stringify(anonymizedPreview, null, 2)}
              </pre>
            </div>
          )}

          {recentBriefs.length > 0 && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-3">
              <div className="text-xs font-semibold text-slate-300 mb-2 flex items-center gap-1.5">
                <Database className="h-3.5 w-3.5 text-cyan-400" />
                <span>Recent Anonymized Briefs Synced in Cloud Firestore</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {recentBriefs.map((brief) => (
                  <div
                    key={brief.id}
                    className="rounded-lg border border-slate-800 bg-slate-950/70 p-2 text-[11px]"
                  >
                    <div className="flex justify-between font-semibold text-cyan-300">
                      <span>
                        {brief.city} · {brief.aqiBand} ({brief.pm25UgM3} µg/m³)
                      </span>
                      <span className="text-slate-500">{brief.createdAtLabel}</span>
                    </div>
                    <p className="text-slate-400 line-clamp-2 mt-1">{brief.summary}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
