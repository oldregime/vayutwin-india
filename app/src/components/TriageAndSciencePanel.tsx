import { useState } from "react";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Cloud,
  Copy,
  Cpu,
  Database,
  ExternalLink,
  Eye,
  HeartPulse,
  Loader2,
  Lock,
  MessageCircle,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Waves,
  Wind,
} from "lucide-react";
import {
  CRISIS_PRESETS,
  INDIA_CITIES,
  type ActivityLevel,
  type CitizenProfile,
  type CrisisPreset,
  type IndiaCityStation,
  type MaskType,
  type SensitivityGroup,
} from "../data/indiaStations";
import type {
  ChromeNanoStatus,
  CloudSynthesisResponse,
  LaymanQaResponse,
  LaymanSummaryAndTips,
  SavedRegionalBrief,
} from "../services/hybridAIService";
import type {
  AnonymizedCloudPayload,
  CleanestWindowResult,
  FloodAnomalyResult,
  WhoDoseResult,
} from "../services/scientificEngine";

interface TriageAndSciencePanelProps {
  cityName: string;
  selectedCityId: string;
  basinName: string;
  cityPm25Map: Record<string, number>;
  onSelectCity: (city: IndiaCityStation) => void;
  profile: CitizenProfile;
  onChangeProfile: (next: CitizenProfile) => void;
  onApplyPreset: (preset: CrisisPreset) => void;
  dose: WhoDoseResult;
  flood: FloodAnomalyResult;
  cleanestWindow: CleanestWindowResult | null;
  anonymizedPreview: AnonymizedCloudPayload;
  summaryAndTips: LaymanSummaryAndTips | null;
  qaResponse: LaymanQaResponse | null;
  cloudResponse: CloudSynthesisResponse | null;
  recentBriefs: SavedRegionalBrief[];
  loadingSummary: boolean;
  loadingQa: boolean;
  loadingCloud: boolean;
  onRefreshSummary: () => void;
  onAskQuestion: (question: string) => void;
  onRunCloudSynthesis: () => void;
  nanoStatus: ChromeNanoStatus;
  appCheckStatus: "active" | "debug_token" | "unconfigured";
  isFirebaseConfigured: boolean;
  remoteConfigSource: "remote_config" | "local_defaults";
  cloudModelName: string;
}

function getHeroTheme(band: WhoDoseResult["band"]) {
  switch (band) {
    case "Good":
      return {
        border: "border-emerald-500/40",
        bg: "from-emerald-950/70 via-slate-900 to-slate-900",
        badge: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
        verdict: "Air Is Clean & Safe",
      };
    case "Moderate":
      return {
        border: "border-amber-500/40",
        bg: "from-amber-950/50 via-slate-900 to-slate-900",
        badge: "bg-amber-500/20 text-amber-300 border-amber-500/40",
        verdict: "Moderate Air Quality",
      };
    case "Poor":
    case "Very Poor":
      return {
        border: "border-orange-500/50",
        bg: "from-orange-950/60 via-slate-900 to-slate-900",
        badge: "bg-orange-500/20 text-orange-300 border-orange-500/40",
        verdict: "Unhealthy Air — Take Precautions",
      };
    default:
      return {
        border: "border-rose-500/50",
        bg: "from-rose-950/60 via-slate-900 to-slate-900",
        badge: "bg-rose-500/20 text-rose-200 border-rose-500/40",
        verdict: "Severe Pollution — Protect Yourself",
      };
  }
}

const SENSITIVITY_OPTIONS: { id: SensitivityGroup; label: string }[] = [
  { id: "general", label: "Everyone" },
  { id: "asthma_copd", label: "Asthma / Breathing" },
  { id: "elderly_cardiac", label: "Seniors / Heart" },
  { id: "child_outdoor", label: "Kids Outside" },
];

const ACTIVITY_OPTIONS: { id: ActivityLevel; label: string }[] = [
  { id: "resting", label: "Indoors / Resting" },
  { id: "walking", label: "Walking / Errands" },
  { id: "cycling_labor", label: "Cycling / Hard Work" },
];

const MASK_OPTIONS: { id: MaskType; label: string }[] = [
  { id: "none", label: "No Mask" },
  { id: "cloth", label: "Cloth" },
  { id: "surgical", label: "Surgical" },
  { id: "n95", label: "N95 (Best)" },
];

const QUICK_QUESTIONS = [
  "Is it safe for a morning walk right now?",
  "Can kids play outside today?",
  "Should I open windows at home tonight?",
  "Is there any flood danger near me?",
];

export function TriageAndSciencePanel({
  cityName,
  selectedCityId,
  basinName,
  cityPm25Map,
  onSelectCity,
  profile,
  onChangeProfile,
  onApplyPreset,
  dose,
  flood,
  cleanestWindow,
  anonymizedPreview,
  summaryAndTips,
  qaResponse,
  cloudResponse,
  recentBriefs,
  loadingSummary,
  loadingQa,
  loadingCloud,
  onRefreshSummary,
  onAskQuestion,
  onRunCloudSynthesis,
  nanoStatus,
  appCheckStatus,
  isFirebaseConfigured,
  remoteConfigSource,
  cloudModelName,
}: TriageAndSciencePanelProps) {
  const [showTechDrawer, setShowTechDrawer] = useState(false);
  const [showPayloadProof, setShowPayloadProof] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [customQuestion, setCustomQuestion] = useState("");
  const theme = getHeroTheme(dose.band);

  const rankedCities = INDIA_CITIES.map((c) => ({
    city: c,
    pm25: cityPm25Map[c.id],
  })).sort((a, b) => (a.pm25 ?? 9999) - (b.pm25 ?? 9999));

  const handleCopySummary = async () => {
    if (!summaryAndTips) return;
    const shareText = [
      `VayuTwin India — ${cityName} Safety Brief`,
      `${summaryAndTips.headline}`,
      "",
      summaryAndTips.plainSummary,
      "",
      "Top Tips:",
      ...summaryAndTips.tips.map((t, i) => `${i + 1}. ${t}`),
      cleanestWindow
        ? `\nBest Outdoor Window: ${cleanestWindow.startLabel}–${cleanestWindow.endLabel} (~${cleanestWindow.avgPm25} µg/m³)`
        : "",
    ]
      .filter(Boolean)
      .join("\n");
    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return (
    <div className="space-y-5">
      {/* HERO: Layman Verdict + Auto-Generated Gemini Summary & User Tips */}
      <section
        className={`rounded-3xl border ${theme.border} bg-gradient-to-br ${theme.bg} p-5 md:p-6 shadow-2xl`}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: At-a-glance verdict */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`text-xs font-semibold px-3 py-1 rounded-full border ${theme.badge}`}
              >
                {theme.verdict}
              </span>
              <span className="text-xs text-slate-400">
                Live data for <strong className="text-white">{cityName}</strong>
              </span>
            </div>

            <div>
              <h2 className="text-2xl md:text-3xl font-bold text-white leading-tight">
                {summaryAndTips?.headline ?? `Checking conditions in ${cityName}...`}
              </h2>
              <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                {loadingSummary
                  ? "Gemini is summarizing air quality, flood alerts, and practical safety advice for you..."
                  : summaryAndTips?.plainSummary}
              </p>
            </div>

            {cleanestWindow && (
              <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/30 px-3.5 py-2.5 flex items-center gap-2.5 text-xs">
                <Clock className="h-4 w-4 text-emerald-400 shrink-0" />
                <div>
                  <span className="text-emerald-200 font-semibold">
                    Cleanest Window Today:{" "}
                  </span>
                  <span className="text-white font-semibold">
                    {cleanestWindow.startLabel} – {cleanestWindow.endLabel} IST
                  </span>
                  <span className="text-slate-300">
                    {" "}
                    ({cleanestWindow.band}, ~{cleanestWindow.avgPm25} µg/m³)
                  </span>
                </div>
              </div>
            )}

            {/* 3 Simple At-a-Glance Cards */}
            <div className="grid grid-cols-3 gap-2.5 pt-1">
              <div className="rounded-2xl bg-slate-950/70 border border-slate-800/90 p-3">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <Wind className="h-3.5 w-3.5 text-rose-400" />
                  <span>Air Level</span>
                </div>
                <div className="text-lg font-bold text-white mt-1">
                  {dose.band}
                </div>
                <div className="text-[11px] text-slate-400">
                  {dose.who24hRatio}× safe limit
                </div>
              </div>

              <div className="rounded-2xl bg-slate-950/70 border border-slate-800/90 p-3">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <HeartPulse className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Mask Help</span>
                </div>
                <div className="text-lg font-bold text-emerald-300 mt-1">
                  {profile.mask === "n95" ? "95% Blocked" : "Use N95"}
                </div>
                <div className="text-[11px] text-slate-400">
                  Saves {dose.doseReductionWithN95Ug} µg
                </div>
              </div>

              <div className="rounded-2xl bg-slate-950/70 border border-slate-800/90 p-3">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <Waves className="h-3.5 w-3.5 text-cyan-400" />
                  <span>Flood Risk</span>
                </div>
                <div className="text-lg font-bold text-cyan-300 mt-1">
                  {flood.alertLevel}
                </div>
                <div className="text-[11px] text-slate-400 truncate">
                  {basinName}
                </div>
              </div>
            </div>
          </div>

          {/* Right: Gemini Practical Tips for You */}
          <div className="lg:col-span-7 rounded-2xl bg-slate-950/75 border border-slate-800 p-4 md:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-400" />
                <h3 className="text-sm font-semibold text-white">
                  What You Should Do Today (Gemini Summary & Tips)
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopySummary()}
                  disabled={!summaryAndTips}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900 hover:border-slate-500 text-slate-200 font-medium text-xs px-3 py-1.5 transition cursor-pointer"
                >
                  {copiedShare ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedShare ? "Copied!" : "Share Tips"}</span>
                </button>
                <button
                  type="button"
                  onClick={onRefreshSummary}
                  disabled={loadingSummary}
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-semibold text-xs px-3 py-1.5 transition cursor-pointer"
                >
                  {loadingSummary ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                  <span>Update My Tips</span>
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              {loadingSummary ? (
                <div className="py-8 flex items-center justify-center gap-2 text-xs text-slate-400">
                  <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
                  <span>Preparing personalized tips with Hybrid Gemini AI...</span>
                </div>
              ) : (
                (summaryAndTips?.tips ?? []).map((tip, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2.5 rounded-xl bg-slate-900/90 border border-slate-800/80 px-3.5 py-2.5 text-xs md:text-sm text-slate-200 leading-relaxed"
                  >
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{tip}</span>
                  </div>
                ))
              )}
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 flex-wrap gap-2">
              <span className="inline-flex items-center gap-1 text-emerald-300/90">
                <Lock className="h-3 w-3" />
                Your name & health notes stay strictly on your device
              </span>
              {summaryAndTips && (
                <span>
                  {summaryAndTips.source === "on_device"
                    ? "On-Device Gemini Nano"
                    : summaryAndTips.source === "in_cloud"
                      ? "Cloud Gemini (Anonymized)"
                      : "Offline Safety Engine"}{" "}
                  · {summaryAndTips.latencyMs}ms
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Ask Anything Q&A + Live 8-City Ranking */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-slate-900/75 p-4 md:p-5 space-y-3">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-4 w-4 text-sky-400" />
            <h3 className="text-sm font-semibold text-white">
              Ask About Today&apos;s Air or Flood Safety (Hybrid Gemini)
            </h3>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {QUICK_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => onAskQuestion(q)}
                disabled={loadingQa}
                className="text-xs rounded-full border border-slate-700 bg-slate-950 hover:border-sky-400 px-3 py-1 text-slate-300 transition cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!customQuestion.trim()) return;
              onAskQuestion(customQuestion.trim());
              setCustomQuestion("");
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={customQuestion}
              onChange={(e) => setCustomQuestion(e.target.value)}
              placeholder={`Ask anything about ${cityName} today...`}
              className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
            />
            <button
              type="submit"
              disabled={loadingQa || !customQuestion.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-semibold text-xs px-3.5 py-2 cursor-pointer"
            >
              {loadingQa ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              <span>Ask</span>
            </button>
          </form>

          {qaResponse && (
            <div className="rounded-xl border border-sky-500/30 bg-slate-950/90 p-3 text-xs space-y-1">
              <div className="text-sky-300 font-semibold">
                Q: {qaResponse.question}
              </div>
              <p className="text-slate-200 leading-relaxed">{qaResponse.answer}</p>
            </div>
          )}
        </div>

        {/* Live 8-City Air Comparison */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-slate-900/75 p-4 md:p-5 space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-white">
              Live India City Air Ranking (Cleanest First)
            </h3>
            <p className="text-xs text-slate-400">
              Tap any city to inspect its forecast & tips
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {rankedCities.map(({ city, pm25 }) => {
              const active = city.id === selectedCityId;
              const badgeColor =
                pm25 === undefined
                  ? "text-slate-400"
                  : pm25 <= 30
                    ? "text-emerald-300"
                    : pm25 <= 60
                      ? "text-amber-300"
                      : pm25 <= 120
                        ? "text-orange-300"
                        : "text-rose-300";
              return (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => onSelectCity(city)}
                  className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs transition cursor-pointer ${
                    active
                      ? "border-white bg-slate-800 text-white font-semibold"
                      : "border-slate-800 bg-slate-950/80 text-slate-300 hover:border-slate-600"
                  }`}
                >
                  <span className="truncate">{city.name}</span>
                  <span className={`font-mono font-semibold ${badgeColor}`}>
                    {pm25 !== undefined ? `${Math.round(pm25)}` : "…"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Personalize Your Situation (Zero Jargon) + Scenarios */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-slate-900/75 p-4 md:p-5 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h3 className="text-sm font-semibold text-white">
                Tailor Advice to Your Plans
              </h3>
              <p className="text-xs text-slate-400">
                Pick who is going out, what they are doing, and for how long
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-0.5 rounded-full">
              <ShieldCheck className="h-3 w-3" /> Never uploaded
            </span>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <div className="text-slate-400 mb-1.5 font-medium">Who is this for?</div>
              <div className="flex flex-wrap gap-1.5">
                {SENSITIVITY_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      onChangeProfile({ ...profile, sensitivity: opt.id })
                    }
                    className={`px-3 py-1.5 rounded-full border transition cursor-pointer ${
                      profile.sensitivity === opt.id
                        ? "bg-emerald-500 text-slate-950 border-emerald-400 font-semibold"
                        : "bg-slate-950 text-slate-300 border-slate-700 hover:border-slate-500"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="text-slate-400 mb-1.5 font-medium">Activity</div>
                <div className="flex flex-wrap gap-1.5">
                  {ACTIVITY_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        onChangeProfile({ ...profile, activity: opt.id })
                      }
                      className={`px-2.5 py-1.5 rounded-full border transition cursor-pointer ${
                        profile.activity === opt.id
                          ? "bg-sky-500 text-slate-950 border-sky-400 font-semibold"
                          : "bg-slate-950 text-slate-300 border-slate-700 hover:border-slate-500"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-slate-400 mb-1.5 font-medium">Mask Worn</div>
                <div className="flex flex-wrap gap-1.5">
                  {MASK_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeProfile({ ...profile, mask: opt.id })}
                      className={`px-2.5 py-1.5 rounded-full border transition cursor-pointer ${
                        profile.mask === opt.id
                          ? "bg-amber-400 text-slate-950 border-amber-300 font-semibold"
                          : "bg-slate-950 text-slate-300 border-slate-700 hover:border-slate-500"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <label className="block">
                <span className="text-slate-400 font-medium">
                  Time Outside: <strong className="text-white">{profile.exposureMinutes} mins</strong>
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
                  className="mt-2 w-full accent-emerald-400"
                />
              </label>

              <label className="block">
                <span className="text-slate-400 font-medium">
                  Private Personal Note (Stays Local)
                </span>
                <input
                  type="text"
                  value={profile.patientLabel}
                  onChange={(e) =>
                    onChangeProfile({ ...profile, patientLabel: e.target.value })
                  }
                  placeholder="e.g. Mom, asthma inhaler"
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-slate-100"
                />
              </label>
            </div>
          </div>
        </div>

        {/* One-Click Relatable Scenarios */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-slate-900/75 p-4 md:p-5 space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-white">
              Try Real-Life Scenarios (1 Click)
            </h3>
            <p className="text-xs text-slate-400">
              See how VayuTwin adapts to smog, floods, or zero cell signal
            </p>
          </div>
          <div className="space-y-2">
            {CRISIS_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onApplyPreset(preset)}
                className="w-full text-left rounded-xl border border-slate-800 bg-slate-950/80 hover:border-emerald-500/50 hover:bg-slate-900 p-3 transition cursor-pointer"
              >
                <div className="text-xs font-semibold text-emerald-300">
                  {preset.title}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {preset.subtitle}
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Collapsible Judge & Technical Proof Drawer */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/50 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowTechDrawer((v) => !v)}
          className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-slate-900/80 transition cursor-pointer"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
            <Cpu className="h-4 w-4 text-cyan-400" />
            <span>
              Under the Hood: Hybrid AI Telemetry, App Check & Zero-PII Proof (For Judges & Devs)
            </span>
          </div>
          {showTechDrawer ? (
            <ChevronUp className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          )}
        </button>

        {showTechDrawer && (
          <div className="border-t border-slate-800 p-4 space-y-4 text-xs">
            {summaryAndTips?.needsConsoleActivation && (
              <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 flex flex-wrap items-center justify-between gap-2 text-amber-200">
                <span>
                  Cloud Gemini needs 1-click activation in Firebase Console (AI Logic -&gt; Get Started -&gt; Gemini Developer API). Local offline science & Nano fallback work automatically meanwhile.
                </span>
                <a
                  href="https://console.firebase.google.com/project/vayutwin-india-2026/ailogic"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold underline text-amber-100"
                >
                  Open AI Logic Console <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 font-mono text-[11px]">
              <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
                <div className="text-slate-400">Browser Nano Probe</div>
                <div className="text-emerald-300 mt-1">{nanoStatus.statusLabel}</div>
              </div>
              <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
                <div className="text-slate-400">App Check & Remote Config</div>
                <div className="text-sky-300 mt-1">
                  {isFirebaseConfigured ? appCheckStatus : "unconfigured"} ·{" "}
                  {remoteConfigSource} ({cloudModelName})
                </div>
              </div>
              <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
                <div className="text-slate-400">Deterministic Physics Metrics</div>
                <div className="text-amber-300 mt-1">
                  PM2.5={dose.pm25UgM3} µg/m³ · Dose={dose.inhaledMassUg} µg · Flood Z={flood.zScore}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onRunCloudSynthesis}
                disabled={loadingCloud}
                className="inline-flex items-center gap-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-slate-950 font-semibold px-3.5 py-2 transition cursor-pointer"
              >
                {loadingCloud ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Cloud className="h-4 w-4" />
                )}
                <span>Generate Anonymized Cloud Bulletin (Firestore Sync)</span>
              </button>

              <button
                type="button"
                onClick={() => setShowPayloadProof((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sky-300 hover:border-slate-500 cursor-pointer"
              >
                <Eye className="h-4 w-4" />
                <span>{showPayloadProof ? "Hide" : "Inspect"} Zero-PII Cloud JSON</span>
              </button>
            </div>

            {cloudResponse && (
              <div className="rounded-xl border border-sky-500/30 bg-slate-950 p-3 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-sky-300 font-semibold">
                  <span>
                    Cloud Gemini Bulletin ({cloudResponse.source} · {cloudResponse.latencyMs}ms)
                  </span>
                  {cloudResponse.savedToFirestore && (
                    <span className="inline-flex items-center gap-1 text-emerald-300">
                      <Database className="h-3 w-3" /> Saved to Firestore
                    </span>
                  )}
                </div>
                <div className="text-slate-200 whitespace-pre-wrap leading-relaxed">
                  {cloudResponse.text}
                </div>
              </div>
            )}

            {showPayloadProof && (
              <pre className="rounded-xl border border-slate-800 bg-slate-950 p-3 text-[11px] font-mono text-emerald-300 overflow-x-auto">
                {JSON.stringify(anonymizedPreview, null, 2)}
              </pre>
            )}

            {recentBriefs.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {recentBriefs.map((brief) => (
                  <div
                    key={brief.id}
                    className="rounded-lg border border-slate-800 bg-slate-950 p-2.5 text-[11px]"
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
            )}
          </div>
        )}
      </section>
    </div>
  );
}
