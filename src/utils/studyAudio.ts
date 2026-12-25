let sharedAudioCtx: AudioContext | null = null;
let activeAlarmTimeouts: number[] = [];

function getOrCreateAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

/**
 * Unlocks/resumes Web Audio on a user gesture so later timer completion alarms can ring cleanly.
 */
export async function unlockStudyAudio(): Promise<boolean> {
  const ctx = getOrCreateAudioContext();
  if (!ctx) return false;
  if (ctx.state === 'suspended') {
    try {
      await ctx.resume();
    } catch {
      return false;
    }
  }
  return ctx.state === 'running';
}

export function stopFocusAlarmBell(): void {
  for (const id of activeAlarmTimeouts) {
    window.clearTimeout(id);
  }
  activeAlarmTimeouts = [];
}

function triggerSingleResonantBellStrike(ctx: AudioContext, startTime: number, volume = 0.28): void {
  // Harmonic brass/desk bell partials for an unmistakable resonant ring ("صوت رنّان")
  const partials = [
    { freq: 880, gain: 0.45, decay: 1.55 },
    { freq: 1318.5, gain: 0.32, decay: 1.35 },
    { freq: 1760, gain: 0.22, decay: 1.1 },
    { freq: 2637, gain: 0.12, decay: 0.85 },
  ];

  const master = ctx.createGain();
  master.gain.setValueAtTime(volume, startTime);
  master.connect(ctx.destination);

  for (const partial of partials) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(partial.freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(partial.gain, startTime + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + partial.decay);

    osc.connect(gain);
    gain.connect(master);
    osc.start(startTime);
    osc.stop(startTime + partial.decay + 0.06);
  }
}

/**
 * Plays a loud, resonant multi-ring bell alarm when the focus timer reaches 00:00.
 */
export async function playFocusAlarmBell(rings = 4): Promise<void> {
  stopFocusAlarmBell();
  const ctx = getOrCreateAudioContext();
  if (!ctx) return;

  if (ctx.state === 'suspended') {
    try {
      await ctx.resume();
    } catch {
      return;
    }
  }

  const clampedRings = Math.max(1, Math.min(6, rings));
  for (let i = 0; i < clampedRings; i++) {
    const delayMs = i * 950;
    const timeoutId = window.setTimeout(() => {
      if (!sharedAudioCtx || sharedAudioCtx.state !== 'running') return;
      triggerSingleResonantBellStrike(sharedAudioCtx, sharedAudioCtx.currentTime, 0.34);
    }, delayMs);
    activeAlarmTimeouts.push(timeoutId);
  }

  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate([220, 120, 220, 120, 320]);
    } catch {
      // Ignore vibrate restrictions
    }
  }
}

/**
 * Plays a clear two-note notification chime when a scheduled study task time arrives.
 */
export async function playTaskReminderChime(): Promise<void> {
  const ctx = getOrCreateAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    try {
      await ctx.resume();
    } catch {
      return;
    }
  }
  const now = ctx.currentTime;
  triggerSingleResonantBellStrike(ctx, now, 0.24);
  triggerSingleResonantBellStrike(ctx, now + 0.38, 0.26);
}

/**
 * Plays a crisp, bright double-pop messaging chime similar to a WhatsApp notification.
 */
export async function playWhatsAppStyleChime(): Promise<void> {
  const ctx = getOrCreateAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    try {
      await ctx.resume();
    } catch {
      return;
    }
  }

  const now = ctx.currentTime;
  const notes = [
    { freq: 659.25, start: 0, dur: 0.16, peak: 0.22 },
    { freq: 987.77, start: 0.11, dur: 0.26, peak: 0.26 },
  ];

  for (const n of notes) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(n.freq, now + n.start);

    gain.gain.setValueAtTime(0.0001, now + n.start);
    gain.gain.linearRampToValueAtTime(n.peak, now + n.start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.dur);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + n.start);
    osc.stop(now + n.start + n.dur + 0.04);
  }

  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate([120, 60, 140]);
    } catch {
      // Ignore vibrate restrictions
    }
  }
}

export type DeviceNotificationPermissionState = NotificationPermission | 'unsupported';

export function getDeviceNotificationPermission(): DeviceNotificationPermissionState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestDeviceNotificationPermission(): Promise<DeviceNotificationPermissionState> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') {
    return 'granted';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export interface DeviceNotificationOptions {
  title: string;
  body: string;
  tag?: string;
  icon?: string;
}

/**
 * Shows a native device/OS screen notification via active Service Worker registration
 * (required on Android/PWA) with automatic fallback to window.Notification on desktop.
 */
export async function showDeviceNotification(
  options: DeviceNotificationOptions
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') {
    return false;
  }

  const icon = options.icon || '/pwa-192x192.png';
  const payload = {
    body: options.body,
    icon,
    badge: '/pwa-192x192.png',
    tag: options.tag || `da2i-${Date.now()}`,
    renotify: true,
    silent: false,
    requireInteraction: false,
    vibrate: [180, 90, 180],
    dir: 'auto',
  } as NotificationOptions;

  if ('serviceWorker' in navigator) {
    try {
      const reg = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 900)),
      ]);
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(options.title, payload);
        return true;
      }
    } catch {
      // Fallback below
    }
  }

  try {
    new Notification(options.title, payload);
    return true;
  } catch {
    return false;
  }
}
