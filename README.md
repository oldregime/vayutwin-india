# VayuTwin India

> Privacy-First Atmospheric & Flood Risk Hybrid AI — combining live Indian public telemetry, deterministic WHO/hydrological physics, and Firebase AI Logic (on-device Gemini Nano 4 + cloud Gemini fallback).

[![License](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](./LICENSE)

---

## 💡 The Problem & Why Hybrid AI Is Mandatory

Across India, millions of citizens face severe urban PM2.5 smog episodes and monsoon river-basin flooding. Existing environmental apps either show raw numbers without personalized clinical guidance, or send sensitive personal health/location context (`asthma`, `pregnancy`, `shelter/phone notes`) to remote servers—and fail completely when disasters knock out cellular connectivity.

**VayuTwin India** solves both using **Firebase AI Logic Hybrid Inference**:
1. **On-Device Edge Triage (`InferenceMode.ONLY_ON_DEVICE` / `PREFER_ON_DEVICE`):** Sensitive citizen context stays 100% inside Chrome via **Gemini Nano 4**, running offline against cached live telemetry (`0 KB` PII egress).
2. **Deterministic Scientific Grounding:** Before any LLM executes, in-browser physics/WHO equations calculate exact inhaled PM2.5 dose ($\text{Dose} = C \times \dot{V}_E \times t \times (1 - \eta_{\text{mask}})$) and GloFAS river surge Z-scores.
3. **App-Check Protected Cloud Synthesis (`InferenceMode.PREFER_IN_CLOUD`):** Only strictly anonymized JSON telemetry (`piiIncluded: false`) is sent to Cloud Gemini for multi-city/satellite advisories, governed by **Firebase Remote Config** and cached in **Cloud Firestore**.

---

## 🏗️ Architecture

```mermaid
flowchart LR
    AQ["Open-Meteo Air Quality (India)"] --> SCI["Deterministic WHO Dose & Flood Z-Score Engine"]
    FL["Open-Meteo GloFAS Flood"] --> SCI
    NASA["NASA EONET v3 (India BBox)"] --> SCI
    PII["Private Citizen Health & Contact Profile"] --> NANO["Firebase AI Logic: ONLY_ON_DEVICE / PREFER_ON_DEVICE"]
    SCI --> NANO
    SCI -->|"Anonymized JSON Only"| AC["Firebase App Check"] --> CLOUD["Cloud Gemini + Firestore + Remote Config"]
    NANO & CLOUD --> HUD["Split-Brain Telemetry HUD + Leaflet Map + Recharts"]
```

---

## 🚀 Quickstart

```bash
cd app
npm install
cp .env.example .env.local
# Fill in your Firebase Web App config & App Check site key in .env.local
npm run dev
```

### Run Automated Tests & Production Build

```bash
cd app
npx vitest run
npm run build
```

---

## 🛠️ Tech Stack & Firebase Services

- **Firebase AI Logic (`firebase/ai`):** `GoogleAIBackend`, `InferenceMode.PREFER_ON_DEVICE`, `InferenceMode.ONLY_ON_DEVICE`, `InferenceMode.PREFER_IN_CLOUD`, `result.response.inferenceSource` telemetry.
- **Firebase App Check:** `ReCaptchaV3Provider` + localhost debug token support.
- **Firebase Remote Config:** Dynamic `cloud_model_name`, `pm25_escalation_threshold`, and `flood_zscore_threshold`.
- **Cloud Firestore & Anonymous Auth:** Zero-login-friction session + persisted anonymized `regional_briefs`.
- **Live Zero-Key Public APIs:** Open-Meteo Air Quality (`Asia/Kolkata`), Open-Meteo GloFAS River Flood (`m³/s`), NASA EONET v3 Hazards.
- **UI & Visualization:** React 19, TypeScript, Vite, Tailwind CSS v4, React-Leaflet, Recharts, Lucide React.

---

## 📦 Open-Source Attribution (Built for `#BuildHybridAI 2026`)

- **Bootstrapped From:** [`firebase/quickstart-js/ai/ai-react-app`](https://github.com/firebase/quickstart-js/tree/master/ai/ai-react-app) (Apache-2.0).
- **Built During Submission Period:** Replaced the generic sample chat views with the live Indian public telemetry layer (`publicTelemetryService.ts`), deterministic WHO inhalation & GloFAS flood surge engine (`scientificEngine.ts`), strict PII redaction & Firebase AI Logic hybrid router (`hybridAIService.ts`), App Check / Remote Config / Firestore integration (`firebase.ts`), Split-Brain Telemetry HUD, React-Leaflet India geospatial map, Recharts forecast charts, and Vitest test suite.

---

## 📄 License

Licensed under the **Apache License 2.0**. See [`LICENSE`](./LICENSE).
