import { describe, expect, it } from "vitest";
import {
  buildAnonymizedCloudPayload,
  computeFloodAnomaly,
  computeWhoInhalationDose,
  findCleanestOutdoorWindow,
} from "../scientificEngine";
import {
  filterIndiaEonetEvents,
  parseAirQualityPayload,
  parseFloodPayload,
} from "../publicTelemetryService";

describe("Scientific Engine & Telemetry Parsers", () => {
  it("computes WHO PM2.5 inhalation dose and N95 mitigation accurately", () => {
    const res = computeWhoInhalationDose({
      pm25UgM3: 150,
      activity: "cycling_labor", // 2.4 m^3/h
      mask: "none",
      exposureMinutes: 60,
      sensitivity: "asthma_copd",
    });

    // 150 * 2.4 * 1h = 360 ug
    expect(res.unmaskedMassUg).toBe(360);
    expect(res.inhaledMassUg).toBe(360);
    expect(res.n95ProjectedMassUg).toBe(18);
    expect(res.doseReductionWithN95Ug).toBe(342);
    expect(res.who24hRatio).toBe(10);
    expect(res.band).toBe("Severe");
    expect(res.recommendedMask).toBe("n95");
  });

  it("detects real monsoon river surge above basin threshold while ignoring tiny dry-season trickles", () => {
    const times = [
      "2026-11-21",
      "2026-11-22",
      "2026-11-23",
      "2026-11-24",
      "2026-11-25",
      "2026-11-26",
      "2026-11-27",
      "2026-11-28",
      "2026-11-29",
    ];
    // Dry-season Yamuna trickle (11 m3/s vs 850 m3/s danger threshold) -> Normal
    const dryAnomaly = computeFloodAnomaly(
      times,
      [4, 4.1, 4.2, 4, 4.1, 4.2, 4.1, 8, 11.05],
      7,
      850,
    );
    expect(dryAnomaly.alertLevel).toBe("Normal");

    // Monsoon surge above nominal danger threshold -> Critical
    const discharges = [1000, 1020, 980, 1010, 990, 1005, 995, 1400, 1850];
    const anomaly = computeFloodAnomaly(times, discharges, 7, 1500);

    expect(anomaly.baselineMeanM3s).toBe(1000);
    expect(anomaly.peakForecastM3s).toBe(1850);
    expect(anomaly.peakForecastDate).toBe("2026-11-29");
    expect(anomaly.surgePercent).toBe(85);
    expect(anomaly.alertLevel).toBe("Critical");

    const bestWindow = findCleanestOutdoorWindow([
      { label: "08:00", pm2_5: 150 },
      { label: "09:00", pm2_5: 130 },
      { label: "14:00", pm2_5: 60 },
      { label: "15:00", pm2_5: 50 },
    ]);
    expect(bestWindow?.startLabel).toBe("14:00");
    expect(bestWindow?.endLabel).toBe("15:00");
    expect(bestWindow?.avgPm25).toBe(55);
  });

  it("redacts all citizen PII before constructing cloud synthesis payloads", () => {
    const dose = computeWhoInhalationDose({
      pm25UgM3: 120,
      activity: "walking",
      mask: "cloth",
      exposureMinutes: 30,
      sensitivity: "elderly_cardiac",
    });
    const flood = computeFloodAnomaly(["2026-11-28"], [500], 1);
    const payload = buildAnonymizedCloudPayload({
      cityName: "New Delhi",
      state: "Delhi NCR",
      pm25UgM3: 120,
      pm10UgM3: 180,
      europeanAqi: 105,
      dose,
      profile: {
        patientLabel: "Aarav Sharma (Age 67)",
        emergencyContactNote: "+91-98100-55512 Dwarka",
        sensitivity: "elderly_cardiac",
        activity: "walking",
        mask: "cloth",
        exposureMinutes: 30,
      },
      basinName: "Upper Yamuna Basin",
      floodAnomaly: flood,
      activeIndiaHazardsCount: 1,
    });

    const serialized = JSON.stringify(payload);
    expect(serialized).not.toContain("Aarav");
    expect(serialized).not.toContain("98100");
    expect(serialized).not.toContain("Dwarka");
    expect(payload.piiIncluded).toBe(false);
    expect(payload.redactedFieldsCount).toBe(2);
  });

  it("parses Open-Meteo AQ, GloFAS Flood, and NASA EONET India bounding box cleanly", () => {
    const aq = parseAirQualityPayload("delhi", {
      current: { time: "2026-11-28T10:30", pm2_5: 163, pm10: 164.8, european_aqi: 109 },
      hourly: {
        time: ["2026-11-28T10:00", "2026-11-28T11:00"],
        pm2_5: [160, 163],
        pm10: [162, 165],
        ozone: [120, 122],
      },
    });
    expect(aq.current.pm2_5).toBe(163);
    expect(aq.hourly).toHaveLength(2);

    const flood = parseFloodPayload(
      "brahmaputra-guwahati",
      {
        daily: {
          time: ["2026-11-27", "2026-11-28"],
          river_discharge: [8400, 9100],
          river_discharge_max: [8600, 9400],
        },
      },
      1,
    );
    expect(flood.series[1].isForecast).toBe(true);
    expect(flood.series[1].dischargeMax).toBe(9400);

    const eonet = filterIndiaEonetEvents({
      events: [
        {
          id: "E1",
          title: "Bay of Bengal Cyclone",
          categories: [{ title: "Severe Storms" }],
          geometry: [{ date: "2026-11-28", coordinates: [86.5, 16.2] }],
        },
        {
          id: "E2",
          title: "Virginia Wildfire",
          categories: [{ title: "Wildfires" }],
          geometry: [{ date: "2026-11-28", coordinates: [-79.5, 38.4] }],
        },
      ],
    });
    expect(eonet.totalGlobalOpen).toBe(2);
    expect(eonet.indiaEvents).toHaveLength(1);
    expect(eonet.indiaEvents[0].id).toBe("E1");
  });
});
