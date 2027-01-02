import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { movieFixture, noRatingsFixture, noPosterFixture, tvShowFixture } from "@/lib/fixtures"
import type { MediaItem } from "@/types"
import { MediaDetail } from "../MediaDetail"

describe("MediaDetail", () => {
  it("renders the title", () => {
    render(<MediaDetail item={movieFixture} />)
    expect(screen.getByText("Fight Club")).toBeInTheDocument()
  })

  it("renders the year", () => {
    render(<MediaDetail item={movieFixture} />)
    expect(screen.getByText("1999")).toBeInTheDocument()
  })

  it("does not render year when item has no year", () => {
    const itemWithoutYear = { ...movieFixture, year: undefined }
    render(<MediaDetail item={itemWithoutYear} />)
    expect(screen.queryByText("1999")).not.toBeInTheDocument()
  })

  it("renders the poster image", () => {
    render(<MediaDetail item={movieFixture} />)
    const img = screen.getByRole("img", { name: "Fight Club" })
    expect(img).toBeInTheDocument()
  })

  it("renders a poster placeholder when posterUrl is undefined", () => {
    render(<MediaDetail item={noPosterFixture} />)
    expect(screen.getByLabelText("The Obscure Indie Film")).toBeInTheDocument()
  })

  it("renders the overview text", () => {
    render(<MediaDetail item={movieFixture} />)
    expect(screen.getByText(movieFixture.overview!)).toBeInTheDocument()
  })

  it("does not render overview when not provided", () => {
    const itemWithoutOverview = { ...movieFixture, overview: undefined }
    render(<MediaDetail item={itemWithoutOverview} />)
    expect(screen.queryByText(movieFixture.overview!)).not.toBeInTheDocument()
  })

  it("shows each season's IMDb rating", () => {
    const seasonRatings = [
      { season: 1, score: 8.9 },
      { season: 2, score: 8 },
    ]
    render(<MediaDetail item={tvShowFixture} seasonRatings={seasonRatings} />)
    const seasons = within(screen.getByRole("list", { name: "IMDb by season" }))
    expect(seasons.getAllByRole("listitem").map(item => item.textContent)).toEqual([
      "S18.9",
      "S28.0",
    ])
  })

  it("lets the current person reject a title, or change their mind", async () => {
    const user = userEvent.setup()
    const onToggleNotInterested = vi.fn()
    const props = { item: movieFixture, currentPersonKey: "herb", onToggleNotInterested }
    const { rerender } = render(<MediaDetail {...props} />)

    await user.click(screen.getByRole("button", { name: "Not interested", pressed: false }))
    expect(onToggleNotInterested).toHaveBeenLastCalledWith(true)

    rerender(
      <MediaDetail {...props} byPerson={{ herb: { watched: false, notInterested: true } }} />,
    )
    await user.click(screen.getByRole("button", { name: "Not interested", pressed: true }))
    expect(onToggleNotInterested).toHaveBeenLastCalledWith(false)
  })

  it("offers to reject only titles that Discover could still suggest", () => {
    const props = { item: movieFixture, currentPersonKey: "herb", onToggleNotInterested: () => {} }
    const { rerender } = render(<MediaDetail {...props} isOnWatchlist />)
    expect(screen.queryByRole("button", { name: "Not interested" })).not.toBeInTheDocument()

    rerender(<MediaDetail {...props} byPerson={{ herb: { watched: true } }} />)
    expect(screen.queryByRole("button", { name: "Not interested" })).not.toBeInTheDocument()
  })

  it("links to a Google search for the title", () => {
    const { rerender } = render(<MediaDetail item={movieFixture} />)
    const search = () =>
      new URL(screen.getByRole<HTMLAnchorElement>("link", { name: /google/i }).href)
    expect(search().origin).toBe("https://www.google.com")
    expect(search().searchParams.get("q")).toBe("Fight Club 1999 movie")

    rerender(<MediaDetail item={{ ...tvShowFixture, title: "Will & Grace", year: undefined }} />)
    expect(search().searchParams.get("q")).toBe("Will & Grace TV show")
  })

  it("renders the score badge when normalizedScore is present", () => {
    render(<MediaDetail item={movieFixture} />)
    expect(screen.getByText("82")).toBeInTheDocument()
  })

  it("does not render the score badge when normalizedScore is null", () => {
    render(<MediaDetail item={noRatingsFixture} />)
    // The score badge should not be present at all
    const badges = screen.queryAllByText(/^\d+$/)
    // There should be no standalone number badges (the ratings bar has its own format)
    expect(badges.filter(el => el.closest("[data-testid='score-badge']"))).toHaveLength(0)
  })

  it("renders the score badge and ratings bar in the same row", () => {
    const { container } = render(<MediaDetail item={movieFixture} />)
    const ratingsRow = container.querySelector("[data-testid='ratings-row']")
    expect(ratingsRow).toBeInTheDocument()
    // The row should contain both the score badge and the ratings bar
    expect(ratingsRow!.querySelector("[data-testid='score-badge']")).toBeInTheDocument()
    expect(ratingsRow!.textContent).toContain("RT Critics")
  })

  it("renders ratings from the ratings bar", () => {
    render(<MediaDetail item={movieFixture} />)
    expect(screen.getByText("RT Critics")).toBeInTheDocument()
    expect(screen.getByText("Metacritic")).toBeInTheDocument()
    expect(screen.getByText("IMDb")).toBeInTheDocument()
  })

  it("shows a movie's length, genres, director, and cast", () => {
    render(
      <MediaDetail
        item={movieFixture}
        genres={[
          { id: 18, name: "Drama" },
          { id: 53, name: "Thriller" },
        ]}
        details={{
          runtime: 139,
          makers: ["David Fincher"],
          cast: [{ id: 819, name: "Edward Norton", character: "Narrator" }],
        }}
      />,
    )
    expect(screen.getByText("2h 19m")).toBeInTheDocument()
    expect(screen.getByText("Drama, Thriller")).toBeInTheDocument()
    expect(screen.getByText("Directed by David Fincher")).toBeInTheDocument()
    expect(
      within(screen.getByRole("list", { name: "Cast" })).getByText("Edward Norton"),
    ).toBeInTheDocument()
    expect(screen.getByText("Narrator")).toBeInTheDocument()
  })

  it("shows a show's seasons and creators", () => {
    render(
      <MediaDetail
        item={tvShowFixture}
        details={{ seasons: 1, makers: ["Ann Lee", "Bo Diaz"], cast: [] }}
      />,
    )
    expect(screen.getByText("1 season")).toBeInTheDocument()
    expect(screen.getByText("Created by Ann Lee and Bo Diaz")).toBeInTheDocument()
    expect(screen.queryByRole("list", { name: "Cast" })).not.toBeInTheDocument()
  })

  describe("trailer section", () => {
    const itemWithTrailer: MediaItem = {
      ...movieFixture,
      trailerKey: "SUXWAEX2jlg",
    }

    it("renders a YouTube iframe when trailerKey is present", () => {
      render(<MediaDetail item={itemWithTrailer} />)
      const iframe = screen.getByTitle("Trailer")
      expect(iframe).toBeInTheDocument()
      expect(iframe.tagName).toBe("IFRAME")
    })

    it("sets the correct YouTube embed URL from trailerKey", () => {
      render(<MediaDetail item={itemWithTrailer} />)
      const iframe = screen.getByTitle("Trailer") as HTMLIFrameElement
      expect(iframe.src).toBe("https://www.youtube.com/embed/SUXWAEX2jlg")
    })

    it("sets allowFullScreen on the iframe", () => {
      render(<MediaDetail item={itemWithTrailer} />)
      const iframe = screen.getByTitle("Trailer") as HTMLIFrameElement
      expect(iframe.allowFullscreen).toBe(true)
    })

    it("has a 16:9 aspect ratio container", () => {
      const { container } = render(<MediaDetail item={itemWithTrailer} />)
      const wrapper = container.querySelector(".aspect-video")
      expect(wrapper).toBeInTheDocument()
    })

    it("does not render an iframe when trailerKey is undefined", () => {
      render(<MediaDetail item={movieFixture} />)
      expect(screen.queryByTitle("Trailer")).not.toBeInTheDocument()
    })

    it("does not render an iframe when trailerKey is null", () => {
      const itemWithNullTrailer: MediaItem = { ...movieFixture, trailerKey: null }
      render(<MediaDetail item={itemWithNullTrailer} />)
      expect(screen.queryByTitle("Trailer")).not.toBeInTheDocument()
    })

    it("does not render the trailer section at all when trailerKey is absent", () => {
      const { container } = render(<MediaDetail item={movieFixture} />)
      // No aspect-video container should be present
      expect(container.querySelector(".aspect-video")).not.toBeInTheDocument()
    })
  })

  describe("back button", () => {
    it("renders a back button", () => {
      render(<MediaDetail item={movieFixture} onClose={() => {}} />)
      expect(screen.getByRole("button", { name: /back/i })).toBeInTheDocument()
    })

    it("calls onClose when the back button is clicked", async () => {
      const user = userEvent.setup()
      const onClose = vi.fn()
      render(<MediaDetail item={movieFixture} onClose={onClose} />)
      await user.click(screen.getByRole("button", { name: /back/i }))
      expect(onClose).toHaveBeenCalledOnce()
    })

    it("does not render the back button when onClose is not provided", () => {
      render(<MediaDetail item={movieFixture} />)
      expect(screen.queryByRole("button", { name: /back/i })).not.toBeInTheDocument()
    })
  })

  describe("action button", () => {
    it("can be marked watched without being on the watchlist", async () => {
      const onToggleWatched = vi.fn()
      render(
        <MediaDetail item={movieFixture} isOnWatchlist={false} onToggleWatched={onToggleWatched} />,
      )
      await userEvent.click(screen.getByRole("button", { name: "Mark watched" }))
      expect(onToggleWatched).toHaveBeenCalledWith(true)
    })

    it("shows add button when not on watchlist", () => {
      render(<MediaDetail item={movieFixture} isOnWatchlist={false} onAction={() => {}} />)
      expect(screen.getByRole("button", { name: /add to watchlist/i })).toBeInTheDocument()
    })

    it("shows remove button when on watchlist", () => {
      render(<MediaDetail item={movieFixture} isOnWatchlist={true} onAction={() => {}} />)
      expect(screen.getByRole("button", { name: /remove from watchlist/i })).toBeInTheDocument()
    })

    it("calls onAction with the item when clicked", async () => {
      const user = userEvent.setup()
      const onAction = vi.fn()
      render(<MediaDetail item={movieFixture} isOnWatchlist={false} onAction={onAction} />)
      await user.click(screen.getByRole("button", { name: /add to watchlist/i }))
      expect(onAction).toHaveBeenCalledOnce()
      expect(onAction).toHaveBeenCalledWith(movieFixture)
    })

    it("does not render the action button when onAction is not provided", () => {
      render(<MediaDetail item={movieFixture} />)
      expect(screen.queryByRole("button", { name: /add to watchlist/i })).not.toBeInTheDocument()
      expect(
        screen.queryByRole("button", { name: /remove from watchlist/i }),
      ).not.toBeInTheDocument()
    })

    it("renders the action button before the trailer section", () => {
      const itemWithTrailer: MediaItem = { ...movieFixture, trailerKey: "SUXWAEX2jlg" }
      const { container } = render(
        <MediaDetail item={itemWithTrailer} isOnWatchlist={false} onAction={() => {}} />,
      )
      const actionButton = screen.getByRole("button", { name: /add to watchlist/i })
      const trailer = container.querySelector("iframe[title='Trailer']")!
      // The action button should come before the trailer in DOM order
      expect(
        actionButton.compareDocumentPosition(trailer) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy()
    })

    it("renders the action button before the overview text", () => {
      render(<MediaDetail item={movieFixture} isOnWatchlist={false} onAction={() => {}} />)
      const actionButton = screen.getByRole("button", { name: /add to watchlist/i })
      const overview = screen.getByText(movieFixture.overview!)
      // The action button should come before the overview in DOM order
      expect(
        actionButton.compareDocumentPosition(overview) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy()
    })
  })
})
