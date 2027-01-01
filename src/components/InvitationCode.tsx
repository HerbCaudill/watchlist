import { useState } from "react"
import { IconCheck, IconCopy } from "@tabler/icons-react"
import { QrCode } from "@/components/QrCode"

/** A one-time invitation shown as a QR code to scan, with its link to copy instead. */
export function InvitationCode({ link, title, instructions }: Props) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(link)
    setCopied(true)
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <p className="font-medium">{title}</p>
      <QrCode
        value={link}
        label="QR code for this invitation"
        className="aspect-square w-full max-w-80"
      />
      <p className="text-muted-foreground text-center">{instructions}</p>
      <div className="flex w-full gap-2">
        <input
          type="text"
          readOnly
          value={link}
          aria-label="Invitation link"
          onFocus={event => event.target.select()}
          className="border-border text-muted-foreground min-w-0 flex-1 rounded-md border px-3 py-1.5 text-base text-ellipsis sm:text-sm"
        />
        <button
          type="button"
          onClick={handleCopy}
          className="border-border hover:bg-muted flex items-center gap-1.5 rounded-md border px-3 py-1.5 font-medium"
        >
          {copied ? <IconCheck size={16} /> : <IconCopy size={16} />}
          {copied ? "Copied" : "Copy link"}
        </button>
      </div>
    </div>
  )
}

/** Props for `InvitationCode`. */
type Props = {
  /** The one-time invitation link. */
  link: string
  /** What the invitation is for. */
  title: string
  /** How to use the code. */
  instructions: string
}
