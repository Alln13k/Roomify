import { create } from "zustand";
import { persist } from "zustand/middleware";
export const mix = create(
  persist(
    () => ({
      enabled: true,
      master: 26,
      Interface: 65,
      Notifications: 85,
      Alertes: 100,
    }),
    { name: "roomify.audio.1" },
  ),
);
export const tones = {
  clic: ["Interface", 620],
  activer: ["Interface", 440, 660],
  désactiver: ["Interface", 660, 440],
  ouvrir: ["Interface", 390, 520],
  fermer: ["Interface", 520, 390],
  palette: ["Interface", 523, 784],
  valider: ["Interface", 587, 880],
  envoi: ["Notifications", 440, 740],
  début: ["Notifications", 370, 440],
  fin: ["Notifications", 440, 554, 830],
  succès: ["Notifications", 494, 740],
  compte: ["Notifications", 330, 494, 660],
  miseÀJour: ["Notifications", 392, 523, 659],
  erreur: ["Alertes", 349, 294],
  autorisation: ["Alertes", 659, 494, 659],
} as const;
export type Cue = keyof typeof tones;
let ctx: AudioContext | undefined;
export function unlock() {
  try {
    if (window.AudioContext) {
      ctx ??= new AudioContext();
      if (ctx.state === "suspended") void ctx.resume().catch(() => {});
    }
  } catch {
    /* audio facultatif */
  }
}
export function mixer() {
  let last = -Infinity;
  const seen = new Map<Cue, number>();
  return (cue: Cue, now: number, hidden: boolean) => {
    const m = mix.getState(),
      group = tones[cue][0];
    if (
      !m.enabled ||
      !m.master ||
      !m[group] ||
      (hidden && group !== "Alertes") ||
      now - (seen.get(cue) ?? -Infinity) < 200 ||
      (group === "Interface" && now - last < 75)
    )
      return 0;
    last = now;
    seen.set(cue, now);
    return (m.master * m[group]) / 10000;
  };
}
const gain = mixer();
export function sound(cue: Cue) {
  if (!ctx || ctx.state !== "running") return;
  const volume = gain(cue, performance.now(), document.hidden);
  if (!volume) return;
  const [, ...notes] = tones[cue];
  for (const [i, hz] of notes.entries()) {
    const t = ctx.currentTime + i * 0.088,
      o = ctx.createOscillator(),
      a = ctx.createGain(),
      f = ctx.createBiquadFilter();
    f.frequency.value = 1800;
    o.frequency.value = hz;
    a.gain.setValueAtTime(0, t);
    a.gain.linearRampToValueAtTime(0.32 * volume, t + 0.009);
    const end = t + (cue === "clic" ? 0.042 : 0.145);
    a.gain.exponentialRampToValueAtTime(0.00001, end);
    o.connect(f).connect(a).connect(ctx.destination);
    o.start(t);
    o.stop(end);
  }
}
