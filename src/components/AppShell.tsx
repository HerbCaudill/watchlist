import type { MediaType, Tab } from "@/types"
import { TabBar } from "@/components/TabBar"
import { MediaToggle } from "@/components/MediaToggle"

/** Overall app layout shell. The search area, media toggle and tab bar stay put while the content area scrolls. */
export function AppShell({
  searchSlot,
  actionSlot,
  activeTab,
  onTabChange,
  mediaType,
  onMediaTypeChange,
  showTabs = true,
  contentRef,
  onContentScroll,
  children,
}: Props) {
  return (
    <div className="mx-auto flex h-full max-w-2xl flex-col px-2 pt-2">
      <div className="relative z-30 flex shrink-0 items-center gap-2 bg-[#660000] py-3">
        <div className="min-w-0 flex-1">{searchSlot}</div>
        <MediaToggle value={mediaType} onChange={onMediaTypeChange} />
        {actionSlot}
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-t-xl bg-white">
        {showTabs && activeTab && onTabChange && (
          <header className="shrink-0 px-4 pt-4">
            <TabBar activeTab={activeTab} onTabChange={onTabChange} />
          </header>
        )}
        <main
          ref={contentRef}
          onScroll={onContentScroll}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4"
        >
          {children}
        </main>
      </div>
    </div>
  )
}

/** Props for the AppShell component. */
type Props = {
  /** The search UI rendered at the top of the shell. */
  searchSlot: React.ReactNode
  /** Optional trailing header action (such as sync/devices button). */
  actionSlot?: React.ReactNode
  /** The currently active tab. Optional when showTabs is false. */
  activeTab?: Tab
  /** Called when the user switches tabs. Optional when showTabs is false. */
  onTabChange?: (tab: Tab) => void
  /** The currently selected media type. */
  mediaType: MediaType
  /** Called when the user toggles the media type. */
  onMediaTypeChange: (mediaType: MediaType) => void
  /** Whether to show the tab bar. Defaults to true. */
  showTabs?: boolean
  /** Ref to the scrolling content area. */
  contentRef?: React.Ref<HTMLElement>
  /** Called when the content area scrolls. */
  onContentScroll?: () => void
  /** The content to render in the main area below the header. */
  children: React.ReactNode
}
