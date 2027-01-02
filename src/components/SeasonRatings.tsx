import { useId } from "react"
import { RatingDisplay } from "@/components/RatingDisplay"
import type { SeasonRating } from "@/types"

/** How each of a show's seasons is rated on IMDb. */
export function SeasonRatings({ ratings }: Props) {
  const headingId = useId()
  return (
    <section>
      <h3 id={headingId} className="text-muted-foreground mb-1.5 text-xs font-medium">
        IMDb by season
      </h3>
      <ul aria-labelledby={headingId} className="flex flex-wrap gap-x-5 gap-y-2">
        {ratings.map(({ season, score }) => (
          <li key={season}>
            <RatingDisplay label={`S${season}`} value={score.toFixed(1)} score={score * 10} />
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Props for the SeasonRatings component. */
type Props = {
  /** The rating of each season that has one, in order. */
  ratings: SeasonRating[]
}
