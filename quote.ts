import { Hono } from "hono"
import { bodyLimit } from "hono/body-limit"

type Option = { gb: number; extra: number }
type Model = {
  id: string
  base: number
  finishes: { id: string; name: string }[]
  memory: Option[]
  storage: Option[]
}
type Catalog = { models: Model[]; currency: string; simulated: boolean }

export function service(readCatalog: () => Promise<Catalog>) {
  const app = new Hono()
  app.get("/health", (c) => {
    c.header("X-Demo-Revision", "quote-20261228-b5")
    return c.json({ ok: true, service: "quote-hono" })
  })
  app.get("/", (c) =>
    c.json({
      service: "quote-hono",
      endpoint: "POST /v1/quote",
      amounts: "euro cents",
      example: { model: "air-13", finish: "sky", memory: 16, storage: 256 },
    })
  )
  app.use(
    "/v1/quote",
    bodyLimit({
      maxSize: 1024,
      onError: (c) => c.json({ error: "too_large" }, 413),
    })
  )
  app.post("/v1/quote", async (c) => {
    if (
      c.req.header("content-type")?.split(";")[0].trim() !== "application/json"
    )
      return c.json({ error: "json_required" }, 415)
    const input = await c.req.json().catch(() => null)
    if (
      !input ||
      typeof input !== "object" ||
      Object.keys(input).sort().join(",") !== "finish,memory,model,storage" ||
      typeof input.model !== "string" ||
      typeof input.finish !== "string" ||
      !Number.isSafeInteger(input.memory) ||
      !Number.isSafeInteger(input.storage)
    )
      return c.json({ error: "invalid_input" }, 400)
    try {
      const catalog = await readCatalog()
      if (catalog.currency !== "EUR" || catalog.simulated !== true)
        return c.json({ error: "invalid_catalog" }, 502)
      const model = catalog.models.find((m) => m.id === input.model)
      const finish = model?.finishes.find((f) => f.id === input.finish)
      const memory = model?.memory.find((o) => o.gb === input.memory)
      const storage = model?.storage.find((o) => o.gb === input.storage)
      if (!model || !finish || !memory || !storage)
        return c.json({ error: "unknown_option" }, 422)
      const total = model.base + memory.extra + storage.extra
      if (!Number.isSafeInteger(total) || total <= 0)
        return c.json({ error: "invalid_catalog" }, 502)
      c.header("Cache-Control", "no-store")
      return c.json({
        model: model.id,
        finish: finish.id,
        memory: memory.gb,
        storage: storage.gb,
        base: model.base,
        memoryExtra: memory.extra,
        storageExtra: storage.extra,
        total,
        currency: catalog.currency,
        simulated: true,
      })
    } catch {
      return c.json({ error: "catalog_unavailable" }, 503)
    }
  })
  return app
}
