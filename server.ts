import { service } from "./quote"

const url = new URL("/v1/catalog", Bun.env.CATALOG_ORIGIN)
const app = service(async () => {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(3000),
    redirect: "error",
  })
  if (!res.ok) throw Error("Catalogue indisponible")
  return await res.json()
})

export const server = Bun.serve({
  port: Number(Bun.env.PORT || 8080),
  hostname: "0.0.0.0",
  fetch: app.fetch,
})

process.once("SIGTERM", () => {
  // Stop accepting requests, but finish quotes already waiting on the catalogue.
  void server.stop()
})
