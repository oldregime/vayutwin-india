import {
  getGenerativeModel,
  InferenceMode,
  InferenceSource,
} from "firebase/ai";
import {
  addDoc,
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
} from "firebase/firestore";
import { ai, db, isFirebaseConfigured } from "../config/firebase";
import type { CitizenProfile } from "../data/indiaStations";
import {
  buildAnonymizedCloudPayload,
  type AnonymizedCloudPayload,
  type FloodAnomalyResult,
  type WhoDoseResult,
} from "./scientificEngine";

export type HybridExecutionSource =
  | "on_device"
  | "in_cloud"
  | "deterministic_offline_fallback";

export interface ChromeNanoStatus {
  supported: boolean;
  statusLabel: string;
}

export interface LaymanSummaryAndTips {
  headline: string;
  plainSummary: string;
  tips: string[];
  source: HybridExecutionSource;
  latencyMs: number;
  modeUsed: string;
  diagnosticNote?: string;
  needsConsoleActivation?: boolean;
}

export interface LaymanQaResponse {
  question: string;
  answer: string;
  source: HybridExecutionSource;
  latencyMs: number;
  needsConsoleActivation?: boolean;
}

export interface CloudSynthesisResponse {
  text: string;
  source: HybridExecutionSource;
  latencyMs: number;
  anonymizedPayload: AnonymizedCloudPayload;
  savedToFirestore: boolean;
}

export interface SavedRegionalBrief {
  id: string;
  city: string;
  aqiBand: string;
  pm25UgM3: number;
  summary: string;
  source: string;
  createdAtLabel: string;
}

export async function checkChromeNanoAvailability(): Promise<ChromeNanoStatus> {
  if (typeof window === "undefined") {
    return { supported: false, statusLabel: "Non-browser environment" };
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const win = window as any;
    if (win.LanguageModel?.availability) {
      const avail = await win.LanguageModel.availability();
      const ready = avail === "available" || avail === "readily";
      return {
        supported: ready,
        statusLabel: ready
          ? "On-Device Gemini Nano Ready"
          : `Chrome Nano (${String(avail)})`,
      };
    }
    if (win.ai?.languageModel?.capabilities) {
      const caps = await win.ai.languageModel.capabilities();
      const ready =
        caps?.available === "readily" || caps?.available === "available";
      return {
        supported: ready,
        statusLabel: ready
          ? "On-Device Gemini Nano Ready"
          : `Chrome Nano (${String(caps?.available ?? "unavailable")})`,
      };
    }
  } catch {
    // Ignore capability probe errors on unsupported browsers
  }
  return {
    supported: false,
    statusLabel: "Cloud Gemini Active (Browser Nano Not Installed)",
  };
}

function buildLaymanFallback(params: {
  cityName: string;
  basinName: string;
  profile: CitizenProfile;
  dose: WhoDoseResult;
  flood: FloodAnomalyResult;
  hazardsCount: number;
  modeUsed: string;
  latencyMs: number;
  diagnosticNote?: string;
}): LaymanSummaryAndTips {
  const { cityName, basinName, profile, dose, flood, hazardsCount } = params;

  const airDesc =
    dose.pm25UgM3 <= 30
      ? `The air in ${cityName} is clean and safe today (${dose.pm25UgM3} µg/m³).`
      : dose.pm25UgM3 <= 60
        ? `Air quality in ${cityName} is moderate (${dose.pm25UgM3} µg/m³), slightly above ideal health levels.`
        : dose.pm25UgM3 <= 120
          ? `Air quality in ${cityName} is unhealthy (${dose.pm25UgM3} µg/m³, ${dose.who24hRatio}× the WHO safe limit). Sensitive groups will feel irritation outdoors.`
          : `Air quality in ${cityName} is severe (${dose.pm25UgM3} µg/m³, ${dose.who24hRatio}× the WHO safe limit). Breathing outside without protection delivers a heavy particle load.`;

  const riverDesc =
    flood.alertLevel === "Normal"
      ? `Nearby ${basinName} water levels are steady (${flood.currentDischargeM3s} m³/s) with no flood surge expected.`
      : `${basinName} shows a ${flood.alertLevel.toLowerCase()} (+${flood.surgePercent}% forecast peak on ${flood.peakForecastDate}).`;

  const hazardDesc =
    hazardsCount > 0
      ? ` NASA satellites are currently tracking ${hazardsCount} active regional hazard(s) in India.`
      : "";

  const headline =
    dose.pm25UgM3 > 120
      ? `Stay Protected in ${cityName}: Heavy Air Pollution Today`
      : flood.alertLevel === "Critical" || flood.alertLevel === "Surge Watch"
        ? `Flood Watch Near ${basinName}: Plan Safe Routes`
        : dose.pm25UgM3 > 60
          ? `Moderate-to-Unhealthy Air in ${cityName}: Limit Heavy Outdoor Effort`
          : `Conditions Look Good in ${cityName}`;

  const tips: string[] = [];

  if (dose.recommendedMask === "n95" && profile.mask !== "n95") {
    tips.push(
      `Wear an N95 mask for your ${profile.exposureMinutes}-minute trip — it cuts inhaled smoke particles by 95% (saving ${dose.doseReductionWithN95Ug} µg).`,
    );
  } else if (profile.mask === "n95") {
    tips.push(
      `Great choice wearing an N95 mask — your inhaled particle load drops from ${dose.unmaskedMassUg} µg down to just ${dose.inhaledMassUg} µg.`,
    );
  } else {
    tips.push(
      `Outdoor air is breathable for short trips; keep a light mask handy only near heavy traffic.`,
    );
  }

  if (profile.sensitivity !== "general" && dose.pm25UgM3 > 60) {
    tips.push(
      `Because this profile is sensitive (${profile.sensitivity.replace("_", " ")}), move exercise indoors and keep any prescribed inhaler or medication close by.`,
    );
  } else if (dose.pm25UgM3 > 90) {
    tips.push(
      `Avoid brisk outdoor workouts during peak traffic; morning/evening calm winds trap smog near street level.`,
    );
  } else {
    tips.push(
      `Normal outdoor errands are fine, and ventilating rooms during midday breeze helps keep indoor air fresh.`,
    );
  }

  if (dose.pm25UgM3 > 90) {
    tips.push(
      `Keep windows closed at home during hazy hours and run a fan/air purifier or damp-mop floors to reduce settled dust.`,
    );
  } else {
    tips.push(
      `Stay hydrated and check hourly updates if wind speeds drop later tonight.`,
    );
  }

  if (flood.alertLevel === "Normal") {
    tips.push(
      `River & flood check: ${basinName} flow is stable. No flood-related travel disruptions are indicated right now.`,
    );
  } else {
    tips.push(
      `Flood preparedness: ${basinName} is at ${flood.alertLevel}. Keep phones charged, store clean drinking water, and avoid low-lying riverbanks.`,
    );
  }

  return {
    headline,
    plainSummary: `${airDesc} ${riverDesc}${hazardDesc}`,
    tips,
    source: "deterministic_offline_fallback",
    latencyMs: params.latencyMs,
    modeUsed: params.modeUsed,
    diagnosticNote: params.diagnosticNote,
  };
}

function parseGeminiStructuredSummary(
  rawText: string,
  fallbackHeadline: string,
): { headline: string; plainSummary: string; tips: string[] } {
  const cleaned = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  try {
    const parsed = JSON.parse(cleaned) as {
      headline?: string;
      summary?: string;
      tips?: string[];
    };
    if (
      typeof parsed.summary === "string" &&
      Array.isArray(parsed.tips) &&
      parsed.tips.length > 0
    ) {
      return {
        headline: parsed.headline || fallbackHeadline,
        plainSummary: parsed.summary,
        tips: parsed.tips.map((t) => String(t).trim()).filter(Boolean).slice(0, 5),
      };
    }
  } catch {
    // Fall back to line-based parsing if Gemini returned plain prose/bullets
  }

  const lines = rawText
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const bulletLines = lines
    .filter((l) => /^([-*•]|\d+[.)])\s+/.test(l))
    .map((l) => l.replace(/^([-*•]|\d+[.)])\s+/, "").replace(/\*\*/g, ""));
  const proseLines = lines.filter((l) => !/^([-*•]|\d+[.)])\s+/.test(l));

  return {
    headline: fallbackHeadline,
    plainSummary: proseLines.slice(0, 2).join(" ") || rawText.slice(0, 260),
    tips: bulletLines.length ? bulletLines.slice(0, 4) : lines.slice(0, 4),
  };
}

/**
 * Generates a plain-English summary of everything (air, river flood, hazards) + 4 practical tips
 * using Firebase AI Logic Hybrid Inference (on-device Nano first, cloud Gemini fallback).
 */
export async function generateLaymanSummaryAndTips(params: {
  cityName: string;
  basinName: string;
  profile: CitizenProfile;
  dose: WhoDoseResult;
  flood: FloodAnomalyResult;
  hazardsCount: number;
  hazardTitles: string[];
  strictOnDeviceOnly: boolean;
  simulateBlackout: boolean;
  cloudModelName: string;
}): Promise<LaymanSummaryAndTips> {
  const {
    cityName,
    basinName,
    profile,
    dose,
    flood,
    hazardsCount,
    hazardTitles,
    strictOnDeviceOnly,
    simulateBlackout,
    cloudModelName,
  } = params;

  const mode =
    strictOnDeviceOnly || simulateBlackout
      ? InferenceMode.ONLY_ON_DEVICE
      : InferenceMode.PREFER_ON_DEVICE;

  const prompt = [
    `You are a friendly, clear public-health & weather advisor in India speaking to a regular person with zero science background.`,
    `Never use jargon like "Z-score", "ug/m3", "GloFAS", or "PII". Translate numbers into simple everyday meaning.`,
    `Context (PRIVATE - stays on-device): Person=${profile.patientLabel}; Risk=${profile.sensitivity}; Activity=${profile.activity}; Mask=${profile.mask}; TimeOutside=${profile.exposureMinutes} mins.`,
    `City=${cityName}, Air=${dose.band} (PM2.5 is ${dose.who24hRatio}x safe limit, mask=${profile.mask}, N95 saves ${dose.doseReductionWithN95Ug} micrograms).`,
    `River=${basinName}, Flood status=${flood.alertLevel} (${flood.surgePercent}% vs recent normal).`,
    `Active India satellite alerts=${hazardsCount} (${hazardTitles.slice(0, 2).join(", ") || "none"}).`,
    `Return ONLY valid JSON with exact keys:`,
    `{"headline":"short 6-9 word takeaway","summary":"2 clear plain-English sentences explaining air, flood, and overall safety right now","tips":["practical tip 1","practical tip 2","practical tip 3","practical tip 4"]}`,
  ].join("\n");

  const t0 = performance.now();

  if (ai && isFirebaseConfigured) {
    try {
      const model = getGenerativeModel(ai, {
        mode,
        inCloudParams: { model: cloudModelName },
      });
      const result = await model.generateContent(prompt);
      const latencyMs = Math.round(performance.now() - t0);
      const sdkSource = result.response.inferenceSource;
      const source: HybridExecutionSource =
        sdkSource === InferenceSource.ON_DEVICE ? "on_device" : "in_cloud";

      const fallbackBase = buildLaymanFallback({
        cityName,
        basinName,
        profile,
        dose,
        flood,
        hazardsCount,
        modeUsed: mode,
        latencyMs,
      });
      const parsed = parseGeminiStructuredSummary(
        result.response.text(),
        fallbackBase.headline,
      );

      return {
        headline: parsed.headline,
        plainSummary: parsed.plainSummary,
        tips: parsed.tips,
        source,
        latencyMs,
        modeUsed: mode,
      };
    } catch (err) {
      const latencyMs = Math.round(performance.now() - t0);
      const msg = err instanceof Error ? err.message : String(err);
      const needsConsoleActivation =
        msg.includes("genai-config-not-found") ||
        msg.includes("genai config not found");
      return {
        ...buildLaymanFallback({
          cityName,
          basinName,
          profile,
          dose,
          flood,
          hazardsCount,
          modeUsed: mode,
          latencyMs,
          diagnosticNote: needsConsoleActivation
            ? "Cloud Gemini requires 1-click activation in Firebase Console -> AI Logic -> Get Started (Gemini Developer API)."
            : `Hybrid mode (${mode}) used local offline safety engine (${msg}).`,
        }),
        needsConsoleActivation,
      };
    }
  }

  return buildLaymanFallback({
    cityName,
    basinName,
    profile,
    dose,
    flood,
    hazardsCount,
    modeUsed: mode,
    latencyMs: Math.round(performance.now() - t0),
  });
}

/**
 * Answers an everyday citizen question in plain English via Firebase AI Logic Hybrid Inference.
 */
export async function askVayuTwinLaymanQuestion(params: {
  question: string;
  cityName: string;
  basinName: string;
  profile: CitizenProfile;
  dose: WhoDoseResult;
  flood: FloodAnomalyResult;
  cleanestWindowLabel: string;
  strictOnDeviceOnly: boolean;
  simulateBlackout: boolean;
  cloudModelName: string;
}): Promise<LaymanQaResponse> {
  const {
    question,
    cityName,
    basinName,
    profile,
    dose,
    flood,
    cleanestWindowLabel,
    strictOnDeviceOnly,
    simulateBlackout,
    cloudModelName,
  } = params;

  const mode =
    strictOnDeviceOnly || simulateBlackout
      ? InferenceMode.ONLY_ON_DEVICE
      : InferenceMode.PREFER_ON_DEVICE;

  const prompt = [
    `Answer this everyday question in 2-3 friendly, jargon-free sentences:`,
    `Question: "${question}"`,
    `Private context (stays on-device): ${profile.patientLabel}, risk=${profile.sensitivity}, mask=${profile.mask}, time=${profile.exposureMinutes}m.`,
    `City=${cityName}, Air=${dose.band} (${dose.who24hRatio}x WHO safe limit), Cleanest window today=${cleanestWindowLabel}.`,
    `River=${basinName}, Flood status=${flood.alertLevel}.`,
  ].join("\n");

  const t0 = performance.now();
  if (ai && isFirebaseConfigured) {
    try {
      const model = getGenerativeModel(ai, {
        mode,
        inCloudParams: { model: cloudModelName },
      });
      const result = await model.generateContent(prompt);
      const latencyMs = Math.round(performance.now() - t0);
      const sdkSource = result.response.inferenceSource;
      return {
        question,
        answer: result.response.text(),
        source: sdkSource === InferenceSource.ON_DEVICE ? "on_device" : "in_cloud",
        latencyMs,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const needsConsoleActivation =
        msg.includes("genai-config-not-found") ||
        msg.includes("genai config not found");
      const offlineAnswer =
        dose.pm25UgM3 > 90
          ? `In ${cityName}, air pollution is currently ${dose.band} (${dose.who24hRatio}× the safe limit). Keep outdoor time short, wear an N95 mask, and aim for the cleanest window (${cleanestWindowLabel}). ${basinName} flood status is ${flood.alertLevel}.`
          : `Conditions in ${cityName} are ${dose.band} (${dose.who24hRatio}× the safe limit) and ${basinName} flood status is ${flood.alertLevel}. The cleanest outdoor window is ${cleanestWindowLabel}.`;
      return {
        question,
        answer: offlineAnswer,
        source: "deterministic_offline_fallback",
        latencyMs: Math.round(performance.now() - t0),
        needsConsoleActivation,
      };
    }
  }

  return {
    question,
    answer: `In ${cityName}, air is ${dose.band} and ${basinName} is ${flood.alertLevel}. Best outdoor window: ${cleanestWindowLabel}.`,
    source: "deterministic_offline_fallback",
    latencyMs: Math.round(performance.now() - t0),
  };
}

/**
 * Runs regional cloud synthesis ONLY on anonymized scientific telemetry (never raw PII),
 * guarded by Firebase App Check and persisted to Cloud Firestore.
 */
export async function runCloudRegionalSynthesis(params: {
  cityName: string;
  state: string;
  pm25UgM3: number;
  pm10UgM3: number;
  europeanAqi: number;
  dose: WhoDoseResult;
  profile: CitizenProfile;
  basinName: string;
  floodAnomaly: FloodAnomalyResult;
  activeIndiaHazardsCount: number;
  hazardTitles: string[];
  cloudModelName: string;
  simulateBlackout: boolean;
}): Promise<CloudSynthesisResponse> {
  const anonymizedPayload = buildAnonymizedCloudPayload({
    cityName: params.cityName,
    state: params.state,
    pm25UgM3: params.pm25UgM3,
    pm10UgM3: params.pm10UgM3,
    europeanAqi: params.europeanAqi,
    dose: params.dose,
    profile: params.profile,
    basinName: params.basinName,
    floodAnomaly: params.floodAnomaly,
    activeIndiaHazardsCount: params.activeIndiaHazardsCount,
  });

  if (params.simulateBlackout) {
    return {
      text: "Offline Blackout is active — Cloud updates are paused while your personal safety tips continue working offline on your device.",
      source: "deterministic_offline_fallback",
      latencyMs: 0,
      anonymizedPayload,
      savedToFirestore: false,
    };
  }

  const cloudPrompt = [
    `Write a short, plain-English community bulletin for ${params.cityName} (${params.state}) using ONLY this anonymized summary: ${JSON.stringify(anonymizedPayload)}.`,
    `Active India satellite hazards: ${params.hazardTitles.length ? params.hazardTitles.join("; ") : "None"}.`,
    `Keep it to 3 simple bullet points anyone can understand: (1) Air safety today, (2) Flood/water outlook, (3) Community action tip.`,
  ].join("\n");

  const t0 = performance.now();

  if (ai && isFirebaseConfigured) {
    try {
      const model = getGenerativeModel(ai, {
        mode: InferenceMode.PREFER_IN_CLOUD,
        inCloudParams: { model: params.cloudModelName },
      });

      const result = await model.generateContent(cloudPrompt);
      const latencyMs = Math.round(performance.now() - t0);
      const text = result.response.text();
      const sdkSource = result.response.inferenceSource;
      const normalizedSource: HybridExecutionSource =
        sdkSource === InferenceSource.ON_DEVICE ? "on_device" : "in_cloud";

      let savedToFirestore = false;
      if (db) {
        try {
          await addDoc(collection(db, "regional_briefs"), {
            city: anonymizedPayload.city,
            state: anonymizedPayload.state,
            aqiBand: anonymizedPayload.aqiBand,
            pm25UgM3: anonymizedPayload.pm25UgM3,
            floodZScore: anonymizedPayload.floodZScore,
            summary: text,
            source: normalizedSource,
            piiIncluded: false,
            createdAt: serverTimestamp(),
          });
          savedToFirestore = true;
        } catch (err) {
          console.warn("[VayuTwin] Firestore write skipped:", err);
        }
      }

      return {
        text,
        source: normalizedSource,
        latencyMs,
        anonymizedPayload,
        savedToFirestore,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return {
        text: `Cloud Gemini check needed (${msg}). Make sure Gemini Developer API is enabled in Firebase Console -> AI Logic.`,
        source: "deterministic_offline_fallback",
        latencyMs: Math.round(performance.now() - t0),
        anonymizedPayload,
        savedToFirestore: false,
      };
    }
  }

  return {
    text: "Firebase configuration missing. Add keys in .env.local to sync Cloud Gemini bulletins.",
    source: "deterministic_offline_fallback",
    latencyMs: Math.round(performance.now() - t0),
    anonymizedPayload,
    savedToFirestore: false,
  };
}

export async function fetchRecentRegionalBriefs(): Promise<SavedRegionalBrief[]> {
  if (!db || !isFirebaseConfigured) return [];
  try {
    const q = query(
      collection(db, "regional_briefs"),
      orderBy("createdAt", "desc"),
      limit(4),
    );
    const snap = await getDocs(q);
    return snap.docs.map((doc) => {
      const d = doc.data();
      return {
        id: doc.id,
        city: String(d.city ?? "India"),
        aqiBand: String(d.aqiBand ?? "N/A"),
        pm25UgM3: Number(d.pm25UgM3 ?? 0),
        summary: String(d.summary ?? ""),
        source: String(d.source ?? "in_cloud"),
        createdAtLabel: d.createdAt?.toDate
          ? d.createdAt.toDate().toLocaleTimeString("en-IN", {
              hour: "2-digit",
              minute: "2-digit",
            })
          : "Recent",
      };
    });
  } catch {
    return [];
  }
}
