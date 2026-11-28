"use client";

import React from "react";

const CONTROL_KEYWORDS = new Set([
  "import",
  "from",
  "as",
  "if",
  "elif",
  "else",
  "for",
  "in",
  "while",
  "with",
  "try",
  "except",
  "finally",
  "raise",
  "return",
  "yield",
  "break",
  "continue",
  "pass",
  "async",
  "await",
  "del",
  "assert",
]);

const DECL_KEYWORDS = new Set([
  "def",
  "class",
  "lambda",
  "None",
  "True",
  "False",
  "and",
  "or",
  "not",
  "is",
  "global",
  "nonlocal",
  "self",
  "cls",
]);

const BUILTINS = new Set([
  "print",
  "len",
  "range",
  "enumerate",
  "open",
  "zip",
  "sorted",
  "min",
  "max",
  "sum",
  "abs",
  "round",
  "float",
  "int",
  "str",
  "bool",
  "list",
  "dict",
  "set",
  "tuple",
  "next",
  "isinstance",
  "hasattr",
  "getattr",
  "map",
  "filter",
  "Exception",
  "RuntimeError",
  "ValueError",
  "sd_detect_device",
  "sd_log_metric",
  "sd_export_model",
]);

const PY_TOKEN_RE =
  /(#.*$|[fFrRbBuU]{0,2}(?:"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|@[A-Za-z_][A-Za-z0-9_.]*|\b\d+(?:_\d+)*(?:\.\d+(?:[eE][+-]?\d+)?)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/gm;

function renderMagicLine(line: string): React.ReactNode {
  const indentLen = line.length - line.trimStart().length;
  const indent = line.slice(0, indentLen);
  const trimmed = line.slice(indentLen);
  const parts = trimmed.split(/(\s+)/);
  let seenCmd = false;

  return (
    <>
      {indent}
      {parts.map((part, idx) => {
        if (!part || /^\s+$/.test(part)) {
          return <React.Fragment key={idx}>{part}</React.Fragment>;
        }
        if (!seenCmd) {
          seenCmd = true;
          return (
            <span key={idx}>
              <span className="text-[#DCDCAA] font-semibold">{part[0]}</span>
              <span className="text-[#4EC9B0] font-semibold">{part.slice(1)}</span>
            </span>
          );
        }
        if (part.startsWith("-")) {
          return (
            <span key={idx} className="text-[#9CDCFE]">
              {part}
            </span>
          );
        }
        if (part.startsWith('"') || part.startsWith("'") || part.includes("/")) {
          return (
            <span key={idx} className="text-[#CE9178]">
              {part}
            </span>
          );
        }
        return (
          <span key={idx} className="text-[#D4D4D4]">
            {part}
          </span>
        );
      })}
    </>
  );
}

/**
 * VS Code Dark+ syntax highlighter for single lines of Python & Colab magic (`!pip`, `!kaggle`).
 */
export function highlightPythonLine(line: string): React.ReactNode {
  const trimmed = line.trimStart();
  if (trimmed.startsWith("!")) {
    return renderMagicLine(line);
  }
  if (trimmed.startsWith("#")) {
    return <span className="italic text-[#6A9955]">{line}</span>;
  }

  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let prevKeyword = "";
  let match: RegExpExecArray | null;
  PY_TOKEN_RE.lastIndex = 0;

  while ((match = PY_TOKEN_RE.exec(line)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(
        <span key={`p-${lastIndex}`} className="text-[#D4D4D4]">
          {line.slice(lastIndex, match.index)}
        </span>,
      );
    }

    const token = match[0];
    const nextChar = line[PY_TOKEN_RE.lastIndex] ?? "";
    let cls = "text-[#9CDCFE]";

    if (token.startsWith("#")) {
      cls = "italic text-[#6A9955]";
      prevKeyword = "";
    } else if (
      token.startsWith('"') ||
      token.startsWith("'") ||
      /^[fFrRbBuU]{1,2}["']/.test(token)
    ) {
      cls = "text-[#CE9178]";
      prevKeyword = "";
    } else if (token.startsWith("@")) {
      cls = "text-[#DCDCAA]";
      prevKeyword = "";
    } else if (/^\d/.test(token)) {
      cls = "text-[#B5CEA8]";
      prevKeyword = "";
    } else if (CONTROL_KEYWORDS.has(token)) {
      cls = "text-[#C586C0]";
      prevKeyword = token;
    } else if (DECL_KEYWORDS.has(token)) {
      cls = "text-[#569CD6]";
      prevKeyword = token;
    } else if (prevKeyword === "def" || prevKeyword === "class") {
      cls = prevKeyword === "class" ? "text-[#4EC9B0]" : "text-[#DCDCAA]";
      prevKeyword = "";
    } else if (BUILTINS.has(token)) {
      cls = "text-[#4EC9B0]";
      prevKeyword = "";
    } else if (nextChar === "(") {
      cls = "text-[#DCDCAA]";
      prevKeyword = "";
    } else if (/^[A-Z][A-Z0-9_]{1,}$/.test(token)) {
      cls = "text-[#4FC1FF]";
      prevKeyword = "";
    } else {
      prevKeyword = "";
    }

    nodes.push(
      <span key={`t-${match.index}`} className={cls}>
        {token}
      </span>,
    );
    lastIndex = PY_TOKEN_RE.lastIndex;
  }

  if (lastIndex < line.length) {
    nodes.push(
      <span key={`e-${lastIndex}`} className="text-[#D4D4D4]">
        {line.slice(lastIndex)}
      </span>,
    );
  }

  return nodes.length > 0 ? nodes : line;
}
