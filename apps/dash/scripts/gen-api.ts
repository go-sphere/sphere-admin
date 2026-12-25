// Writes src/api/generated.ts. SPHERE_SWAGGER says where the swagger JSON of the backend is: a path, from
// the root of this repository, or an http(s) address. Without it the client is made from swagger.json.
import { join } from "node:path";
import { generateClient } from "@sphere/api-gen";
import { loadEnv } from "vite";

const app = join(import.meta.dirname, "..");
const source = loadEnv("development", app, "SPHERE_").SPHERE_SWAGGER;
process.chdir(join(app, "../.."));

await generateClient({
  source,
  snapshot: join(app, "swagger.json"),
  output: join(app, "src/api/generated.ts"),
  // The bytes fields of your proto files. swag cannot tell them from a list of integers.
  bytesFields: ["KeyValueStore.value"],
});
console.log(`Generated the API client from ${source || "apps/dash/swagger.json"}`);
