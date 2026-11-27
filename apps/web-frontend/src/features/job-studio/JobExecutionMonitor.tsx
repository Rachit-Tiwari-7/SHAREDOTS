"use client";

import React from "react";
import type { LiveJob, LiveJobLog } from "@/lib/types";
import { JobLogsViewer } from "@/features/processes";

interface Props {
  activeJobId: string;
  jobDetail: LiveJob | null;
  jobLogs: LiveJobLog[];
  partitions: number;
}

/** Live execution progress header and embedded task log viewer for Job Studio. */
export function JobExecutionMonitor({ activeJobId, jobDetail, jobLogs, partitions }: Props) {
  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F1F5F9] pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="font-extrabold text-sm text-[#101828] tracking-tight">
              {jobDetail?.name || "Active Job"}
            </span>
            <span
              className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold ${
                jobDetail?.status === "completed"
                  ? "bg-[#153026] text-[#B9F046]"
                  : jobDetail?.status === "failed"
                    ? "bg-rose-50 text-rose-700 border border-rose-200"
                    : "bg-[#111315] text-[#B9F046]"
              }`}
            >
              {jobDetail?.status?.toUpperCase() || "RUNNING"}
            </span>
          </div>
          <div className="font-mono text-[11px] text-[#64748B] mt-0.5">
            Job ID: {activeJobId}
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono">
          <span className="text-[#64748B]">
            Tasks:{" "}
            <strong className="text-[#101828] font-bold">
              {jobDetail?.progress?.completedTasks ?? 0} / {jobDetail?.progress?.totalTasks ?? partitions}
            </strong>
          </span>
          <span className="text-[#64748B]">
            Progress:{" "}
            <strong className="text-[#101828] font-bold">{jobDetail?.progress?.percent ?? 0}%</strong>
          </span>
        </div>
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
        <div
          className="h-full bg-[#153026] transition-all duration-500 rounded-full"
          style={{ width: `${jobDetail?.progress?.percent ?? 10}%` }}
        />
      </div>

      <JobLogsViewer logs={jobLogs} jobId={activeJobId} />
    </div>
  );
}
