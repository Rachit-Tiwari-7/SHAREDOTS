import React from "react";

export const DEFAULT_PYTHON_SNIPPET = [
  "import sys",
  "import time",
  "",
  "",
  "def run_partition() -> None:",
  '    """Execute distributed compute workload on worker host."""',
  '    print(f"Executing task on {sys.platform}...")',
  "    started = time.perf_counter()",
  "",
  "    total = sum(i * i for i in range(10_000_000))",
  "    elapsed_ms = (time.perf_counter() - started) * 1000",
  "",
  '    print(f"Result: {total} | Time: {elapsed_ms:.2f} ms")',
  "",
  "",
  'if __name__ == "__main__":',
  "    run_partition()",
  "",
].join("\n");

export const NUMPY_SAMPLE_SNIPPET = [
  "import sys",
  "import time",
  "import numpy as np",
  "",
  "",
  "def run_matrix_kernel(dim: int = 256) -> None:",
  '    """Run randomized matrix dot product on assigned shard."""',
  '    print(f"Executing NumPy partition on node: {sys.platform}")',
  "    a = np.random.randn(dim, dim).astype(np.float32)",
  "    b = np.random.randn(dim, dim).astype(np.float32)",
  "",
  "    started = time.perf_counter()",
  "    c = np.dot(a, b)",
  "    elapsed_ms = (time.perf_counter() - started) * 1000",
  "",
  '    print(f"Trace: {np.trace(c):.4f} | Compute: {elapsed_ms:.2f} ms")',
  "",
  "",
  'if __name__ == "__main__":',
  "    run_matrix_kernel()",
  "",
].join("\n");

/** Normalize indentation, trailing spaces, and blank-line spacing (PEP-8 / Prettier style). */
export function formatPythonCode(source: string): string {
  const normalized = source.replace(/\r\n/g, "\n").split("\n");
  const out: string[] = [];
  let consecutiveBlanks = 0;

  for (const rawLine of normalized) {
    const leadingTabsReplaced = rawLine.replace(/^\t+/, (tabs) => "    ".repeat(tabs.length));
    const trimmed = leadingTabsReplaced.replace(/[ \t]+$/, "");

    if (trimmed === "") {
      consecutiveBlanks += 1;
      if (out.length > 0 && consecutiveBlanks <= 2) {
        out.push("");
      }
      continue;
    }

    if (/^(def |class |if __name__ ==)/.test(trimmed) && out.length > 0) {
      while (consecutiveBlanks < 2 && out[out.length - 1] !== undefined) {
        if (out.length >= 2 && out[out.length - 1] === "" && out[out.length - 2] === "") {
          break;
        }
        out.push("");
        consecutiveBlanks += 1;
      }
    }

    consecutiveBlanks = 0;
    out.push(trimmed);
  }

  while (out.length > 0 && out[out.length - 1] === "") {
    out.pop();
  }

  return `${out.join("\n")}\n`;
}

const PYTHON_TOKEN_REGEX =
  /(#[^\n]*|"""[\s\S]*?"""|'''[\s\S]*?'''|f?"(?:\\.|[^"\\])*"|f?'(?:\\.|[^'\\])*'|\b(?:import|from|as|def|class|return|yield|for|in|while|if|elif|else|try|except|finally|with|pass|break|continue|lambda|and|or|not|is|True|False|None|print|range|sum|len|int|float|str)\b|\b\d+(?:_\d+)*(?:\.\d+)?\b)/g;

/** Render syntax-highlighted React spans matching the dark/greenish dashboard palette. */
export function renderHighlightedPython(code: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  PYTHON_TOKEN_REGEX.lastIndex = 0;

  while ((match = PYTHON_TOKEN_REGEX.exec(code)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(code.slice(lastIndex, match.index));
    }
    const token = match[0];
    let className = "text-[#E5E7EB]";

    if (token.startsWith("#")) {
      className = "text-[#6B7280] italic";
    } else if (
      token.startsWith('"') ||
      token.startsWith("'") ||
      token.startsWith('f"') ||
      token.startsWith("f'")
    ) {
      className = "text-[#B9F046]";
    } else if (/^\d/.test(token)) {
      className = "text-[#A7F3D0]";
    } else {
      className = "text-[#34D399] font-medium";
    }

    nodes.push(
      <span key={`${match.index}-${token.length}`} className={className}>
        {token}
      </span>,
    );
    lastIndex = PYTHON_TOKEN_REGEX.lastIndex;
  }

  if (lastIndex < code.length) {
    nodes.push(code.slice(lastIndex));
  }
  if (code.endsWith("\n")) {
    nodes.push("\n");
  }

  return nodes;
}
