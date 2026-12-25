import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { generateClient } from "./index";

const spec = {
  swagger: "2.0",
  info: { title: "shop", version: "1.0.0" },
  host: "localhost:8800",
  paths: {
    "/api/item/detail/{id}": {
      get: {
        produces: ["application/json"],
        parameters: [{ type: "integer", name: "id", in: "path", required: true }],
        responses: {
          200: {
            description: "OK",
            schema: { $ref: "#/definitions/github_com_me_shop_api_entpb.Item" },
          },
        },
      },
    },
  },
  definitions: {
    "github_com_me_shop_api_entpb.Item": {
      type: "object",
      properties: {
        value: { type: "array", items: { type: "integer" } },
        sizes: { type: "array", items: { type: "integer" } },
        extra: { $ref: "#/definitions/structpb.Struct" },
      },
    },
    "structpb.Struct": {
      type: "object",
      properties: { fields: { type: "object", additionalProperties: { type: "string" } } },
    },
  },
};

let dir: string;
let snapshot: string;
let output: string;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "api-gen-"));
  snapshot = join(dir, "swagger.json");
  output = join(dir, "client.ts");
});

afterEach(() => rm(dir, { recursive: true }));

/** Serves body as the docs server of a backend would, and passes its address to run. */
async function serve(status: number, body: string, run: (url: string) => Promise<void>) {
  const server = createServer((_request, response) => response.writeHead(status).end(body));
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    await run(`http://127.0.0.1:${(server.address() as AddressInfo).port}/doc.json`);
  } finally {
    server.close();
  }
}

it("writes types that match the JSON of the backend", async () => {
  await writeFile(snapshot, JSON.stringify(spec));
  await generateClient({ snapshot, output, bytesFields: ["Item.value"] });
  const client = await readFile(output, "utf8");
  expect(client).toMatch(/export interface EntpbItem \{/);
  expect(client).toMatch(/\bvalue\?: string;/);
  expect(client).toMatch(/\bsizes\?: number\[\];/);
  expect(client).toMatch(/StructpbStruct = Record<string, any>/);
});

it("makes the same snapshot and client from the file and from the docs server", async () => {
  const file = join(dir, "Dash_swagger.json");
  await writeFile(file, JSON.stringify(spec));
  await generateClient({ source: file, snapshot, output });
  const fromFile = [await readFile(snapshot, "utf8"), await readFile(output, "utf8")];

  const { swagger, info, paths, definitions } = spec;
  const served = { basePath: "/dash/api", definitions, host: "", info, paths, swagger };
  await serve(200, JSON.stringify(served), async (source) => {
    await generateClient({ source, snapshot, output });
  });
  expect([await readFile(snapshot, "utf8"), await readFile(output, "utf8")]).toEqual(fromFile);
});

it("keeps the snapshot when the source is not a swagger file", async () => {
  await writeFile(snapshot, "before");
  await serve(200, "<html></html>", async (source) => {
    await expect(generateClient({ source, snapshot, output })).rejects.toThrow("not a Swagger 2.0");
  });
  await serve(404, "", async (source) => {
    await expect(generateClient({ source, snapshot, output })).rejects.toThrow("answered 404");
  });
  await expect(readFile(snapshot, "utf8")).resolves.toBe("before");
});

it("warns about a bytes field that the API does not have", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  await writeFile(snapshot, JSON.stringify(spec));
  await generateClient({ snapshot, output, bytesFields: ["Item.gone"] });
  expect(warn).toHaveBeenCalledWith(expect.stringContaining("Item.gone"));
  warn.mockRestore();
});
