import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { hboFixture, movistarFixture, netflixFixture } from "@/lib/fixtures"
import { StreamingInfo } from "../StreamingInfo"

describe("StreamingInfo", () => {
  it("lists only the services we have when a title is on any of them", () => {
    render(<StreamingInfo services={[movistarFixture, hboFixture, netflixFixture]} />)
    expect(screen.getByText("Netflix")).toBeInTheDocument()
    expect(screen.getByText("HBO Max")).toBeInTheDocument()
    expect(screen.queryByText(/Movistar/)).not.toBeInTheDocument()
  })

  it("says where else it is when it's on none of them", () => {
    render(<StreamingInfo services={[movistarFixture]} />)
    expect(screen.getByText(/Not on your services/)).toHaveTextContent("Movistar Plus+")
  })

  it("doesn't count a service's add-on channels as the service itself", () => {
    const channel = { ...hboFixture, id: 1825, name: "HBO Max Amazon Channel" }
    render(<StreamingInfo services={[channel]} />)
    expect(screen.getByText(/Not on your services/)).toHaveTextContent("HBO Max Amazon Channel")
  })

  it("says when it isn't streaming anywhere", () => {
    render(<StreamingInfo services={[]} />)
    expect(screen.getByText("Not streaming in Spain")).toBeInTheDocument()
  })

  it("credits JustWatch", () => {
    render(<StreamingInfo services={[netflixFixture]} />)
    expect(screen.getByRole("link", { name: "JustWatch" })).toBeInTheDocument()
  })
})
