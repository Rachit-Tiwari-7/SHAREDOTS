import { decodeInviteCode } from "@sharedots/protocol/invite";
import { Check, Link2, X } from "lucide-react";
import React, { useState } from "react";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onJoin: (inviteCodeOrUrl: string) => Promise<void>;
}

export function JoinModal({ isOpen, onClose, onJoin }: Props) {
  const [inputVal, setInputVal] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const decoded = decodeInviteCode(inputVal);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputVal.trim()) return;

    setIsSubmitting(true);
    setError(null);
    try {
      await onJoin(inputVal.trim());
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-xl border border-slate-800 bg-navy-900 p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Link2 className="h-4 w-4 text-blue-400" />
            <h3 className="text-sm font-semibold text-white">Join Compute Mesh</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Unified Invite Code or Coordinator URL:
            </label>
            <input
              type="text"
              placeholder="Paste sd_join_... or coordinator address"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              className="w-full rounded border border-slate-700 bg-navy-950 px-3 py-2 font-mono text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
              autoFocus
            />
          </div>

          {decoded && (
            <div className="rounded border border-emerald-500/40 bg-emerald-950/20 p-2.5 text-[11px] text-emerald-300">
              <div className="flex items-center gap-1 font-semibold mb-1">
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Valid Invite Code Decoded
              </div>
              <div className="font-mono text-[10px] text-slate-300">
                Room: <span className="text-white">{decoded.roomId}</span>
              </div>
              <div className="font-mono text-[10px] text-slate-300">
                Host: <span className="text-white">{decoded.coordinatorUrl}</span>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded border border-rose-500/40 bg-rose-950/30 p-2.5 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded px-3 py-1.5 text-xs font-medium text-slate-400 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !inputVal.trim()}
              className="rounded bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-500 disabled:opacity-50"
            >
              {isSubmitting ? "Connecting..." : "Connect"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
