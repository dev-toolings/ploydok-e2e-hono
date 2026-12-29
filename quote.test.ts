import { expect, test } from "bun:test"
import { service } from "./quote"

const catalog = {
  currency: "EUR",
  simulated: true,
  models: [
    {
      id: "unit",
      base: 123000,
      finishes: [{ id: "sky", name: "Bleu ciel" }],
      memory: [{ gb: 24, extra: 23000 }],
      storage: [{ gb: 512, extra: 23000 }],
    },
  ],
}
const app = service(() => Promise.resolve(catalog))
const sample = { model: "unit", finish: "sky", memory: 24, storage: 512 }
const post = (body: unknown, api = app) =>
  api.request("/v1/quote", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  })
test("prices come from the catalogue, in cents", async () => {
  const response = await post(sample)
  expect(response.status).toBe(200)
  expect(await response.json()).toMatchObject({
    total: 169000,
    currency: "EUR",
    simulated: true,
  })
})
test("rejects supplied prices or unsupported hardware", async () => {
  expect((await post({ ...sample, total: 1 })).status).toBe(400)
  expect((await post({ ...sample, storage: "512" })).status).toBe(400)
  expect((await post({ ...sample, memory: 96 })).status).toBe(422)
  expect((await post({ ...sample, finish: "missing" })).status).toBe(422)
})
test("the API never invents a fallback price", async () => {
  const offline = service(async () => {
    throw Error()
  })
  expect((await post(sample, offline)).status).toBe(503)
})
test("rejects oversized or malformed requests", async () => {
  expect((await post({ ...sample, model: "a".repeat(1025) })).status).toBe(413)
  expect(
    (await app.request("/v1/quote", { method: "POST", body: "x" })).status
  ).toBe(415)
})

test("SIGTERM lets a quote finish while the catalogue is responding", async () => {
  const upstream = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch() {
      child.kill("SIGTERM")
      await Bun.sleep(100)
      return Response.json(catalog)
    },
  })
  const child = Bun.spawn(
    [
      process.execPath,
      "-e",
      'import { server } from "./server.ts"; console.log(server.port)',
    ],
    {
      cwd: import.meta.dir,
      env: { CATALOG_ORIGIN: upstream.url.href, PORT: "0" },
      stdout: "pipe",
    }
  )
  try {
    const { value } = await child.stdout.getReader().read()
    const port = Number(new TextDecoder().decode(value))
    expect(port).toBeGreaterThan(0)
    const result = await fetch(`http://127.0.0.1:${port}/v1/quote`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(sample),
      signal: AbortSignal.timeout(3000),
    })
    expect(result.status).toBe(200)
    expect(await result.json()).toMatchObject({ total: 169000 })
    expect(await child.exited).toBe(0)
  } finally {
    if (child.exitCode === null) child.kill()
    await upstream.stop(true)
  }
})
