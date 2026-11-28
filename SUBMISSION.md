# Devpost Submission Copy — VayuTwin India (`#BuildHybridAI 2026`)

Use this file to paste directly into each Devpost form step.

---

## Step 2: Project Overview

- **Project Name (<= 60 chars):**
  `VayuTwin India`

- **Elevator Pitch (<= 200 chars — 168 chars):**
  `Privacy-first Indian air & flood intelligence: runs personal health triage offline on-device via Gemini Nano and escalates anonymized telemetry to Cloud Gemini.`

---

## Step 3: Project Details

### About the project (Markdown + LaTeX)

```markdown
## Inspiration
Across India, millions of commuters, elderly residents, and flood-zone families face severe PM2.5 smog spikes and monsoon river surges every year. Standard environmental dashboards either stop at raw numbers or upload sensitive personal health details (asthma medications, pregnancy status, shelter locations) to remote servers—and fail completely when storms knock out cellular connectivity.

**VayuTwin India** bridges this gap with **Firebase AI Logic Hybrid Inference**, keeping sensitive citizen triage on-device while using Cloud Gemini only for anonymized regional atmospheric and hydrological synthesis.

## What it does
- **Zero-Login Live Indian Telemetry:** Immediately loads live, regularly updated public data across **8 Indian cities** (Open-Meteo Air Quality, hourly PM2.5/PM10/O₃), **5 major river basins** (Open-Meteo GloFAS discharge in $\text{m}^3/\text{s}$ across Brahmaputra, Ganga, Yamuna, Godavari, Krishna), and **NASA EONET v3** satellite hazard pins inside India's bounding box.
- **Deterministic Scientific Grounding:** Before any AI model runs, an in-browser physics & WHO model computes exact inhaled particulate mass:
  $$D_{\text{inhaled}} = C_{\text{PM2.5}} \cdot \dot{V}_E \cdot \frac{t}{60} \cdot (1 - \eta_{\text{mask}})$$
  alongside 7-day baseline river-surge Z-scores:
  $$Z = \frac{Q_{\text{peak}} - \mu_{\text{7d}}}{\sigma_{\text{7d}}}$$
- **Split-Brain Hybrid Inference:**
  - **Edge Personal Triage (`ONLY_ON_DEVICE` / `PREFER_ON_DEVICE`):** Evaluates private citizen profiles locally via Chrome **Gemini Nano 4** with `0 KB` PII egress—and keeps working during simulated or real network blackouts using cached snapshots.
  - **Cloud Regional Synthesis (`PREFER_IN_CLOUD`):** Strips all personal identifiers (`piiIncluded: false`), verifies requests via **Firebase App Check**, dynamically reads thresholds from **Firebase Remote Config**, and persists regional briefs to **Cloud Firestore**.

## How we built it
We bootstrapped from Google's Apache-2.0 `firebase/quickstart-js/ai/ai-react-app` React 19 + TypeScript + Vite template and built the live Open-Meteo/NASA telemetry pipelines, deterministic WHO/hydrological engine, React-Leaflet India geospatial map, Recharts forecast charts, Split-Brain `inferenceSource` Telemetry HUD, and Vitest test suite.

## Challenges we ran into
1. **Strict HybridParams Configuration:** In `firebase/ai` v13, hybrid models require separating `mode` from `inCloudParams` rather than passing a top-level `model` field.
2. **Offline Resilience on Diverse Hardware:** Not every user/judge browser has Chrome Gemini Nano downloaded yet. We added a clean **Simulate Network Blackout** mode plus a deterministic WHO/hydrological protocol fallback whenever both local Nano and cloud connectivity are unavailable.

## Accomplishments that we're proud of
- Proving zero PII leakage with an interactive **Inspect Zero-PII Cloud Payload** drawer alongside live `result.response.inferenceSource` (`on_device` vs `in_cloud`) telemetry.
- Zero signup/login friction—judges open the app and immediately interact with live Indian environmental feeds and 1-click crisis presets.

## What's next for VayuTwin India
- Package as an installable Android TWA / Capacitor companion using Firebase AI Logic on-device Android AICore + Gemini Nano 4.
- Add Hindi and regional Indian language voice alerts synthesized locally.
```

### Built with (Tags — up to 25)
`firebase`, `firebase-ai-logic`, `gemini-nano`, `gemini`, `firebase-app-check`, `cloud-firestore`, `firebase-remote-config`, `firebase-hosting`, `firebase-auth`, `react`, `typescript`, `vite`, `tailwindcss`, `leaflet`, `recharts`, `open-meteo`, `nasa-eonet`, `vitest`, `ai`, `hybrid-ai`, `climate-tech`, `public-health`, `india`

---

## Step 4: Additional Info

- **Submitter type:** Individual (or Team if applicable)
- **Submitter country of residence:** India
- **Is your project new, or did it exist before Nov 11, 2026:** New (bootstrapped from Apache-2.0 `firebase/quickstart-js/ai/ai-react-app` template during the hackathon; all application modules, live India telemetry, scientific engine, and hybrid AI routing were built during the submission period).
- **Platform(s):** `Web (Chrome)`
- **Explain how your project meets the main technology requirement:**
  `VayuTwin India uses the Firebase AI Logic Web SDK (firebase/ai) at runtime via GoogleAIBackend with InferenceMode.ONLY_ON_DEVICE, InferenceMode.PREFER_ON_DEVICE, and InferenceMode.PREFER_IN_CLOUD, inspecting result.response.inferenceSource in real time, secured by Firebase App Check and backed by Remote Config, Firestore, Anonymous Auth, and Firebase Hosting.`
- **Testing instructions for judges:**
  1. Open the hosted URL in Chrome (no login required; anonymous auth + live Open-Meteo & NASA EONET India data load automatically).
  2. Click any of the **One-Click India Crisis Scenarios** (e.g., *Delhi Severe Smog Commute* or *Brahmaputra Surge + Network Blackout*).
  3. Click **Run Personal Edge Triage** to observe `inferenceSource` (`on_device` in Gemini Nano-enabled Chrome, or `in_cloud` fallback otherwise). Toggle **Simulate Blackout** or **Strict Local: ON** to test `InferenceMode.ONLY_ON_DEVICE` privacy/offline behavior.
  4. Click **Run Anonymized Cloud Synthesis** and click **Inspect Zero-PII Cloud Payload** to verify all personal fields are redacted before Cloud Gemini + Firestore persistence.
- **Open-source license URL:** `https://github.com/oldregime/vayutwin-india/blob/main/LICENSE`
- **Live Hosted Demo URL:** `https://vayutwin-india-2026.web.app`
