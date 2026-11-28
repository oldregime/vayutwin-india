# 🏆 #BuildHybridAI 2026 — Complete Execution Plan

- **Hackathon:** `#BuildHybridAI 2026` (Devpost / Google Firebase)
- **Deadline:** `Dec 1, 2026 @ 3:30am GMT+5:30` (~64 hours remaining from Nov 28, 11:00 AM)
- **Target Prizes:** Best Web/Chrome App ($3,000) & Grand Prize ($10,000) / Runner-Up ($7,000 / $4,000)
- **Workspace:** `/home/dj/Desktop/Hackathon/2026-12_devpost_build-hybrid-ai/`

---

## 1. Non-Negotiable Hackathon Requirements Checklist
- [ ] **Firebase AI Logic Hybrid Inference SDK** (`firebase/ai` v12.5.0+, `GoogleAIBackend`, `InferenceMode.PREFER_ON_DEVICE` / `ONLY_ON_DEVICE` / `ONLY_IN_CLOUD`) imported and **called at runtime**.
- [ ] **Platform:** Web (Chrome with Gemini Nano 4 Prompt API) — *stretch goal: Android wrapper via Capacitor only after Web MVP + Video are locked*.
- [ ] **Firebase App Check** enabled (debug tokens accepted for submission).
- [ ] **Bonus Firebase Integrations:** **Firestore** (persistence/sync), **Firebase Auth** (user/session), **Remote Config** (dynamic hybrid routing thresholds & model selection), **Firebase Hosting** (live hosted URL).
- [ ] **Open-Source License:** Public GitHub repo with **Apache-2.0** (preferred) `LICENSE` file visible in GitHub About section.
- [ ] **If Adapting Open-Source Base:** Explicitly document in `README.md` and Devpost submission what open-source base was used and **what was built during the submission period**.
- [ ] **Demo Video:** <= 3 minutes, **public on YouTube**, English or English subtitles, showing the app working on Chrome (with on-device + cloud fallback demonstrated).

---

## 2. Build Philosophy: Never From Zero (Core Functions First -> Bizzaz)
1. **Step 1 — Fork/Adopt Proven Open-Source Base:** Never build UI primitives, molecular/WASM engines, or auth plumbing from scratch. Pull battle-tested **MIT / Apache-2.0** repos and packages.
2. **Step 2 — Core Hybrid Functions First:** Wire `Firebase AI Logic` (`PREFER_ON_DEVICE` + Cloud fallback) + `App Check` + the deterministic/scientific engine **first** before any fancy styling.
3. **Step 3 — Add the "Bizzaz" (Novelty + Visual Proof):** Add the split-brain telemetry HUD (showing On-Device vs. Cloud routing, latency, zero-PII proof), interactive 3D/WASM visualization, and 1-click demo presets.

---

## 3. Top 3 Topic Candidates (Pick 1 to Execute)

### Option A (Recommended): **BioVault / MedTwin Hybrid** — *Privacy-First Offline Clinical Triage & 3D Molecular Drug-Interaction Lab*
- **Open-Source Base:** Adapt **`Vetalis HMS` (MIT)** or **`Neuronection Health Assistant` (Apache-2.0)** UI/triage patterns + **`@rdkit/rdkit` (BSD)** + **`3Dmol.js` (BSD)** + **`shadcn/ui` (MIT)**.
- **Why Hybrid AI is Essential (Not a Gimmick):**
  - **On-Device (Gemini Nano 4):** Runs 100% locally in Chrome (`ONLY_ON_DEVICE` / `PREFER_ON_DEVICE`) to parse raw clinical notes/symptoms, **redact PII/PHI locally**, and provide instant offline emergency triage in rural/ambulance/low-connectivity settings.
  - **Deterministic Scientific Layer (In-Browser WASM):** `RDKit.js` validates drug SMILES structures & computes Lipinski/molecular descriptors; `3Dmol.js` renders interactive 3D drug molecules in real time.
  - **Cloud Gemini (via App Check):** Receives **only anonymized, structured clinical & molecular summaries** (never raw PII) for deep multi-drug interaction synthesis and differential reasoning; syncs anonymized case logs to **Firestore** and tunes triage/routing rules via **Remote Config**.
- **The Bizzaz:** Live **Split-Brain Privacy Telemetry HUD** (proving zero PII leaves the browser + comparing on-device ms vs. cloud ms) + interactive **3D molecule inspector**.

### Option B: **VeriLab Hybrid** — *Neuro-Symbolic Edge-to-Cloud Scientific & Engineering Verification Workbench*
- **Open-Source Base:** **`z3-solver` (MIT)** + **`Pyodide` (MPL-2.0)** + **`@rdkit/rdkit`** + **Next.js + Tailwind + shadcn/ui**.
- **Why Hybrid AI is Essential:**
  - **On-Device (Gemini Nano 4):** Zero-latency offline hypothesis & constraint drafting in the lab.
  - **Deterministic Safety Net:** `Z3` SMT solver & `Pyodide` (`SymPy`/`SciPy`) formally verify every AI-generated equation/constraint in-browser.
  - **Cloud Gemini (via App Check):** When `Z3` catches a violation (`UNSAT` counterexample), Firebase AI Logic automatically escalates the counterexample trace to Cloud Gemini for symbolic repair.
- **The Bizzaz:** Live **"Hallucination Caught & Proven" Counterexample Loop** + interactive scientific plots.

### Option C: **ZeroLeak Hybrid** — *Local-First Zero-Trust Code & Payload Security Auditor + Cloud Threat Intel*
- **Open-Source Base:** **`iamrobertmoore/privateredact-extension` (Apache-2.0)** / **`RefactorSecurity/redactor`** + **`lory-scan` AST patterns** + **Next.js + shadcn/ui**.
- **Why Hybrid AI is Essential:**
  - **On-Device (Gemini Nano 4):** Scans proprietary code & `.env`/API payloads locally so secrets never leave the device.
  - **Cloud Gemini (via App Check):** Receives only **redacted AST/vulnerability signatures** for deep exploit-chain analysis & patch generation.
- **The Bizzaz:** Live **Zero-Leak Network Inspector** + interactive exploit-chain graph.

---

## 4. Phased Execution Timeline (~64 Hours to Deadline)

### Phase 1: Research, Repo Setup & Open-Source Base (Hours 0–4)
- Lock chosen topic (Option A, B, or C).
- Create GitHub repo with **Apache-2.0 `LICENSE`**.
- Clone/install chosen open-source base & WASM dependencies; verify local dev server runs cleanly.
- Set up Firebase Project: Enable **Firebase AI Logic**, **App Check** (with debug token for dev + reCAPTCHA Enterprise/v3 for production), **Firestore**, **Auth**, **Remote Config**, and **Hosting**.

### Phase 2: Core Hybrid Engine + Deterministic Layer (Hours 4–18) — *PRIORITY #1*
- Implement `src/lib/hybrid-ai.ts`:
  - `PREFER_ON_DEVICE` primary call + explicit `ONLY_ON_DEVICE` (for PII/sensitive step) + `ONLY_IN_CLOUD` / automatic fallback.
  - Telemetry wrapper capturing: `executionTarget` (`on-device` vs `cloud`), `latencyMs`, `fallbackReason`, `piiRedactedCount`.
- Wire the open-source deterministic/scientific engine (`RDKit.js` + `3Dmol.js`, or `Z3` + `Pyodide`, or `Redactor` + AST scanner).
- Wire **Firestore** persistence + **Remote Config** routing flags.
- Verify everything works end-to-end via functional UI before polishing.

### Phase 3: The "Bizzaz" — Novelty, UI Polish & 1-Click Presets (Hours 18–36)
- Build the **Split-Brain Telemetry HUD** (live indicator showing *Gemini Nano 4 On-Device* vs *Cloud Gemini Fallback* + network/offline toggle demo).
- Add **3–4 One-Click Scientific Demo Presets** so judges (and the demo video) never wait on typing.
- Polish dark-mode scientific UI, responsive layout, and error boundaries.
- Deploy to **Firebase Hosting** and verify live URL + App Check in production.

### Phase 4: Stretch Goal & Hardening (Hours 36–48)
- *(Only if Web app is 100% solid)* Wrap Web app as an **Android TWA / Capacitor** or **Chrome Extension** for multi-platform Grand Prize consideration.
- Test clean `git clone` -> `npm install` -> `npm run dev` from scratch.

### Phase 5: Video, README & Early Submission (Hours 48–60) — *SUBMIT >= 4 HOURS EARLY*
- Record <= 3-minute **YouTube demo video** (30s problem hook -> 90s live Chrome on-device + offline/cloud fallback demo -> 30s architecture & impact).
- Write crisp `README.md` (with architecture Mermaid diagram, screenshots/GIF, Apache-2.0 license badge, and explicit list of open-source base vs. new hackathon code).
- Submit on **Devpost** well before `Dec 1, 2026 @ 3:30am GMT+5:30`.
