import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

const link = "https://watchlist.herbcaudill.com/movies/watchlist#hsync=abc123"
const createDeviceLink = vi.fn(async () => link)
const createPersonInvitation = vi.fn(async () => link)
const joinLink = vi.fn(async () => {})

vi.mock("@/hsync/HsyncProvider", () => ({
  useHsync: () => ({
    identity: { personName: "Herb" },
    status: "ready",
    error: null,
    createDeviceLink,
    createPersonInvitation,
    joinLink,
    importDxosJson: vi.fn(),
  }),
}))

/** Stand in for the camera: report a scanned code when clicked. */
vi.mock("@/components/QrScanner", () => ({
  QrScanner: ({ onScan }: { onScan: (text: string) => void }) => (
    <button onClick={() => onScan(link)}>Fake camera</button>
  ),
}))

import { SyncDialog } from "../SyncDialog"

describe("SyncDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("shows a new device link as a QR code with a copyable link", async () => {
    const user = userEvent.setup()
    render(<SyncDialog open onOpenChange={vi.fn()} />)

    await user.click(screen.getByRole("button", { name: "Create device link" }))

    expect(screen.getByRole("img", { name: /QR code/ })).toBeInTheDocument()
    expect(screen.getByLabelText("Invitation link")).toHaveValue(link)
    await user.click(screen.getByRole("button", { name: "Copy link" }))
    expect(await navigator.clipboard.readText()).toBe(link)
  })

  it("names the person an invitation is for", async () => {
    const user = userEvent.setup()
    render(<SyncDialog open onOpenChange={vi.fn()} />)

    await user.click(screen.getByRole("button", { name: "Invite person" }))

    expect(screen.getByText(/Lynne/)).toBeInTheDocument()
    expect(screen.getByRole("img", { name: /QR code/ })).toBeInTheDocument()
  })

  it("joins from a scanned code", async () => {
    const user = userEvent.setup()
    render(<SyncDialog open onOpenChange={vi.fn()} />)

    await user.click(screen.getByRole("button", { name: "Scan code" }))
    await user.click(screen.getByRole("button", { name: "Fake camera" }))

    expect(joinLink).toHaveBeenCalledWith(link)
    expect(await screen.findByText("Device enrolled and synced.")).toBeInTheDocument()
  })
})
