/* Effects quality. shadowBlur and layered additive glow are the most expensive things
   this renderer does — cheap on a desktop GPU, but a real cost on the budget Android
   WebViews a lot of Play Store installs happen on. 'auto' picks a sane default from
   rough device signals; the player can always override it in Settings. */

function autoDetect() {
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 4;      // Chrome/Android only; undefined elsewhere → treated as fine
  const dpr = Math.min(window.devicePixelRatio || 1, 4);
  const touch = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  // Phones/tablets: shadowBlur in Android/iOS WebViews causes noticeable frame drops while dragging.
  // Default to the crisp 'low' FX path on touch devices; players can still enable 'high' in Settings.
  if (touch) return 'low';
  if (cores <= 4 || mem <= 3 || dpr > 2.5) return 'low';
  return 'high';
}

/** 'auto' | 'high' | 'low' -> 'high' | 'low' */
export function resolveQuality(setting) {
  if (setting === 'high' || setting === 'low') return setting;
  return autoDetect();
}

/** Canvas device-pixel-ratio cap per effects tier: 0 = high, 1 = low, 2 = minimum (runtime fallback). */
export const DPR_CAP = [2, 1.5, 1.15];
