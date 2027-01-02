// A small slide can suppress the browser's click even when the finger stays
// on the card. Follow the original contact and measure drift in CSS pixels.
export function allowTapDrift(root: HTMLElement) {
  let press: {
    button: HTMLButtonElement
    id: number
    x: number
    y: number
    radius: number
  } | undefined

  function cancel() {
    press = undefined
  }
  function target(event: TouchEvent) {
    const button = (event.target as Element).closest('button')
    // The index has a scrollable list. Leave its gestures to the browser.
    return button?.closest('dialog') ? null : button
  }
  function track(event: TouchEvent) {
    if (!press) return
    const point = event.changedTouches[0]
    if (
      point.identifier !== press.id ||
      Math.hypot(point.clientX - press.x, point.clientY - press.y) > press.radius
    )
      cancel()
  }
  root.addEventListener('touchstart', (event) => {
    cancel()
    const button = target(event)
    if (!button || !event.cancelable) return
    // Claim the tap here. After a slide the browser can send a non-cancelable
    // touchend, too late to suppress a possible compatibility click.
    event.preventDefault()
    if (event.touches.length !== 1) return
    const point = event.touches[0]
    press = {
      button,
      id: point.identifier,
      x: point.clientX,
      y: point.clientY,
      radius: button.matches('.book-card, .movie-screen') ? 36 : 24,
    }
  }, { passive: false })
  root.addEventListener('touchmove', track, { passive: true })
  root.addEventListener('touchcancel', cancel)
  root.addEventListener('touchend', (event) => {
    track(event)
    const button = target(event)
    const tapped = press && press.button === button && !event.touches.length
    cancel()
    // Keep speech and media playback in the original user gesture.
    if (tapped && button?.getClientRects().length) button.click()
  })
  return cancel
}
