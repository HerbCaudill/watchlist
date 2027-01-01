/** Show the rear camera in a video element and report each QR code it sees, until aborted. */
export async function startQrScanner(
  /** Video element for the live camera picture. */
  video: HTMLVideoElement,
  /** Called with the text of each code read, repeatedly while it stays in view. */
  onText: (text: string) => void,
  /** Stops the camera when aborted. */
  signal: AbortSignal,
): Promise<void> {
  // Loaded on demand because most visits never scan anything.
  const { QRCanvas, frameLoop, rearCamera } = await import("qr/dom.js")
  if (signal.aborted) return

  const camera = await rearCamera(video)
  if (signal.aborted) {
    camera.stop()
    return
  }

  const canvas = new QRCanvas()
  const cancelLoop = frameLoop(async () => {
    const result = await camera.readFrame(canvas, true)
    if (typeof result === "string" && !signal.aborted) onText(result)
  }, video)

  signal.addEventListener("abort", () => {
    cancelLoop()
    camera.stop()
  })
}
