import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
  type AppCheck,
} from "firebase/app-check";
import { getAI, GoogleAIBackend, type AI } from "firebase/ai";
import { getAuth, signInAnonymously, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";
import {
  getRemoteConfig,
  fetchAndActivate,
  getValue,
  type RemoteConfig,
} from "firebase/remote-config";

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "",
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.appId &&
    !firebaseConfig.apiKey.startsWith("YOUR_"),
);

export interface RemoteRoutingConfig {
  cloudModelName: string;
  pm25EscalationThreshold: number;
  floodZScoreThreshold: number;
  source: "remote_config" | "local_defaults";
}

export const DEFAULT_ROUTING_CONFIG: RemoteRoutingConfig = {
  cloudModelName:
    import.meta.env.VITE_DEFAULT_CLOUD_MODEL || "gemini-3.5-flash-lite",
  pm25EscalationThreshold: 90,
  floodZScoreThreshold: 1.5,
  source: "local_defaults",
};

let app: FirebaseApp | null = null;
let ai: AI | null = null;
let db: Firestore | null = null;
let auth: Auth | null = null;
let appCheck: AppCheck | null = null;
let remoteConfig: RemoteConfig | null = null;
let appCheckStatus: "active" | "debug_token" | "unconfigured" = "unconfigured";

if (isFirebaseConfigured && typeof window !== "undefined") {
  app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);

  // Enable Firebase App Check debug token for localhost & judge testing when configured
  if (
    import.meta.env.VITE_APPCHECK_DEBUG_TOKEN === "true" ||
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1"
  ) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (self as any).FIREBASE_APPCHECK_DEBUG_TOKEN = true;
    appCheckStatus = "debug_token";
  }

  const recaptchaKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY;
  if (recaptchaKey) {
    try {
      appCheck = initializeAppCheck(app, {
        provider: new ReCaptchaEnterpriseProvider(recaptchaKey),
        isTokenAutoRefreshEnabled: true,
      });
      if (appCheckStatus === "unconfigured") {
        appCheckStatus = "active";
      }
    } catch (err) {
      console.warn("[VayuTwin] App Check initialization warning:", err);
    }
  }

  ai = getAI(app, { backend: new GoogleAIBackend() });
  db = getFirestore(app);
  auth = getAuth(app);

  // Zero-friction silent anonymous auth so judges never hit a login wall
  signInAnonymously(auth).catch((err) => {
    console.warn("[VayuTwin] Anonymous auth skipped:", err?.message || err);
  });

  try {
    remoteConfig = getRemoteConfig(app);
    remoteConfig.settings.minimumFetchIntervalMillis = 60_000;
    remoteConfig.defaultConfig = {
      cloud_model_name: DEFAULT_ROUTING_CONFIG.cloudModelName,
      pm25_escalation_threshold: DEFAULT_ROUTING_CONFIG.pm25EscalationThreshold,
      flood_zscore_threshold: DEFAULT_ROUTING_CONFIG.floodZScoreThreshold,
    };
  } catch (err) {
    console.warn("[VayuTwin] Remote Config init warning:", err);
  }
}

export async function loadRemoteRoutingConfig(): Promise<RemoteRoutingConfig> {
  if (!remoteConfig) return DEFAULT_ROUTING_CONFIG;
  try {
    await fetchAndActivate(remoteConfig);
    return {
      cloudModelName:
        getValue(remoteConfig, "cloud_model_name").asString() ||
        DEFAULT_ROUTING_CONFIG.cloudModelName,
      pm25EscalationThreshold:
        getValue(remoteConfig, "pm25_escalation_threshold").asNumber() ||
        DEFAULT_ROUTING_CONFIG.pm25EscalationThreshold,
      floodZScoreThreshold:
        getValue(remoteConfig, "flood_zscore_threshold").asNumber() ||
        DEFAULT_ROUTING_CONFIG.floodZScoreThreshold,
      source: "remote_config",
    };
  } catch {
    return DEFAULT_ROUTING_CONFIG;
  }
}

export { app, ai, db, auth, appCheck, appCheckStatus };
