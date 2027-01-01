import { useState } from "react"
import {
  IconArrowLeft,
  IconDevices,
  IconQrcode,
  IconUpload,
  IconUserPlus,
} from "@tabler/icons-react"
import { InvitationCode } from "@/components/InvitationCode"
import { QrScanner } from "@/components/QrScanner"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useHoldUpdates } from "@/components/useHoldUpdates"
import { useHsync } from "@/hsync/HsyncProvider"

/** Modal dialog for managing hsync device links, family invitations, and one-time DXOS import. */
export function SyncDialog({ open, onOpenChange }: Props) {
  const { identity, status, error } = useHsync()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Sync & devices</DialogTitle>
          <DialogDescription>
            {status === "ready" && identity
              ? `Signed in as ${identity.personName ?? "Unnamed"} · ${identity.syncServer?.url ?? "local only"}`
              : (error ?? "Connecting to hsync...")}
          </DialogDescription>
        </DialogHeader>
        {/* Unmounts when the dialog closes, which stops the camera and forgets any invitation. */}
        <SyncDialogBody />
      </DialogContent>
    </Dialog>
  )
}

/** The dialog's main menu, and the invitation and camera views that replace it. */
function SyncDialogBody() {
  const { status, createDeviceLink, createPersonInvitation, joinLink, importDxosJson } = useHsync()

  const [view, setView] = useState<View>({ name: "menu" })
  const [personName, setPersonName] = useState("Lynne")
  const [joinInput, setJoinInput] = useState("")
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)

  // An update reloads the page, which would lose the code on screen or interrupt joining.
  useHoldUpdates(
    busy || view.name !== "menu",
    "Finish adding the device or person, then try again.",
  )

  /** Run an action with the controls disabled, showing progress and any error. */
  const run = async (action: () => Promise<void>, progress: string | null = null) => {
    setBusy(true)
    setFeedback(progress)
    try {
      await action()
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  const handleCreateDeviceLink = () =>
    run(async () => {
      const link = await createDeviceLink()
      setView({
        name: "invitation",
        link,
        title: "Add one of your devices",
        instructions:
          "On the other device, open Watchlist, tap the devices icon and choose Scan code. To use it in a browser instead, scan this with the camera app. It works once.",
      })
    })

  const handleCreatePersonInvite = () =>
    run(async () => {
      const link = await createPersonInvitation(personName)
      setView({
        name: "invitation",
        link,
        title: `Invite ${personName.trim() || "someone"}`,
        instructions:
          "On their device, open Watchlist, tap the devices icon and choose Scan code. To use it in a browser instead, scan this with the camera app. It works once.",
      })
    })

  const handleJoin = (link: string) => {
    setView({ name: "menu" })
    return run(async () => {
      await joinLink(link)
      setJoinInput("")
      setFeedback("Device enrolled and synced.")
    }, "Joining…")
  }

  const handleImportFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.target
    const file = input.files?.[0]
    if (!file) return
    await run(async () => {
      const result = await importDxosJson(JSON.parse(await file.text()))
      setFeedback(
        `Imported ${result.imported} item${result.imported === 1 ? "" : "s"}${result.skipped ? ` (${result.skipped} skipped)` : ""}.`,
      )
    })
    input.value = ""
  }

  if (view.name !== "menu") {
    return (
      <div className="flex flex-col gap-4 text-sm">
        {view.name === "scan" ? (
          <QrScanner onScan={handleJoin} />
        ) : (
          <InvitationCode link={view.link} title={view.title} instructions={view.instructions} />
        )}
        <button
          type="button"
          onClick={() => setView({ name: "menu" })}
          className="text-muted-foreground hover:text-foreground flex items-center gap-1.5 self-start py-1"
        >
          <IconArrowLeft size={16} />
          Back
        </button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4 pt-2 text-sm">
      {/* Device & person invitations */}
      <div className="flex flex-col gap-2">
        <button
          type="button"
          disabled={busy || status !== "ready"}
          onClick={handleCreateDeviceLink}
          className="border-border hover:bg-muted flex items-center justify-center gap-2 rounded-md border px-3 py-2 font-medium disabled:opacity-50"
        >
          <IconDevices size={16} />
          Create device link
        </button>

        <div className="flex gap-2">
          <input
            type="text"
            value={personName}
            onChange={e => setPersonName(e.target.value)}
            placeholder="Person name (e.g. Lynne)"
            className="border-border min-w-0 flex-1 rounded-md border px-3 py-1.5 text-base sm:text-sm"
          />
          <button
            type="button"
            disabled={busy || status !== "ready"}
            onClick={handleCreatePersonInvite}
            className="border-border hover:bg-muted flex shrink-0 items-center gap-1.5 rounded-md border px-3 py-1.5 font-medium disabled:opacity-50"
          >
            <IconUserPlus size={16} />
            Invite person
          </button>
        </div>
      </div>

      {/* Join existing link */}
      <div className="border-border flex flex-col gap-2 border-t pt-3">
        <label className="font-medium" htmlFor="hsync-join-link">
          Join from an invitation
        </label>
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setFeedback(null)
            setView({ name: "scan" })
          }}
          className="border-border hover:bg-muted flex items-center justify-center gap-2 rounded-md border px-3 py-2 font-medium disabled:opacity-50"
        >
          <IconQrcode size={16} />
          Scan code
        </button>
        <div className="flex gap-2">
          <input
            id="hsync-join-link"
            type="text"
            value={joinInput}
            onChange={e => setJoinInput(e.target.value)}
            placeholder="Or paste a link"
            className="border-border min-w-0 flex-1 rounded-md border px-3 py-1.5 text-base sm:text-sm"
          />
          <button
            type="button"
            disabled={busy || !joinInput.trim()}
            onClick={() => handleJoin(joinInput.trim())}
            className="bg-primary text-primary-foreground rounded-md px-3 py-1.5 font-medium disabled:opacity-50"
          >
            Join
          </button>
        </div>
      </div>

      {/* One-time DXOS JSON import */}
      <div className="border-border flex items-center justify-between gap-2 border-t pt-3">
        <span className="text-muted-foreground text-xs">Import legacy DXOS export (.json)</span>
        <label className="border-border hover:bg-muted flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium">
          <IconUpload size={14} />
          Import JSON
          <input
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />
        </label>
      </div>

      {feedback && (
        <p role="status" className="text-muted-foreground text-xs">
          {feedback}
        </p>
      )}
    </div>
  )
}

/** What the dialog is showing. */
type View =
  | { name: "menu" }
  | { name: "scan" }
  | {
      name: "invitation"
      /** The one-time link. */
      link: string
      /** What the invitation is for. */
      title: string
      /** How to use it. */
      instructions: string
    }

/** Props for `SyncDialog`. */
type Props = {
  /** Whether the dialog is open. */
  open: boolean
  /** Callback when the dialog open state changes. */
  onOpenChange: (open: boolean) => void
}
