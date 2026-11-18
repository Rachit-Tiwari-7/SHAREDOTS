import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { zodToJsonSchema } from "zod-to-json-schema";
import {
  JobSpecSchema,
  MessageEnvelopeSchema,
  PAYLOAD_SCHEMAS,
  TaskManifestSchema,
  WorkerCapabilitiesSchema,
} from "./schemas.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const schemaDir = resolve(__dirname, "../schema");
mkdirSync(schemaDir, { recursive: true });

const targets: Array<{ name: string; schema: Parameters<typeof zodToJsonSchema>[0] }> = [
  { name: "message-envelope", schema: MessageEnvelopeSchema },
  { name: "worker-capabilities", schema: WorkerCapabilitiesSchema },
  { name: "job-spec", schema: JobSpecSchema },
  { name: "task-manifest", schema: TaskManifestSchema },
];

for (const [msgType, payloadSchema] of Object.entries(PAYLOAD_SCHEMAS)) {
  targets.push({
    name: `payload-${msgType.replace(/\./g, "-")}`,
    schema: payloadSchema,
  });
}

for (const target of targets) {
  const jsonSchema = zodToJsonSchema(target.schema, {
    name: target.name,
    $refStrategy: "none",
  });
  const outPath = resolve(schemaDir, `${target.name}.schema.json`);
  writeFileSync(outPath, `${JSON.stringify(jsonSchema, null, 2)}\n`, "utf8");
}

console.log(`Generated ${targets.length} JSON Schema files in ${schemaDir}`);
