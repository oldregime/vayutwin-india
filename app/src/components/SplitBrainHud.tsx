import {
  Activity,
  Cloud,
  Cpu,
  Lock,
  Radio,
  ShieldCheck,
  WifiOff,
} from "lucide-react";
import type {
  ChromeNanoStatus,
  HybridExecutionSource,
} from "../services/hybridAIService";

interface SplitBrainHudProps {
  nanoStatus: ChromeNanoStatus;
  appCheckStatus: "active" | "debug_token" | "unconfigured";
  isFirebaseConfigured: boolean;
  remoteConfigSource: "remote_config" | "local_defaults";
  cloudModelName: string;
  simulateBlackout: boolean;
  onToggleBlackout: () => void;
  strictOnDeviceOnly: boolean;
  onToggleStrictLocal: () => void;
  lastEdgeSource: HybridExecutionSource | null;
  lastEdgeLatencyMs: number | null;
  lastCloudLatencyMs: number | null;
}

export function SplitBrainHud({
  nanoStatus,
  appCheckStatus,
  isFirebaseConfigured,
  remoteConfigSource,
  cloudModelName,
  simulateBlackout,
  onToggleBlackout,
  strictOnDeviceOnly,
  onToggleStrictLocal,
  lastEdgeSource,
  lastEdgeLatencyMs,
  lastCloudLatencyMs,
}: SplitBrainHudProps) {
  const sourceBadge =
    lastEdgeSource === "on_device"
      ? {
          label: "ON-DEVICE (Gemini Nano · 0 KB Egress)",
          cls: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
        }
      : lastEdgeSource === "in_cloud"
        ? {
            label: `IN-CLOUD FALLBACK (${cloudModelName})`,
            cls: "border-sky-500/40 bg-sky-500/15 text-sky-300",
          }
        : lastEdgeSource === "deterministic_offline_fallback"
          ? {
              label: "EDGE DETERMINISTIC PROTOCOL (0 KB Egress)",
              cls: "border-amber-500/40 bg-amber-500/15 text-amber-300",
            }
          : {
              label: "HYBRID ENGINE READY",
              cls: "border-slate-700 bg-slate-800/80 text-slate-300",
            };

  return (
    <header className="border-b border-slate-800/90 bg-slate-950/95 backdrop-blur sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 py-3 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-emerald-400 via-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <Activity className="h-5 w-5 text-slate-950" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg font-bold tracking-tight text-white">
                VayuTwin India
              </h1>
              <span className="text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                Firebase AI Logic Hybrid
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Live India Air Quality + GloFAS River Floods + NASA EONET · Privacy-Preserving Edge Triage
            </p>
          </div>
        </div>

        {/* Live Telemetry & Control Toggles */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium ${sourceBadge.cls}`}
            title="Live Firebase AI Logic response.inferenceSource telemetry"
          >
            {lastEdgeSource === "in_cloud" ? (
              <Cloud className="h-3.5 w-3.5" />
            ) : (
              <Cpu className="h-3.5 w-3.5" />
            )}
            <span>{sourceBadge.label}</span>
            {lastEdgeLatencyMs !== null && (
              <span className="opacity-75 font-mono">· {lastEdgeLatencyMs}ms</span>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleBlackout}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer ${
              simulateBlackout
                ? "border-rose-500 bg-rose-500/20 text-rose-200 shadow-sm shadow-rose-500/20"
                : "border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-600"
            }`}
          >
            <WifiOff className="h-3.5 w-3.5" />
            <span>{simulateBlackout ? "Blackout Active (Offline)" : "Simulate Blackout"}</span>
          </button>

          <button
            type="button"
            onClick={onToggleStrictLocal}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer ${
              strictOnDeviceOnly
                ? "border-emerald-500 bg-emerald-500/20 text-emerald-200"
                : "border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-600"
            }`}
            title="Forces InferenceMode.ONLY_ON_DEVICE so raw PII never routes to cloud fallback"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>{strictOnDeviceOnly ? "Strict Local: ON" : "Prefer On-Device"}</span>
          </button>
        </div>
      </div>

      {/* Diagnostic Sub-Strip */}
      <div className="border-t border-slate-900 bg-slate-900/60 px-4 py-1.5">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 font-mono">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1">
              <Cpu className="h-3 w-3 text-cyan-400" />
              {nanoStatus.statusLabel}
            </span>
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3 w-3 text-emerald-400" />
              App Check:{" "}
              {isFirebaseConfigured ? appCheckStatus : "pending .env config"}
            </span>
            <span className="inline-flex items-center gap-1">
              <Radio className="h-3 w-3 text-amber-400" />
              Remote Config: {remoteConfigSource} ({cloudModelName})
            </span>
          </div>
          {lastCloudLatencyMs !== null && (
            <span>Last Cloud Synthesis: {lastCloudLatencyMs}ms</span>
          )}
        </div>
      </div>
    </header>
  );
}
