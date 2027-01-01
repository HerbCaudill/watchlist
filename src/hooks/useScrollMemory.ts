import { useCallback, useLayoutEffect, useRef } from "react"
import { useLocation, useNavigationType } from "react-router"

/**
 * Remember how far an element is scrolled on each page visited. Going back returns to the same
 * place, and a new page starts at the top. Browsers only do this for the window itself.
 */
export function useScrollMemory() {
  const { key } = useLocation()
  const navigationType = useNavigationType()
  const ref = useRef<HTMLElement>(null)
  const positions = useRef(new Map<string, number>())

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const target = navigationType === "POP" ? (positions.current.get(key) ?? 0) : 0

    /** Scroll to the target, and report whether the content is long enough to get there. */
    const restore = () => {
      element.scrollTop = target
      return element.scrollTop >= target - 1
    }
    if (restore()) return

    // The content is still loading, so try again as it arrives, unless someone scrolls first.
    const controller = new AbortController()
    const observer = new MutationObserver(() => {
      if (restore()) controller.abort()
    })
    controller.signal.addEventListener("abort", () => observer.disconnect())
    const options = { passive: true, signal: controller.signal }
    element.addEventListener("wheel", () => controller.abort(), options)
    element.addEventListener("touchmove", () => controller.abort(), options)
    observer.observe(element, { childList: true, subtree: true })
    return () => controller.abort()
  }, [key, navigationType])

  const onScroll = useCallback(() => {
    if (ref.current) positions.current.set(key, ref.current.scrollTop)
  }, [key])

  return { ref, onScroll }
}
