import type { MediaType, Tab } from "@/types"
import { TabBar } from "@/components/TabBar"
import { MediaToggle } from "@/components/MediaToggle"

/** Overall app layout shell. Renders the search area with media toggle, tab bar, and a content area for children. */
export function AppShell({
  searchSlot,
  actionSlot,
  activeTab,
  onTabChange,
  mediaType,
  onMediaTypeChange,
  showTabs = true,
  children,
}: Props) {
  return (
    <div className="mx-auto flex min-h-screen max-w-2xl flex-col p-2">
      <div className="relative flex items-center gap-2 py-3">
        <div className="min-w-0 flex-1">{searchSlot}</div>
        <MediaToggle value={mediaType} onChange={onMediaTypeChange} />
        {actionSlot}
      </div>
      <div className="flex flex-1 flex-col rounded-t-xl bg-white">
        {showTabs && activeTab && onTabChange && (
          <header className="px-4 pt-4">
            <TabBar activeTab={activeTab} onTabChange={onTabChange} />
          </header>
        )}
        <main className="flex-1 px-4 py-4">{children}</main>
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
  /** The content to render in the main area below the header. */
  children: React.ReactNode
}
