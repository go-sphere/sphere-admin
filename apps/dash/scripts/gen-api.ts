// Generates src/api/generated.ts from swagger.json. Given the path of a Dash_swagger.json, it first
// replaces the snapshot with it: pnpm gen:api ../sphere-layout/swagger/dash/Dash_swagger.json
import { copyFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { generateApi } from "swagger-typescript-api";

const app = join(import.meta.dirname, "..");
const snapshot = join(app, "swagger.json");

// pnpm runs this in the app directory; INIT_CWD is where the user typed the command.
const source = process.argv[2];
if (source) await copyFile(resolve(process.env.INIT_CWD ?? ".", source), snapshot);

await generateApi({
  input: snapshot,
  output: join(app, "src/api"),
  fileName: "generated.ts",
  httpClientType: "axios",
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
