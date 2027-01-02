import type { LaunchOptions } from "@playwright/test"

/**
 * Browser launch options that keep tests off the internet, so that they can't use up the APIs'
 * daily limits or add devices to the real sync server. Requests that a test answers itself with
 * `page.route` still work, and anything else fails as if offline. It covers every page a test opens.
 */
export const blockNetwork: LaunchOptions = {
  args: [`--host-resolver-rules=${["MAP * ~NOTFOUND", ...allowedHosts().map(exclude)].join(", ")}`],
}

/** Settings for the app's server that keep it from passing requests on to MDBList. */
export const blockProxy = { MDBLIST_URL: "http://127.0.0.1:9" }

/** List the hosts that tests can reach: this machine, and a sync server if one was asked for. */
function allowedHosts() {
  // This is only set for the live sync tests. The one in .env is for the app, and isn't loaded here.
  const syncServer = process.env.VITE_HSYNC_SERVER_URL
  return ["localhost", "127.0.0.1", ...(syncServer ? [new URL(syncServer).hostname] : [])]
}

/** Write a rule that lets requests to a host through. */
function exclude(
  /** The host. */
  host: string,
) {
  return `EXCLUDE ${host}`
}
