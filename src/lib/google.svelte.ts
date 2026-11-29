// Google-Anmeldung als gemeinsamer Zustand für Sidebar und Einstellungen.
// Die Anmeldung gilt für die Browser-Sitzung (Token in sessionStorage), das zuletzt verwendete
// Konto merkt sich die App lokal, damit das erneute Verbinden ohne Kontoauswahl klappt.
import {
  connectDrive,
  disconnectDrive,
  driveUser,
  driveValid,
  prepareDrive,
  type DriveUser
} from './googleDrive';

const HINT = 'mehrarbeit-drive-hint'; // E-Mail des zuletzt verbundenen Kontos (nur lokal)
const remember = (v: string | null) => {
  try {
    if (v) localStorage.setItem(HINT, v);
    else localStorage.removeItem(HINT);
  } catch {
    /* Merken ist optional */
  }
};
const hint = () => {
  try {
    return localStorage.getItem(HINT) ?? undefined;
  } catch {
    return undefined;
  }
};

export const google = $state({
  /** Google-Anmeldeskript geladen */
  ready: false,
  /** gültiges Zugriffstoken vorhanden */
  connected: driveValid(),
  /** Anmeldefenster ist offen */
  connecting: false,
  user: undefined as DriveUser | undefined
});

async function loadUser() {
  try {
    google.user = await driveUser();
    if (google.user.email) remember(google.user.email);
  } catch {
    /* Anzeige ist optional */
  }
}

/** Beim Start: bestehende Sitzung übernehmen und das Konto anzeigen (ohne das Anmeldeskript zu laden) */
export function resume() {
  google.connected = driveValid();
  if (google.connected) void loadUser();
}

/** Google-Anmeldeskript laden (ohne Anmeldung) */
export async function setup() {
  await prepareDrive();
  google.ready = true;
}

/**
 * Direkt aus dem Klick aufrufen, sonst blockiert der Browser das Anmeldefenster.
 * Mit `switchAccount` fragt Google nach dem Konto, sonst wird das letzte Konto still wiederverwendet.
 */
export function connect(switchAccount = false): Promise<void> {
  const pending = connectDrive(switchAccount ? undefined : hint());
  google.connecting = true;
  return pending
    .then(() => {
      google.connected = true;
      void loadUser();
    })
    .finally(() => (google.connecting = false));
}

export function logout() {
  disconnectDrive();
  google.connected = false;
  google.user = undefined;
  remember(null);
}
