import { parseArgs } from "node:util"
import type { WatchlistCliContext } from "@/cli/types"
import { createWatchlistActions } from "@/lib/createWatchlistActions"
import { watchlistItemToMediaItem } from "@/lib/watchlistItemToMediaItem"
import type { WatchlistItem } from "@/schema/WatchlistItem"
import type { MediaItem, MediaType } from "@/types"

/** Run one `watchlist` command and return its result, or throw an error that says what's wrong. */
export async function runWatchlistCli(
  /** Command-line arguments, starting with the command. */
  args: string[],
  /** The watchlist, and the services that look titles up. */
  context: WatchlistCliContext,
) {
  const { collection, search, lookUp, getScores } = context
  const actions = createWatchlistActions(collection)
  const { values, positionals } = parseArgs({ args, options: OPTIONS, allowPositionals: true })
  const [command, ...rest] = positionals
  const person = values.person?.trim().toLowerCase() || context.personKey
  const mediaType = parseMediaType(values.type)

  /** Get a title to change, from its saved record if there is one. */
  const findTitle = async (id: string): Promise<MediaItem> => {
    const ref = parseId(id)
    const saved = await collection.get(id)
    return saved ? watchlistItemToMediaItem(saved) : lookUp(ref.mediaType, ref.tmdbId)
  }

  /** Get what's saved for a title after a change, or null if nothing is. */
  const readBack = async (id: string) => {
    const saved = await collection.get(id)
    return saved ? { id, ...saved } : null
  }

  switch (command) {
    case "list": {
      const isListed = ({ data }: { data: WatchlistItem }) => {
        const watched = data.byPerson?.[person]?.watched ?? false
        if (!values.all && data.onWatchlist === false) return false
        if (mediaType && data.mediaType !== mediaType) return false
        if (values.watched && !watched) return false
        if (values.unwatched && watched) return false
        return true
      }
      return (await collection.list())
        .filter(isListed)
        .sort((a, b) => b.data.addedAt.localeCompare(a.data.addedAt))
        .map(({ id, data }) => ({ id, ...data }))
    }

    case "search": {
      const query = rest.join(" ")
      if (!query) throw new Error("Say what to search for, such as `watchlist search arrival`.")
      const mediaTypes: MediaType[] = mediaType ? [mediaType] : ["movie", "tv"]
      const results = await Promise.all(mediaTypes.map(type => search(query, type)))
      return Promise.all(
        results.flat().map(async ({ id, title, year, overview }) => {
          const saved = await collection.get(id)
          return {
            id,
            title,
            year,
            overview,
            onWatchlist: saved !== undefined && saved.onWatchlist !== false,
            byPerson: saved?.byPerson ?? {},
          }
        }),
      )
    }

    case "add": {
      const [id = ""] = rest
      await actions.add(await findTitle(id))
      return readBack(id)
    }

    case "remove": {
      const [id = ""] = rest
      const ref = parseId(id)
      const saved = await collection.get(id)
      if (!saved || saved.onWatchlist === false) throw new Error(`${id} isn't on the watchlist.`)
      await actions.remove(ref)
      return readBack(id)
    }

    case "watched":
    case "unwatched": {
      const [id = ""] = rest
      await actions.setWatched(await findTitle(id), command === "watched", person)
      return readBack(id)
    }

    case "rescore": {
      const saved = await collection.list()
      const scores = await getScores(saved.map(({ data }) => data))
      const changes = saved.flatMap(({ id, data }) => {
        const from = data.normalizedScore ?? null
        const to = scores.get(id) ?? null
        return to === null || to === from
          ? []
          : [{ data, change: { id, title: data.title, from, to } }]
      })
      for (const { data, change } of changes) await actions.setScore(data, change.to)
      return changes.map(({ change }) => change)
    }

    default:
      throw new Error(`Unknown command: ${command}. Run \`watchlist help\` to see them all.`)
  }
}

/** Get the media type and TMDB ID from a title's ID. */
function parseId(
  /** The title's ID, such as `movie-329865`. */
  id: string,
) {
  const [, mediaType, tmdbId] = /^(movie|tv)-(\d+)$/.exec(id) ?? []
  if (!mediaType) {
    throw new Error(`"${id}" isn't a title's ID. Use one from \`search\`, such as movie-329865.`)
  }
  return { mediaType: mediaType as MediaType, tmdbId: Number(tmdbId) }
}

/** Check the value of `--type`. */
function parseMediaType(
  /** The value given, if any. */
  value: string | undefined,
): MediaType | undefined {
  if (value === undefined || value === "movie" || value === "tv") return value
  throw new Error("--type has to be movie or tv.")
}

const OPTIONS = {
  /** Whose watched state to read or change. */
  person: { type: "string" },
  /** Only movies or only TV shows. */
  type: { type: "string" },
  /** Include titles that aren't on the watchlist but that someone has watched or rejected. */
  all: { type: "boolean" },
  /** Only titles the person has watched. */
  watched: { type: "boolean" },
  /** Only titles the person hasn't watched. */
  unwatched: { type: "boolean" },
} as const
