import { readFile, writeFile } from "node:fs/promises";
import { basename, dirname } from "node:path";
import { generateApi } from "swagger-typescript-api";

export interface GenerateClientOptions {
  /**
   * The swagger JSON that swag made of the backend: a path or an http(s) address. It replaces the
   * snapshot. Without it the client is made from the snapshot as it is.
   */
  source?: string;
  /** The copy of the swagger JSON that is committed with the client. */
  snapshot: string;
  /** The TypeScript file to write. */
  output: string;
  /**
   * The proto fields of type bytes, as Message.field. In JSON they are base64 text, but swag declares
   * them just like a list of integers, so they have to be named.
   */
  bytesFields?: string[];
}

interface Definition {
  type?: string;
  description?: string;
  items?: Definition;
  properties?: Record<string, Definition>;
  additionalProperties?: Definition;
}

interface Spec {
  swagger: string;
  definitions: Record<string, Definition>;
  [key: string]: unknown;
}

/** Writes a TypeScript client on fetch for a sphere backend. Node only. */
export async function generateClient(options: GenerateClientOptions): Promise<void> {
  const { source, snapshot, output, bytesFields = [] } = options;
  if (source) {
    const spec = await load(source);
    await writeFile(snapshot, `${JSON.stringify(portable(spec), null, 2)}\n`);
  }
  const spec = await load(snapshot);
  correctTypes(spec.definitions, bytesFields);

  await generateApi({
    spec: spec as never,
    output: dirname(output),
    fileName: basename(output),
    httpClientType: "fetch",
    singleHttpClient: true,
    extractRequestBody: true,
    extractResponseBody: true,
    defaultResponseAsSuccess: true,
    silent: true,
    hooks: {
      // swag puts the Go module path in the names of entpb messages. Drop it, so that a project under
      // another module gets the same type names.
      onFormatTypeName: (typeName, rawTypeName) => {
        const entity = /(?:^|_)api_entpb\.(\w+)$/.exec(rawTypeName ?? "");
        return entity ? `Entpb${entity[1]}` : typeName;
      },
    },
  });
}

async function load(source: string): Promise<Spec> {
  const text = /^https?:/.test(source) ? await download(source) : await readFile(source, "utf8");
  let spec: Spec | undefined;
  try {
    spec = JSON.parse(text);
  } catch {
    // Such as the page of the Swagger UI in place of its doc.json.
  }
  if (spec?.swagger !== "2.0" || !spec.definitions) {
    throw new Error(`${source} is not a Swagger 2.0 file in JSON`);
  }
  return spec;
}

async function download(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response.text();
}

/**
 * The docs server of a backend sends the file of swag with another address and another order of keys.
 * Without these differences both give the same snapshot.
 */
function portable({ host, basePath, schemes, ...spec }: Spec): unknown {
  return sortKeys(spec);
}

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (typeof value !== "object" || value === null) return value;
  const entries = Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1));
  return Object.fromEntries(entries.map(([key, item]) => [key, sortKeys(item)]));
}

/** Corrects what swag says about types whose JSON differs from their Go struct. */
function correctTypes(definitions: Record<string, Definition>, bytesFields: string[]) {
  if (definitions["structpb.Struct"]) {
    definitions["structpb.Struct"] = { type: "object", additionalProperties: {} };
  }
  if (definitions["structpb.Value"]) definitions["structpb.Value"] = {};
  for (const name of bytesFields) {
    const [message = "", field = ""] = name.split(".");
    const owners = Object.entries(definitions).filter(
      ([key, { properties }]) => key.endsWith(`.${message}`) && properties?.[field],
    );
    if (owners.length === 0) console.warn(`api-gen: ${name} in bytesFields is not in the API`);
    for (const [, { properties }] of owners) {
      if (properties)
        properties[field] = { ...properties[field], type: "string", items: undefined };
    }
  }
}
