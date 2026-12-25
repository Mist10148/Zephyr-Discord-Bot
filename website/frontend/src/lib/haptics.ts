/** A short buzz on phones that have one. Browsers refuse it, and log an error, until
 *  the visitor has touched the page. */
export function haptic(pattern: number | number[] = 8) {
  if ('vibrate' in navigator && navigator.userActivation?.hasBeenActive !== false) navigator.vibrate(pattern)
}
