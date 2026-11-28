import type {
  ActivityLevel,
  CitizenProfile,
  MaskType,
  SensitivityGroup,
} from "../data/indiaStations";

/**
 * Standard physiological minute-ventilation rates (m^3 / hour)
 * calibrated from EPA Exposure Factors Handbook / WHO estimates.
 */
export const ACTIVITY_VENTILATION_M3_PER_HR: Record<ActivityLevel, number> = {
  resting: 0.48,
  walking: 1.2,
  cycling_labor: 2.4,
};

/**
 * Effective particulate filtration fraction (0..1) accounting for real-world fit leakage.
 */
export const MASK_FILTRATION_EFFICIENCY: Record<MaskType, number> = {
  none: 0,
  cloth: 0.25,
  surgical: 0.45,
  n95: 0.95,
};

export const WHO_24H_PM25_GUIDELINE_UG_M3 = 15;

export type AqiSeverityBand =
  | "Good"
  | "Moderate"
  | "Poor"
  | "Very Poor"
  | "Severe"
  | "Hazardous";

export interface WhoDoseResult {
  pm25UgM3: number;
  inhaledMassUg: number;
  unmaskedMassUg: number;
  n95ProjectedMassUg: number;
  doseReductionWithN95Ug: number;
  who24hRatio: number;
  /** Epidemiological rule-of-thumb (~22 ug/m^3 for 24h ~= 1 cigarette equivalent) */
  dailyCigaretteEquivalent: number;
  band: AqiSeverityBand;
  recommendedMask: MaskType;
}

export interface FloodAnomalyResult {
  currentDischargeM3s: number;
  baselineMeanM3s: number;
  baselineStdM3s: number;
  peakForecastM3s: number;
  peakForecastDate: string;
  zScore: number;
  surgePercent: number;
  alertLevel: "Normal" | "Elevated" | "Surge Watch" | "Critical";
}

export interface AnonymizedCloudPayload {
  city: string;
  state: string;
  pm25UgM3: number;
  pm10UgM3: number;
  europeanAqi: number;
  aqiBand: AqiSeverityBand;
  sensitivityGroup: SensitivityGroup;
  activity: ActivityLevel;
  mask: MaskType;
  inhaledDoseUg: number;
  riverBasin: string;
  riverAlertLevel: FloodAnomalyResult["alertLevel"];
  floodZScore: number;
  activeIndiaHazardsCount: number;
  /** Always explicit proof that sensitive user identifiers were stripped locally */
  redactedFieldsCount: number;
  piiIncluded: false;
}

/**
 * Classifies PM2.5 concentration (ug/m^3) using Indian CPCB / WHO-calibrated severity bands.
 */
export function classifyPm25Band(pm25: number): AqiSeverityBand {
  if (pm25 <= 30) return "Good";
  if (pm25 <= 60) return "Moderate";
  if (pm25 <= 90) return "Poor";
  if (pm25 <= 120) return "Very Poor";
  if (pm25 <= 250) return "Severe";
  return "Hazardous";
}

/**
 * Deterministically computes inhaled PM2.5 particulate mass in micrograms:
 *   Dose = C_pm25 * V_E * (t_min / 60) * (1 - eta_mask) * sensitivity_factor
 */
export function computeWhoInhalationDose(params: {
  pm25UgM3: number;
  activity: ActivityLevel;
  mask: MaskType;
  exposureMinutes: number;
  sensitivity: SensitivityGroup;
}): WhoDoseResult {
  const safePm25 = Math.max(0, params.pm25UgM3);
  const hours = Math.max(0, params.exposureMinutes) / 60;
  const ventilation = ACTIVITY_VENTILATION_M3_PER_HR[params.activity];
  const filtration = MASK_FILTRATION_EFFICIENCY[params.mask];

  const unmaskedMassUg = safePm25 * ventilation * hours;
  const inhaledMassUg = unmaskedMassUg * (1 - filtration);
  const n95ProjectedMassUg = unmaskedMassUg * (1 - MASK_FILTRATION_EFFICIENCY.n95);
  const doseReductionWithN95Ug = Math.max(0, inhaledMassUg - n95ProjectedMassUg);

  const who24hRatio = Number((safePm25 / WHO_24H_PM25_GUIDELINE_UG_M3).toFixed(2));
  const dailyCigaretteEquivalent = Number(
    ((safePm25 * (1 - filtration)) / 22).toFixed(1),
  );
  const band = classifyPm25Band(safePm25);

  let recommendedMask: MaskType = "none";
  if (
    safePm25 > 60 ||
    (safePm25 > 35 && params.sensitivity !== "general")
  ) {
    recommendedMask = "n95";
  } else if (safePm25 > 30) {
    recommendedMask = "surgical";
  }

  return {
    pm25UgM3: Number(safePm25.toFixed(1)),
    inhaledMassUg: Number(inhaledMassUg.toFixed(1)),
    unmaskedMassUg: Number(unmaskedMassUg.toFixed(1)),
    n95ProjectedMassUg: Number(n95ProjectedMassUg.toFixed(1)),
    doseReductionWithN95Ug: Number(doseReductionWithN95Ug.toFixed(1)),
    who24hRatio,
    dailyCigaretteEquivalent,
    band,
    recommendedMask,
  };
}

/**
 * Computes statistical hydrological surge anomaly comparing forecast peak against recent 7-day baseline
 * AND the river basin's real danger threshold (prevents false alarms on low dry-season trickles).
 */
export function computeFloodAnomaly(
  times: string[],
  discharges: number[],
  pastDaysCount = 7,
  nominalDangerFlowM3s = 500,
): FloodAnomalyResult {
  if (!times.length || !discharges.length) {
    return {
      currentDischargeM3s: 0,
      baselineMeanM3s: 0,
      baselineStdM3s: 0,
      peakForecastM3s: 0,
      peakForecastDate: "N/A",
      zScore: 0,
      surgePercent: 0,
      alertLevel: "Normal",
    };
  }

  const splitIdx = Math.min(pastDaysCount, discharges.length);
  const baseline = discharges.slice(0, splitIdx);
  const forecastSlice = discharges.slice(splitIdx);
  const forecastTimes = times.slice(splitIdx);

  const currentIdx = Math.max(0, splitIdx - 1);
  const currentDischargeM3s = Number((discharges[currentIdx] ?? 0).toFixed(2));

  const baselineMean =
    baseline.reduce((acc, v) => acc + v, 0) / Math.max(1, baseline.length);
  const variance =
    baseline.reduce((acc, v) => acc + (v - baselineMean) ** 2, 0) /
    Math.max(1, baseline.length);
  const baselineStd = Math.sqrt(variance);

  const targetSeries = forecastSlice.length ? forecastSlice : discharges;
  const targetTimes = forecastTimes.length ? forecastTimes : times;

  let peakForecastM3s = targetSeries[0] ?? 0;
  let peakForecastDate = targetTimes[0] ?? "N/A";
  for (let i = 1; i < targetSeries.length; i++) {
    if (targetSeries[i] > peakForecastM3s) {
      peakForecastM3s = targetSeries[i];
      peakForecastDate = targetTimes[i] ?? peakForecastDate;
    }
  }

  const effectiveStd = Math.max(baselineStd, baselineMean * 0.05, 1);
  const zScore = Number(((peakForecastM3s - baselineMean) / effectiveStd).toFixed(2));
  const surgePercent =
    baselineMean > 0
      ? Number((((peakForecastM3s - baselineMean) / baselineMean) * 100).toFixed(1))
      : 0;

  const flowRatio = peakForecastM3s / Math.max(1, nominalDangerFlowM3s);

  let alertLevel: FloodAnomalyResult["alertLevel"] = "Normal";
  if (flowRatio >= 1.0 && (zScore >= 2.0 || surgePercent >= 35)) {
    alertLevel = "Critical";
  } else if (flowRatio >= 0.65 && (zScore >= 1.8 || surgePercent >= 25)) {
    alertLevel = "Surge Watch";
  } else if (flowRatio >= 0.35 && (zScore >= 1.2 || surgePercent >= 15)) {
    alertLevel = "Elevated";
  }

  return {
    currentDischargeM3s,
    baselineMeanM3s: Number(baselineMean.toFixed(2)),
    baselineStdM3s: Number(baselineStd.toFixed(2)),
    peakForecastM3s: Number(peakForecastM3s.toFixed(2)),
    peakForecastDate,
    zScore,
    surgePercent,
    alertLevel,
  };
}

export interface CleanestWindowResult {
  startLabel: string;
  endLabel: string;
  avgPm25: number;
  band: AqiSeverityBand;
}

/**
 * Finds the cleanest consecutive 2-hour window in the next 24 hours of air quality data.
 */
export function findCleanestOutdoorWindow(
  hourly: { label: string; pm2_5: number }[],
): CleanestWindowResult | null {
  const next24 = hourly.slice(0, 24);
  if (next24.length < 2) return null;

  let bestIdx = 0;
  let bestAvg = Number.POSITIVE_INFINITY;
  for (let i = 0; i < next24.length - 1; i++) {
    const avg = (next24[i].pm2_5 + next24[i + 1].pm2_5) / 2;
    if (avg < bestAvg) {
      bestAvg = avg;
      bestIdx = i;
    }
  }

  const roundedAvg = Number(bestAvg.toFixed(1));
  return {
    startLabel: next24[bestIdx].label,
    endLabel: next24[bestIdx + 1].label,
    avgPm25: roundedAvg,
    band: classifyPm25Band(roundedAvg),
  };
}

/**
 * Strips all personally identifiable notes from CitizenProfile before constructing cloud payloads.
 */
export function buildAnonymizedCloudPayload(params: {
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
}): AnonymizedCloudPayload {
  let redactedFieldsCount = 0;
  if (params.profile.patientLabel.trim().length > 0) redactedFieldsCount += 1;
  if (params.profile.emergencyContactNote.trim().length > 0) redactedFieldsCount += 1;

  return {
    city: params.cityName,
    state: params.state,
    pm25UgM3: Number(params.pm25UgM3.toFixed(1)),
    pm10UgM3: Number(params.pm10UgM3.toFixed(1)),
    europeanAqi: Math.round(params.europeanAqi),
    aqiBand: params.dose.band,
    sensitivityGroup: params.profile.sensitivity,
    activity: params.profile.activity,
    mask: params.profile.mask,
    inhaledDoseUg: params.dose.inhaledMassUg,
    riverBasin: params.basinName,
    riverAlertLevel: params.floodAnomaly.alertLevel,
    floodZScore: params.floodAnomaly.zScore,
    activeIndiaHazardsCount: params.activeIndiaHazardsCount,
    redactedFieldsCount,
    piiIncluded: false,
  };
}

/**
 * Deterministic scientific protocol fallback when BOTH network and Chrome Gemini Nano are unavailable.
 */
export function generateDeterministicOfflineProtocol(params: {
  cityName: string;
  dose: WhoDoseResult;
  flood: FloodAnomalyResult;
  sensitivity: SensitivityGroup;
}): string {
  const { cityName, dose, flood, sensitivity } = params;
  const maskAction =
    dose.recommendedMask === "n95"
      ? `Switch immediately to a well-fitted N95/FFP2 respirator (cuts inhaled PM2.5 dose by ${dose.doseReductionWithN95Ug} µg).`
      : dose.recommendedMask === "surgical"
        ? "Use a surgical or N95 mask for prolonged outdoor exposure."
        : "Standard ambient precautions apply; no specialized respirator required.";

  const healthFlag =
    sensitivity !== "general" && dose.pm25UgM3 > 60
      ? `High-risk group (${sensitivity.replace("_", " ")}): avoid strenuous outdoor exertion and keep rescue medication/water accessible.`
      : "Monitor symptoms if exposed for >60 minutes.";

  return [
    `[Deterministic Offline Scientific Protocol — ${cityName}]`,
    `• Air Quality Severity: ${dose.band} (PM2.5: ${dose.pm25UgM3} µg/m³ = ${dose.who24hRatio}x WHO 24h limit).`,
    `• Estimated Inhaled Particulate Dose: ${dose.inhaledMassUg} µg (~${dose.dailyCigaretteEquivalent} cig/day heuristic).`,
    `• Protective Action: ${maskAction}`,
    `• Clinical Precaution: ${healthFlag}`,
    `• River Basin Status: ${flood.alertLevel} (Current ${flood.currentDischargeM3s} m³/s, Peak forecast ${flood.peakForecastM3s} m³/s on ${flood.peakForecastDate}, Z=${flood.zScore}).`,
  ].join("\n");
}
