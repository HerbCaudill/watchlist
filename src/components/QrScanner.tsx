import { useEffect, useEffectEvent, useRef, useState } from "react"
import { startQrScanner } from "@/lib/startQrScanner"

/** Live camera view that reads an invitation's QR code. The camera stops when this unmounts. */
export function QrScanner({ onScan }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [message, setMessage] = useState("Point the camera at the code on your other device.")

  const hasScanned = useRef(false)

  const handleText = useEffectEvent((text: string) => {
    // The camera keeps reading until this unmounts, but an invitation only works once.
    if (hasScanned.current) return
    if (!text.includes("#hsync=")) {
      setMessage("That code isn't a Watchlist invitation.")
      return
    }
    hasScanned.current = true
    onScan(text)
  })

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    const controller = new AbortController()
    startQrScanner(video, text => handleText(text), controller.signal).catch((error: unknown) => {
      if (!controller.signal.aborted) setMessage(describeCameraError(error))
    })
    return () => controller.abort()
  }, [])

  return (
    <div className="flex flex-col gap-2">
      <video
        ref={videoRef}
        muted
        playsInline
        aria-label="Camera"
        className="aspect-square w-full rounded-md bg-black object-cover"
      />
      <p role="status" className="text-muted-foreground text-center">
        {message}
      </p>
    </div>
  )
}

/** Explain why the camera didn't start. */
function describeCameraError(
  /** What the browser threw. */
  error: unknown,
): string {
  const name = error instanceof Error ? error.name : ""
  if (name === "NotAllowedError") {
    return "Watchlist isn't allowed to use the camera. Allow it in your browser's settings, or paste the link instead."
  }
  if (name === "NotFoundError") return "This device has no camera. Paste the link instead."
  return "The camera didn't start. Paste the link instead."
}

/** Props for `QrScanner`. */
type Props = {
  /** Called with the link from a scanned invitation code. */
  onScan: (link: string) => void
}
