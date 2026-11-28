export interface IndiaCityStation {
  id: string;
  name: string;
  state: string;
  latitude: number;
  longitude: number;
  basinId: string;
  populationMillions: number;
}

export interface IndiaRiverBasin {
  id: string;
  name: string;
  river: string;
  city: string;
  state: string;
  latitude: number;
  longitude: number;
  /** Indicative seasonal warning threshold in m^3/s for visual context */
  nominalFlowM3s: number;
}

export type ActivityLevel = "resting" | "walking" | "cycling_labor";
export type MaskType = "none" | "cloth" | "surgical" | "n95";
export type SensitivityGroup = "general" | "asthma_copd" | "elderly_cardiac" | "child_outdoor";

export interface CitizenProfile {
  /** Sensitive PII field intentionally kept ONLY on-device and redacted before any cloud call */
  patientLabel: string;
  /** Sensitive contact/ID notes stripped before cloud synthesis */
  emergencyContactNote: string;
  sensitivity: SensitivityGroup;
  activity: ActivityLevel;
  mask: MaskType;
  exposureMinutes: number;
}

export interface CrisisPreset {
  id: string;
  title: string;
  subtitle: string;
  cityId: string;
  basinId: string;
  simulateBlackout: boolean;
  strictOnDeviceOnly: boolean;
  profile: CitizenProfile;
}

export const INDIA_CITIES: IndiaCityStation[] = [
  {
    id: "delhi",
    name: "New Delhi",
    state: "Delhi NCR",
    latitude: 28.6139,
    longitude: 77.209,
    basinId: "yamuna-delhi",
    populationMillions: 32.9,
  },
  {
    id: "mumbai",
    name: "Mumbai",
    state: "Maharashtra",
    latitude: 19.076,
    longitude: 72.8777,
    basinId: "godavari-rajahmundry",
    populationMillions: 21.3,
  },
  {
    id: "bengaluru",
    name: "Bengaluru",
    state: "Karnataka",
    latitude: 12.9716,
    longitude: 77.5946,
    basinId: "krishna-vijayawada",
    populationMillions: 13.6,
  },
  {
    id: "kolkata",
    name: "Kolkata",
    state: "West Bengal",
    latitude: 22.5726,
    longitude: 88.3639,
    basinId: "ganga-patna",
    populationMillions: 15.3,
  },
  {
    id: "chennai",
    name: "Chennai",
    state: "Tamil Nadu",
    latitude: 13.0827,
    longitude: 80.2707,
    basinId: "krishna-vijayawada",
    populationMillions: 11.9,
  },
  {
    id: "lucknow",
    name: "Lucknow",
    state: "Uttar Pradesh",
    latitude: 26.8467,
    longitude: 80.9462,
    basinId: "ganga-patna",
    populationMillions: 3.9,
  },
  {
    id: "hyderabad",
    name: "Hyderabad",
    state: "Telangana",
    latitude: 17.385,
    longitude: 78.4867,
    basinId: "godavari-rajahmundry",
    populationMillions: 10.8,
  },
  {
    id: "guwahati",
    name: "Guwahati",
    state: "Assam",
    latitude: 26.1445,
    longitude: 91.7362,
    basinId: "brahmaputra-guwahati",
    populationMillions: 1.2,
  },
];

export const INDIA_RIVER_BASINS: IndiaRiverBasin[] = [
  {
    id: "brahmaputra-guwahati",
    name: "Brahmaputra Basin",
    river: "Brahmaputra",
    city: "Guwahati",
    state: "Assam",
    latitude: 26.14,
    longitude: 91.73,
    nominalFlowM3s: 12000,
  },
  {
    id: "ganga-patna",
    name: "Middle Ganga Basin",
    river: "Ganga",
    city: "Patna",
    state: "Bihar",
    latitude: 25.59,
    longitude: 85.13,
    nominalFlowM3s: 15000,
  },
  {
    id: "yamuna-delhi",
    name: "Upper Yamuna Basin",
    river: "Yamuna",
    city: "New Delhi",
    state: "Delhi NCR",
    latitude: 28.66,
    longitude: 77.24,
    nominalFlowM3s: 850,
  },
  {
    id: "godavari-rajahmundry",
    name: "Lower Godavari Basin",
    river: "Godavari",
    city: "Rajahmundry",
    state: "Andhra Pradesh",
    latitude: 17.0,
    longitude: 81.78,
    nominalFlowM3s: 6000,
  },
  {
    id: "krishna-vijayawada",
    name: "Lower Krishna Basin",
    river: "Krishna",
    city: "Vijayawada",
    state: "Andhra Pradesh",
    latitude: 16.5,
    longitude: 80.64,
    nominalFlowM3s: 3500,
  },
];

export const CRISIS_PRESETS: CrisisPreset[] = [
  {
    id: "delhi-smog",
    title: "Delhi Severe Smog Commute",
    subtitle: "High PM2.5 inhalation dose + Asthma PII stays strictly on-device",
    cityId: "delhi",
    basinId: "yamuna-delhi",
    simulateBlackout: false,
    strictOnDeviceOnly: false,
    profile: {
      patientLabel: "Aarav Sharma (Age 67, Inhaler: Budesonide 200mcg)",
      emergencyContactNote: "Phone +91-98100-55512, Sector 14 Dwarka, New Delhi",
      sensitivity: "asthma_copd",
      activity: "cycling_labor",
      mask: "none",
      exposureMinutes: 45,
    },
  },
  {
    id: "guwahati-blackout",
    title: "Brahmaputra Surge + Network Blackout",
    subtitle: "Offline disaster triage via cached GloFAS data + ONLY_ON_DEVICE mode",
    cityId: "guwahati",
    basinId: "brahmaputra-guwahati",
    simulateBlackout: true,
    strictOnDeviceOnly: true,
    profile: {
      patientLabel: "Meera Das (Pregnant, Ward 9 Flood Relief Shelter)",
      emergencyContactNote: "Aadhaar-linked clinic ID #4491-2201, +91-94350-11209",
      sensitivity: "elderly_cardiac",
      activity: "walking",
      mask: "surgical",
      exposureMinutes: 30,
    },
  },
  {
    id: "mumbai-coastal",
    title: "Mumbai Coastal & Satellite Watch",
    subtitle: "Live Open-Meteo AQ + NASA EONET hazards + Cloud regional brief",
    cityId: "mumbai",
    basinId: "godavari-rajahmundry",
    simulateBlackout: false,
    strictOnDeviceOnly: false,
    profile: {
      patientLabel: "Rohan Kulkarni (Age 9, School Sports Practice)",
      emergencyContactNote: "Guardian +91-98201-77341, Dadar West, Mumbai",
      sensitivity: "child_outdoor",
      activity: "walking",
      mask: "cloth",
      exposureMinutes: 60,
    },
  },
];
