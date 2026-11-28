# 🎬 VayuTwin India — 3-Minute Demo Video Script (`<= 3:00`)

> **Target Timing:** 2m 40s (leaves a 20s safety buffer under Devpost's strict 3:00 cutoff).

---

### 0:00 – 0:30 | The Hook (Problem + Why Hybrid AI)
- **Visual:** Start on the live **VayuTwin India** dashboard showing New Delhi's real-time PM2.5 reading and India geospatial map.
- **Voiceover:**
  > "Every winter and monsoon across India, millions face hazardous PM2.5 smog and sudden river surges. Existing apps force an impossible choice: either send private medical details like asthma or pregnancy status to the cloud, or break completely when storms knock out internet access. **VayuTwin India** solves this using **Firebase AI Logic Hybrid Inference**—running sensitive personal triage locally on-device with Gemini Nano, while reserving Cloud Gemini strictly for anonymized regional synthesis."

### 0:30 – 1:15 | Demo 1: Live India Data + Deterministic Science + On-Device Triage
- **Visual:** Click **"Delhi Severe Smog Commute"** preset. Adjust exposure slider / N95 mask selector so judges watch the inhaled PM2.5 dose drop live. Click **"Run Personal Edge Triage"**. Highlight the Split-Brain HUD badge (`ON-DEVICE` / latency in ms).
- **Voiceover:**
  > "With zero login wall, VayuTwin immediately pulls live hourly Open-Meteo Air Quality, GloFAS river discharge, and NASA EONET satellite feeds across India. Before AI runs, our deterministic WHO physiological model calculates exact inhaled microgram dose—here showing how switching to an N95 cuts exposure by 95%. When we run Personal Edge Triage, the citizen's name, inhaler, and phone note stay 100% inside Chrome via `InferenceMode.PREFER_ON_DEVICE`."

### 1:15 – 2:00 | Demo 2: Simulated Disaster Blackout + Offline `ONLY_ON_DEVICE`
- **Visual:** Click **"Brahmaputra Surge + Network Blackout"** preset (or toggle **Simulate Blackout**). Show the cached GloFAS hydrograph for Guwahati and run Edge Triage with **Strict Local: ON**.
- **Voiceover:**
  > "Now watch what happens during a monsoon disaster blackout. When we simulate a total network outage, VayuTwin seamlessly serves cached GloFAS flood telemetry and enforces `InferenceMode.ONLY_ON_DEVICE`. Personal emergency triage continues uninterrupted with zero bytes leaving the device."

### 2:00 – 2:40 | Demo 3: App Check Cloud Synthesis + Zero-PII Proof + Architecture
- **Visual:** Turn blackout off, click **"Run Anonymized Cloud Synthesis"**, click **"Inspect Zero-PII Cloud Payload"** (highlighting `piiIncluded: false`, `redactedFieldsCount: 2`), and show the **Firestore** synced brief + **Remote Config** badge in the top HUD.
- **Voiceover:**
  > "When connectivity returns, VayuTwin strips all personal identifiers locally—proven right here in the payload inspector—and routes anonymized scientific telemetry through **Firebase App Check** to Cloud Gemini, governed by **Remote Config** and saved in **Cloud Firestore**. Built on open-source Apache-2.0 foundations, VayuTwin India brings resilient, privacy-preserving environmental AI to everyone."
