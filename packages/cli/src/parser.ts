export type ParsedFlags = Record<string, string | boolean>;

const BOOLEAN_FLAGS = new Set([
  "help",
  "h",
  "version",
  "v",
  "yes",
  "y",
  "cluster",
  "contributor",
  "foreground",
  "gpu",
  "json",
]);

export function parseFlags(argv: string[]): { positional: string[]; flags: ParsedFlags } {
  const positional: string[] = [];
  const flags: ParsedFlags = {};
  let endOfFlags = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;

    if (endOfFlags) {
      positional.push(arg);
      continue;
    }

    if (arg === "--") {
      endOfFlags = true;
      continue;
    }

    if (arg.startsWith("--")) {
      const rest = arg.slice(2);
      const eq = rest.indexOf("=");
      if (eq !== -1) {
        const key = rest.slice(0, eq);
        const rawVal = rest.slice(eq + 1);
        if (rawVal === "true") {
          flags[key] = true;
        } else if (rawVal === "false") {
          flags[key] = false;
        } else {
          flags[key] = rawVal;
        }
      } else {
        const key = rest;
        if (BOOLEAN_FLAGS.has(key)) {
          flags[key] = true;
        } else {
          const next = argv[i + 1];
          if (next !== undefined && !next.startsWith("-")) {
            flags[key] = next;
            i++;
          } else {
            flags[key] = true;
          }
        }
      }
    } else if (arg.startsWith("-") && arg.length >= 2) {
      const key = arg.slice(1);
      if (BOOLEAN_FLAGS.has(key)) {
        flags[key] = true;
      } else {
        const next = argv[i + 1];
        if (next !== undefined && !next.startsWith("-")) {
          flags[key] = next;
          i++;
        } else {
          flags[key] = true;
        }
      }
    } else {
      positional.push(arg);
    }
  }
  return { positional, flags };
}

