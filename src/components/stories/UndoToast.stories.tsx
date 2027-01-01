import type { Meta, StoryObj } from "@storybook/react"
import { UndoToast } from "../UndoToast"

const meta: Meta<typeof UndoToast> = {
  title: "Components/UndoToast",
  component: UndoToast,
  args: { onUndo: () => {}, onExpire: () => {} },
}

export default meta
type Story = StoryObj<typeof UndoToast>

/** A short message. */
export const Default: Story = {
  args: { message: "Marked Fight Club as watched" },
}

/** A message too long for a phone, which is cut off so Undo stays visible. */
export const LongMessage: Story = {
  args: {
    message:
      "Added Dr. Strangelove or: How I Learned to Stop Worrying and Love the Bomb to your watchlist",
  },
}
