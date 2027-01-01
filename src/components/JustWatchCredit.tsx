/** Credit for the streaming data, which TMDB requires wherever it's shown. */
export function JustWatchCredit() {
  return (
    <span className="text-muted-foreground text-xs">
      Streaming data from{" "}
      <a
        href="https://www.justwatch.com"
        target="_blank"
        rel="noreferrer"
        className="hover:text-foreground underline underline-offset-2"
      >
        JustWatch
      </a>
    </span>
  )
}
