import { IconUser } from "@tabler/icons-react"
import type { CastMember } from "@/types"

/** A title's main cast, each with a photo and who they play. */
export function CastList({ cast }: Props) {
  return (
    <section>
      <h3 className="mb-3 font-semibold">Cast</h3>
      <ul
        aria-label="Cast"
        className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-x-4 gap-y-5"
      >
        {cast.map(({ id, name, character, photoUrl }) => (
          <li key={id} className="text-xs">
            <div className="bg-muted text-muted-foreground mb-1.5 flex aspect-4/5 items-center justify-center overflow-hidden rounded-md">
              {photoUrl ? (
                <img src={photoUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
              ) : (
                <IconUser size={28} stroke={1.5} />
              )}
            </div>
            <p className="font-medium">{name}</p>
            {character && <p className="text-muted-foreground">{character}</p>}
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Props for the CastList component. */
type Props = {
  /** The cast, most important first. */
  cast: CastMember[]
}
