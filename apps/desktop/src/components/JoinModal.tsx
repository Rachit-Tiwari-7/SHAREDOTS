import { decodeInviteCode } from "@sharedots/protocol/invite";
import { ArrowRight, Check, Link2, Terminal, X } from "lucide-react";
import React, { useState } from "react";

interface Props {
  isRunning: boolean;
  roomId?: string;
  coordinatorUrl?: string;
  isModal?: boolean;
  onClose?: () => void;
  onJoin: (inviteCodeOrUrl: string) => Promise<void>;
}

export function JoinModal({
  isRunning,
  roomId,
  coordinatorUrl,
  isModal = false,
  onClose,
  onJoin,
}: Props) {
  const [inputVal, setInputVal] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const decoded = decodeInviteCode(inputVal);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputVal.trim()) return;
    setIsSubmitting(true);
    setError(null);
    try {
      await onJoin(inputVal.trim());
      setInputVal("");
      onClose?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const formContent = (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-200 flex items-center gap-2">
            <Link2 className="h-3.5 w-3.5 text-[#CF9FFF]" />
            {isModal ? "Switch Compute Room" : "Mesh Room Connection"}
          </h2>
          <p className="mt-0.5 text-[11px] text-zinc-500">
            Paste an <code className="text-zinc-300">sd_join_</code> invite code from your CLI/TUI or a Coordinator URL
          </p>
        </div>
        {isModal && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-500 hover:bg-white/[0.06] hover:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {!isModal && isRunning && roomId && (
        <div className="flex items-center justify-between rounded-lg border border-emerald-500/25 bg-emerald-500/[0.06] px-3.5 py-2.5 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
            <span className="truncate font-mono text-zinc-200">
              Connected to <span className="text-emerald-300">#{roomId}</span>
            </span>
          </div>
          <span className="truncate font-mono text-[10px] text-zinc-400">
            {coordinatorUrl}
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="flex gap-2">
          <input
            type="text"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            placeholder="sd_join_eyJjIjoiaHR0cDovLzEyNy4wLjAuMTo0MDAwIi..."
            className="flex-1 rounded-lg border border-white/[0.1] bg-[#09090B] px-3 py-2 font-mono text-xs text-zinc-100 placeholder-zinc-600 focus:border-[#CF9FFF]/60 focus:outline-none"
            autoFocus={isModal}
          />
          <button
            type="submit"
            disabled={isSubmitting || !inputVal.trim()}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-zinc-100 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-[#CF9FFF] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span>{isSubmitting ? "Joining..." : isRunning ? "Switch" : "Connect"}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Quick presets */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-1.5">
            <span className="text-zinc-500">Quick target:</span>
            <button
              type="button"
              onClick={() => setInputVal("http://127.0.0.1:4000")}
              className="rounded border border-white/[0.08] bg-[#09090B] px-2 py-0.5 font-mono text-[10px] text-zinc-300 hover:border-white/20 hover:text-white"
            >
              Local :4000
            </button>
            <button
              type="button"
              onClick={() => setInputVal("https://sharedots.onrender.com")}
              className="rounded border border-white/[0.08] bg-[#09090B] px-2 py-0.5 font-mono text-[10px] text-zinc-300 hover:border-white/20 hover:text-white"
            >
              Hosted Render
            </button>
          </div>
          <span className="flex items-center gap-1 font-mono text-[10px] text-zinc-500">
            <Terminal className="h-3 w-3" /> sharedots up
          </span>
        </div>

        {decoded && (
          <div className="rounded-lg border border-[#CF9FFF]/30 bg-[#CF9FFF]/[0.07] px-3 py-2 text-[11px]">
            <div className="flex items-center gap-1.5 font-medium text-[#E9D5FF]">
              <Check className="h-3.5 w-3.5" />
              Verified Invite Payload
            </div>
            <div className="mt-1 grid grid-cols-2 gap-2 font-mono text-[10px] text-zinc-300">
              <div className="truncate">
                Coord: <span className="text-white">{decoded.coordinatorUrl}</span>
              </div>
              <div className="truncate">
                Room: <span className="text-white">{decoded.roomId}</span>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {error}
          </div>
        )}
      </form>
    </div>
  );

  if (!isModal) {
    return (
      <section className="rounded-xl border border-white/[0.08] bg-[#111114] p-5">
        {formContent}
      </section>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-xl border border-white/[0.12] bg-[#111114] p-5 shadow-2xl">
        {formContent}
      </div>
    </div>
  );
}
