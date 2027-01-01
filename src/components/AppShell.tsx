import type { MediaType, Tab } from "@/types"
import { TabBar } from "@/components/TabBar"
import { MediaToggle } from "@/components/MediaToggle"
import { SHELL_COLORS } from "@/lib/constants"

/** Overall app layout shell. The search area, media toggle and tab bar stay put while the content area scrolls. */
export function AppShell({
  searchSlot,
  actionSlot,
  filterSlotRef,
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
    <div
      data-media-type={mediaType}
      className="mx-auto flex h-full max-w-[112rem] flex-col px-2 pt-2 sm:px-6"
    >
      {/* React moves this to the document's head. */}
      <meta name="theme-color" content={SHELL_COLORS[mediaType]} />
      <div className="bg-shell relative z-30 flex shrink-0 flex-wrap items-center gap-2 py-3">
        <div className="min-w-0 flex-1 sm:relative sm:max-w-xl">{searchSlot}</div>
        {/* A row of its own, or beside the search box when there's room. */}
        <div
          ref={filterSlotRef}
          className="order-last w-full empty:hidden lg:order-none lg:w-auto"
        />
        <div className="ml-auto flex items-center gap-2">
          <MediaToggle value={mediaType} onChange={onMediaTypeChange} />
          {actionSlot}
        </div>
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
  /** Ref to the place in the header where the current page can put its filters. */
  filterSlotRef?: React.Ref<HTMLDivElement>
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
