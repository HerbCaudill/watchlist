import { useState } from "react"
import { IconCheck, IconCopy, IconDevices, IconUpload, IconUserPlus } from "@tabler/icons-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useHsync } from "@/hsync/HsyncProvider"

/** Modal dialog for managing hsync device links, family invitations, and one-time DXOS import. */
export function SyncDialog({ open, onOpenChange }: Props) {
  const {
    identity,
    status,
    error,
    createDeviceLink,
    createPersonInvitation,
    joinLink,
    importDxosJson,
  } = useHsync()

  const [generatedLink, setGeneratedLink] = useState<string | null>(null)
  const [generatedLabel, setGeneratedLabel] = useState<string>("")
  const [copied, setCopied] = useState(false)
  const [personName, setPersonName] = useState("Lynne")
  const [joinInput, setJoinInput] = useState("")
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)

  const handleCreateDeviceLink = async () => {
    setBusy(true)
    setFeedback(null)
    try {
      const link = await createDeviceLink()
      setGeneratedLabel("One-time device link")
      setGeneratedLink(link)
      setCopied(false)
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  const handleCreatePersonInvite = async () => {
    setBusy(true)
    setFeedback(null)
    try {
      const link = await createPersonInvitation(personName)
      setGeneratedLabel(`One-time person invitation${personName ? ` for ${personName}` : ""}`)
      setGeneratedLink(link)
      setCopied(false)
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  const handleCopy = async () => {
    if (!generatedLink) return
    await navigator.clipboard.writeText(generatedLink)
    setCopied(true)
  }

  const handleJoin = async () => {
    if (!joinInput.trim()) return
    setBusy(true)
    setFeedback(null)
    try {
      await joinLink(joinInput.trim())
      setJoinInput("")
      setFeedback("Device enrolled and synced.")
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  const handleImportFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    setBusy(true)
    setFeedback(null)
    try {
      const text = await file.text()
      const result = await importDxosJson(JSON.parse(text))
      setFeedback(
        `Imported ${result.imported} item${result.imported === 1 ? "" : "s"}${result.skipped ? ` (${result.skipped} skipped)` : ""}.`,
      )
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
      event.target.value = ""
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Sync & devices</DialogTitle>
          <DialogDescription>
            {status === "ready" && identity
              ? `Signed in as ${identity.personName ?? "Unnamed"} · ${identity.syncServer?.url ?? "local only"}`
              : (error ?? "Connecting to hsync...")}
          </DialogDescription>
        </DialogHeader>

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
                className="border-border min-w-0 flex-1 rounded-md border px-3 py-1.5"
              />
              <button
                type="button"
                disabled={busy || status !== "ready"}
                onClick={handleCreatePersonInvite}
                className="border-border hover:bg-muted flex items-center gap-1.5 rounded-md border px-3 py-1.5 font-medium disabled:opacity-50"
              >
                <IconUserPlus size={16} />
                Invite person
              </button>
            </div>
          </div>

          {generatedLink && (
            <div className="bg-muted flex flex-col gap-1.5 rounded-md p-3">
              <div className="flex items-center justify-between">
                <span className="font-medium">{generatedLabel}</span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="hover:text-foreground text-muted-foreground flex items-center gap-1 text-xs"
                >
                  {copied ? <IconCheck size={14} /> : <IconCopy size={14} />}
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
              <code className="text-xs break-all">{generatedLink}</code>
            </div>
          )}

          {/* Join existing link */}
          <div className="border-border flex flex-col gap-2 border-t pt-3">
            <label className="font-medium" htmlFor="hsync-join-link">
              Join from invitation link
            </label>
            <div className="flex gap-2">
              <input
                id="hsync-join-link"
                type="text"
                value={joinInput}
                onChange={e => setJoinInput(e.target.value)}
                placeholder="Paste #hsync=... link"
                className="border-border min-w-0 flex-1 rounded-md border px-3 py-1.5"
              />
              <button
                type="button"
                disabled={busy || !joinInput.trim()}
                onClick={handleJoin}
                className="bg-primary text-primary-foreground rounded-md px-3 py-1.5 font-medium disabled:opacity-50"
              >
                Join
              </button>
            </div>
          </div>

          {/* One-time DXOS JSON import */}
          <div className="border-border flex items-center justify-between border-t pt-3">
            <span className="text-muted-foreground text-xs">Import legacy DXOS export (.json)</span>
            <label className="border-border hover:bg-muted flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium">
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

          {feedback && <p className="text-muted-foreground text-xs">{feedback}</p>}
        </div>
      </DialogContent>
    </Dialog>
  )
}

/** Props for `SyncDialog`. */
type Props = {
  /** Whether the dialog is open. */
  open: boolean
  /** Callback when the dialog open state changes. */
  onOpenChange: (open: boolean) => void
}
