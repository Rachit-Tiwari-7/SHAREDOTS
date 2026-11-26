import { appendFileSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";

export type LogSource = "coordinator" | "daemon" | "task" | "system";
export type LogLevel = "DEBUG" | "INFO" | "WARN" | "ERROR";

const TUI_LOG_PATH = path.join(
  process.env.SHAREDOTS_HOME
    ? path.resolve(process.env.SHAREDOTS_HOME)
    : path.join(os.homedir(), ".sharedots"),
  "tui-stream.jsonl",
);

function persistTuiLogLine(record: {
  ts: number;
  source: LogSource;
  level: LogLevel;
  message: string;
  workerId?: string;
}): void {
  if ((process.env.VITEST || process.env.NODE_ENV === "test") && !process.env.SHAREDOTS_HOME) {
    return;
  }
  try {
    mkdirSync(path.dirname(TUI_LOG_PATH), { recursive: true });
    try {
      const st = statSync(TUI_LOG_PATH);
      if (st.size > 256 * 1024) {
        writeFileSync(TUI_LOG_PATH, "", "utf8");
      }
    } catch {
      // file does not exist yet
    }
    appendFileSync(TUI_LOG_PATH, `${JSON.stringify(record)}\n`, "utf8");
  } catch {
    // non-fatal if log file cannot be written
  }
}

export interface LogEntry {
  id: string;
  timestamp: Date;
  source: LogSource;
  level: LogLevel;
  message: string;
  workerId?: string;
}

export interface LogContextType {
  logs: LogEntry[];
  filteredLogs: LogEntry[];
  filterSource: "ALL" | LogSource;
  filterLevel: "ALL" | LogLevel;
  searchQuery: string;
  isPaused: boolean;
  addLog: (entry: { source: LogSource; level?: LogLevel; message: string; workerId?: string }) => void;
  clearLogs: () => void;
  setFilterSource: (source: "ALL" | LogSource) => void;
  setFilterLevel: (level: "ALL" | LogLevel) => void;
  setSearchQuery: (query: string) => void;
  togglePause: () => void;
  cycleFilterLevel: () => void;
}

const MAX_LOG_LINES = 1000;

const LogContext = createContext<LogContextType | null>(null);

export const LogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [filterSource, setFilterSource] = useState<"ALL" | LogSource>("ALL");
  const [filterLevel, setFilterLevel] = useState<"ALL" | LogLevel>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [isPaused, setIsPaused] = useState(false);
  const logCounterRef = useRef(0);

  const addLog = useCallback(
    (item: { source: LogSource; level?: LogLevel; message: string; workerId?: string }) => {
      logCounterRef.current += 1;
      const entry: LogEntry = {
        id: `log-${logCounterRef.current}`,
        timestamp: new Date(),
        source: item.source,
        level: item.level || "INFO",
        message: item.message,
        workerId: item.workerId,
      };

      persistTuiLogLine({
        ts: entry.timestamp.getTime(),
        source: entry.source,
        level: entry.level,
        message: entry.message,
        workerId: entry.workerId,
      });

      setLogs((prev) => {
        const next = [...prev, entry];
        if (next.length > MAX_LOG_LINES) {
          return next.slice(next.length - MAX_LOG_LINES);
        }
        return next;
      });
    },
    [],
  );

  const clearLogs = useCallback(() => {
    setLogs([]);
  }, []);

  const togglePause = useCallback(() => {
    setIsPaused((p) => !p);
  }, []);

  const cycleFilterLevel = useCallback(() => {
    setFilterLevel((curr) => {
      switch (curr) {
        case "ALL":
          return "INFO";
        case "INFO":
          return "WARN";
        case "WARN":
          return "ERROR";
        case "ERROR":
          return "ALL";
        default:
          return "ALL";
      }
    });
  }, []);

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      if (filterSource !== "ALL" && log.source !== filterSource) {
        return false;
      }
      if (filterLevel !== "ALL") {
        const levels: LogLevel[] = ["DEBUG", "INFO", "WARN", "ERROR"];
        const filterIdx = levels.indexOf(filterLevel);
        const logIdx = levels.indexOf(log.level);
        if (logIdx < filterIdx) return false;
      }
      if (searchQuery.trim()) {
        try {
          const re = new RegExp(searchQuery, "i");
          if (!re.test(log.message) && !re.test(log.source) && (!log.workerId || !re.test(log.workerId))) {
            return false;
          }
        } catch {
          if (
            !log.message.toLowerCase().includes(searchQuery.toLowerCase()) &&
            (!log.workerId || !log.workerId.toLowerCase().includes(searchQuery.toLowerCase()))
          ) {
            return false;
          }
        }
      }
      return true;
    });
  }, [logs, filterSource, filterLevel, searchQuery]);

  return (
    <LogContext.Provider
      value={{
        logs,
        filteredLogs,
        filterSource,
        filterLevel,
        searchQuery,
        isPaused,
        addLog,
        clearLogs,
        setFilterSource,
        setFilterLevel,
        setSearchQuery,
        togglePause,
        cycleFilterLevel,
      }}
    >
      {children}
    </LogContext.Provider>
  );
};

export function useLogs(): LogContextType {
  const ctx = useContext(LogContext);
  if (!ctx) {
    throw new Error("useLogs must be used within a LogProvider");
  }
  return ctx;
}
