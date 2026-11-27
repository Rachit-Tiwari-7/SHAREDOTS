"use client";

import { Check, Copy } from "lucide-react";
import React, { useState } from "react";

const CLI_WORDS = new Set([
  "sharedots",
  "pnpm",
  "npx",
  "yarn",
  "bun",
  "bunx",
  "pip",
  "irm",
  "iex",
  "curl",
  "sh",
  "dlx",
  "add",
  "install",
  "global",
]);

const CODE_KEYWORDS = new Set([
  "import",
  "from",
  "as",
  "def",
  "return",
  "const",
  "let",
  "await",
  "async",
  "print",
  "new",
]);

const TOKEN_RE =
  /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|https?:\/\/[^\s"'`]+|--?[a-zA-Z0-9-]+|@[a-zA-Z0-9_./-]+|\$[A-Za-z0-9_:]+|\b[A-Za-z_][A-Za-z0-9_]*\b|\b\d+(?:\.\d+)?\b|[|\\`])/g;

/** Lightweight syntax highlighter for CLI and SDK snippets inside HelpPanel. */
export function highlightLine(line: string): React.ReactNode {
  if (line.trim().startsWith("#")) {
    return <span className="italic text-[#64748B]">{line}</span>;
  }

  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  TOKEN_RE.lastIndex = 0;

  while ((match = TOKEN_RE.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(line.slice(lastIndex, match.index));
    }

    const token = match[0];
    let cls = "text-[#1E293B]";

    if (token.startsWith('"') || token.startsWith("'")) {
      cls = "text-[#0284C7]";
    } else if (token.startsWith("http://") || token.startsWith("https://")) {
      cls = "text-[#0369A1] underline decoration-[#0369A1]/30";
    } else if (token.startsWith("-")) {
      cls = "font-medium text-[#C2410C]";
    } else if (token.startsWith("@")) {
      cls = "font-semibold text-[#BE185D]";
    } else if (token.startsWith("$")) {
      cls = "font-medium text-[#4338CA]";
    } else if (CLI_WORDS.has(token)) {
      cls = "font-bold text-[#047857]";
    } else if (CODE_KEYWORDS.has(token)) {
      cls = "font-semibold text-[#7C3AED]";
    } else if (/^\d+(?:\.\d+)?$/.test(token)) {
      cls = "font-medium text-[#9333EA]";
    } else if (token === "|" || token === "\\" || token === "`") {
      cls = "font-bold text-[#94A3B8]";
    }

    parts.push(
      <span key={`${match.index}-${token}`} className={cls}>
        {token}
      </span>,
    );
    lastIndex = TOKEN_RE.lastIndex;
  }

  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }

  return parts.length > 0 ? parts : line;
}

export function CopyIconButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  const onCopy = () => {
    void navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <button
      type="button"
      onClick={onCopy}
      aria-label={label}
      title={copied ? "Copied" : label}
      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#E2E8F0] bg-white text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#101828] transition-colors cursor-pointer"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  );
}

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  const onCopy = () => {
    void navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <button
      type="button"
      onClick={onCopy}
      aria-label={label}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-2.5 py-1 font-mono text-[11px] font-bold text-[#344054] shadow-2xs hover:bg-[#F8FAFC] hover:text-[#101828] transition-colors cursor-pointer"
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-600" />
          <span className="text-emerald-700">Copied</span>
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5 text-[#64748B]" />
          <span>Copy</span>
        </>
      )}
    </button>
  );
}

function MacTrafficLights() {
  return (
    <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
      <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F56] ring-1 ring-[#E0443E]/40" />
      <span className="h-2.5 w-2.5 rounded-full bg-[#FFBD2E] ring-1 ring-[#DEA123]/40" />
      <span className="h-2.5 w-2.5 rounded-full bg-[#27C93F] ring-1 ring-[#1AAB29]/40" />
    </div>
  );
}

export function MacTerminalBlock({
  title = "zsh — sharedots",
  code,
  promptPrefix = "$",
  headerLeft,
}: {
  title?: string;
  code: string;
  promptPrefix?: string;
  headerLeft?: React.ReactNode;
}) {
  return (
    <div className="min-w-0 max-w-full overflow-hidden rounded-2xl border border-[#E2E8F0] bg-[#FAFAFC] shadow-[0_6px_24px_-8px_rgba(16,24,40,0.08)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] bg-[#F1F5F9]/85 px-4 py-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <MacTrafficLights />
          {headerLeft ? (
            headerLeft
          ) : (
            <span className="truncate font-mono text-[11px] font-semibold text-[#64748B]">
              {title}
            </span>
          )}
        </div>
        <CopyButton text={code} />
      </div>

      <div className="px-4 py-3.5 bg-white/90">
        <pre className="whitespace-pre-wrap [overflow-wrap:anywhere] font-mono text-[12.5px] leading-relaxed text-[#1E293B]">
          <code>
            {code.split("\n").map((line, i) => {
              const isComment = line.trim().startsWith("#");
              return (
                <div key={i} className="whitespace-pre-wrap [overflow-wrap:anywhere]">
                  {!isComment && promptPrefix && (
                    <span className="mr-2 select-none font-bold text-[#10B981]">
                      {promptPrefix}
                    </span>
                  )}
                  {highlightLine(line)}
                </div>
              );
            })}
          </code>
        </pre>
      </div>
    </div>
  );
}
