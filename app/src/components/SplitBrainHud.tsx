import { Cloud, Cpu, Lock, ShieldCheck, WifiOff, Wind } from "lucide-react";
import type {
  ChromeNanoStatus,
  HybridExecutionSource,
} from "../services/hybridAIService";

interface SplitBrainHudProps {
  nanoStatus: ChromeNanoStatus;
  simulateBlackout: boolean;
  onToggleBlackout: () => void;
  strictOnDeviceOnly: boolean;
  onToggleStrictLocal: () => void;
  lastEdgeSource: HybridExecutionSource | null;
  lastEdgeLatencyMs: number | null;
}

export function SplitBrainHud({
  nanoStatus,
  simulateBlackout,
  onToggleBlackout,
  strictOnDeviceOnly,
  onToggleStrictLocal,
  lastEdgeSource,
  lastEdgeLatencyMs,
}: SplitBrainHudProps) {
  const aiStatusText =
    lastEdgeSource === "on_device"
      ? "Running Privately on Your Device"
      : lastEdgeSource === "in_cloud"
        ? "Powered by Cloud Gemini (Anonymized)"
        : lastEdgeSource === "deterministic_offline_fallback"
          ? "Offline Safety Mode Active"
          : nanoStatus.supported
            ? "On-Device Gemini Ready"
            : "Hybrid AI Ready";

  return (
    <header className="border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 py-3 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-emerald-400 via-teal-400 to-sky-500 flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <Wind className="h-5 w-5 text-slate-950" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg font-bold tracking-tight text-white">
                VayuTwin India
              </h1>
              <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 inline-flex items-center gap-1">
                <ShieldCheck className="h-3 w-3" />
                Zero-Login · Private by Design
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Simple daily air quality, mask advice, and flood safety for Indian cities — works even offline
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium ${
              lastEdgeSource === "in_cloud"
                ? "border-sky-500/40 bg-sky-500/15 text-sky-200"
                : "border-emerald-500/40 bg-emerald-500/15 text-emerald-200"
            }`}
          >
            {lastEdgeSource === "in_cloud" ? (
              <Cloud className="h-3.5 w-3.5" />
            ) : (
              <Cpu className="h-3.5 w-3.5" />
            )}
            <span>{aiStatusText}</span>
            {lastEdgeLatencyMs !== null && lastEdgeLatencyMs > 0 && (
              <span className="opacity-70">({lastEdgeLatencyMs} ms)</span>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleBlackout}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold transition cursor-pointer ${
              simulateBlackout
                ? "border-rose-500 bg-rose-500/20 text-rose-200"
                : "border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500"
            }`}
          >
            <WifiOff className="h-3.5 w-3.5" />
            <span>{simulateBlackout ? "Offline Demo: ON" : "Test Offline Mode"}</span>
          </button>

          <button
            type="button"
            onClick={onToggleStrictLocal}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold transition cursor-pointer ${
              strictOnDeviceOnly
                ? "border-emerald-500 bg-emerald-500/20 text-emerald-200"
                : "border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500"
            }`}
            title="Keep personal info strictly on your device"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>{strictOnDeviceOnly ? "Device-Only Lock: ON" : "Hybrid Auto"}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
