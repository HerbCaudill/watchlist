import type { Meta, StoryObj } from "@storybook/react"
import { FilterRow } from "../FilterRow"

const meta: Meta<typeof FilterRow> = {
  title: "Components/FilterRow",
  component: FilterRow,
  args: {
    genres: [
      { id: 10759, name: "Action & Adventure" },
      { id: 35, name: "Comedy" },
    ],
    sortOrders: ["added", "score", "popular", "newest", "title"],
    onChange: () => {},
  },
  decorators: [
    Story => (
      <div className="bg-shell p-4">
        <Story />
      </div>
    ),
  ],
}

export default meta
type Story = StoryObj<typeof FilterRow>

/** Nothing filtered. */
export const Default: Story = {
  args: { filters: { hiddenGenres: [], services: [], sort: "added" } },
}

/** Both filters in use, with a long genre name. */
export const Filtered: Story = {
  args: { filters: { hiddenGenres: [35], services: [8, 119], sort: "score" } },
}
