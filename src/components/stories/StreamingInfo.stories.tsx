import type { Meta, StoryObj } from "@storybook/react"
import { hboFixture, movistarFixture, netflixFixture } from "@/lib/fixtures"
import { StreamingInfo } from "../StreamingInfo"

const meta: Meta<typeof StreamingInfo> = {
  title: "Components/StreamingInfo",
  component: StreamingInfo,
}

export default meta
type Story = StoryObj<typeof StreamingInfo>

/** On services we have. */
export const OnOurServices: Story = {
  args: { services: [netflixFixture, hboFixture, movistarFixture] },
}

/** Only on a service we don't have. */
export const Elsewhere: Story = { args: { services: [movistarFixture] } }

/** Not on any service. */
export const Nowhere: Story = { args: { services: [] } }
