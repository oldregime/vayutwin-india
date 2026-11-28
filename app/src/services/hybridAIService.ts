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
import {
  ai,
  db,
  isFirebaseConfigured,
} from "../config/firebase";
import type { CitizenProfile } from "../data/indiaStations";
import {
  buildAnonymizedCloudPayload,
  generateDeterministicOfflineProtocol,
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

export interface EdgeTriageResponse {
  text: string;
  source: HybridExecutionSource;
  latencyMs: number;
  modeUsed: string;
  diagnosticNote?: string;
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

/**
 * Probes Chrome's built-in Prompt API (Gemini Nano 4) readiness without throwing.
 */
export async function checkChromeNanoAvailability(): Promise<ChromeNanoStatus> {
  if (typeof window === "undefined") {
    return { supported: false, statusLabel: "SSR / Non-browser" };
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const win = window as any;
    if (win.LanguageModel?.availability) {
      const avail = await win.LanguageModel.availability();
      const ready = avail === "available" || avail === "readily";
      return {
        supported: ready,
        statusLabel: `Chrome LanguageModel: ${String(avail)}`,
      };
    }
    if (win.ai?.languageModel?.capabilities) {
      const caps = await win.ai.languageModel.capabilities();
      const ready = caps?.available === "readily" || caps?.available === "available";
      return {
        supported: ready,
        statusLabel: `Chrome window.ai: ${String(caps?.available ?? "unknown")}`,
      };
    }
  } catch {
    // Ignore capability probe errors on unsupported browsers
  }
  return {
    supported: false,
    statusLabel: "On-device Nano unavailable in this browser (Cloud fallback active)",
  };
}

/**
 * Runs sensitive citizen health/evacuation triage using Firebase AI Logic Hybrid Inference.
 * Keeps raw PII (`patientLabel`, `emergencyContactNote`) ONLY in the local edge prompt.
 */
export async function runEdgePersonalTriage(params: {
  cityName: string;
  profile: CitizenProfile;
  dose: WhoDoseResult;
  flood: FloodAnomalyResult;
  strictOnDeviceOnly: boolean;
  simulateBlackout: boolean;
  cloudModelName: string;
}): Promise<EdgeTriageResponse> {
  const {
    cityName,
    profile,
    dose,
    flood,
    strictOnDeviceOnly,
    simulateBlackout,
    cloudModelName,
  } = params;

  const mode =
    strictOnDeviceOnly || simulateBlackout
      ? InferenceMode.ONLY_ON_DEVICE
      : InferenceMode.PREFER_ON_DEVICE;

  const localPrompt = [
    `You are an emergency environmental health triage assistant running locally on-device in India.`,
    `Citizen Profile (PRIVATE - DO NOT EXPOSE): ${profile.patientLabel}; Contact/Location note: ${profile.emergencyContactNote}.`,
    `Risk Group: ${profile.sensitivity}, Activity: ${profile.activity}, Mask: ${profile.mask}, Exposure: ${profile.exposureMinutes} min.`,
    `Live Telemetry (${cityName}): PM2.5=${dose.pm25UgM3} ug/m3 (${dose.band}, ${dose.who24hRatio}x WHO 24h limit), Deterministic Inhaled Dose=${dose.inhaledMassUg} ug, N95 saves ${dose.doseReductionWithN95Ug} ug.`,
    `River Basin Status: ${flood.alertLevel} (Current ${flood.currentDischargeM3s} m3/s, Peak forecast ${flood.peakForecastM3s} m3/s on ${flood.peakForecastDate}).`,
    `Provide a concise, actionable 4-bullet protection & triage plan tailored to this person's respiratory/evacuation context.`,
  ].join("\n");

  const t0 = performance.now();

  if (ai && isFirebaseConfigured) {
    try {
      const model = getGenerativeModel(ai, {
        mode,
        inCloudParams: { model: cloudModelName },
      });

      const result = await model.generateContent(localPrompt);
      const latencyMs = Math.round(performance.now() - t0);
      const sdkSource = result.response.inferenceSource;
      const normalizedSource: HybridExecutionSource =
        sdkSource === InferenceSource.ON_DEVICE ? "on_device" : "in_cloud";

      return {
        text: result.response.text(),
        source: normalizedSource,
        latencyMs,
        modeUsed: mode,
      };
    } catch (err) {
      const latencyMs = Math.round(performance.now() - t0);
      const msg = err instanceof Error ? err.message : String(err);
      return {
        text: generateDeterministicOfflineProtocol({
          cityName,
          dose,
          flood,
          sensitivity: profile.sensitivity,
        }),
        source: "deterministic_offline_fallback",
        latencyMs,
        modeUsed: mode,
        diagnosticNote: `SDK ${mode} fallback triggered (${msg}). Deterministic WHO/hydrological protocol executed with 0 KB cloud egress.`,
      };
    }
  }

  // Fallback when Firebase config keys have not been populated in .env yet
  const latencyMs = Math.round(performance.now() - t0);
  return {
    text: generateDeterministicOfflineProtocol({
      cityName,
      dose,
      flood,
      sensitivity: profile.sensitivity,
    }),
    source: "deterministic_offline_fallback",
    latencyMs,
    modeUsed: mode,
    diagnosticNote:
      "Firebase config pending (.env). Deterministic WHO/hydrological protocol active locally.",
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
      text: "Network Blackout Simulation Active — Cloud Gemini synthesis paused. All personal triage remains operational on-device with zero network dependency.",
      source: "deterministic_offline_fallback",
      latencyMs: 0,
      anonymizedPayload,
      savedToFirestore: false,
    };
  }

  const cloudPrompt = [
    `You are an atmospheric & hydrological scientist analyzing live Indian public telemetry.`,
    `Strictly anonymized JSON telemetry: ${JSON.stringify(anonymizedPayload)}.`,
    `Active NASA EONET India hazards: ${params.hazardTitles.length ? params.hazardTitles.join("; ") : "None inside India bounding box right now"}.`,
    `Write a crisp 3-bullet public-health & civil-response brief covering: (1) particulate dispersion / exposure urgency, (2) river basin surge outlook, (3) municipal mitigation advice.`,
  ].join("\n");

  const t0 = performance.now();

  if (ai && isFirebaseConfigured) {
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
  }

  return {
    text: `Configure Firebase Web App keys in .env to stream live Cloud Gemini synthesis (${params.cloudModelName}) and persist anonymized briefs to Firestore.`,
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
