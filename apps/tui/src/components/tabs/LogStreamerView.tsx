import chalk from "chalk";
import { Box, Text, useInput } from "ink";
import TextInput from "ink-text-input";
import React, { useEffect, useState } from "react";
import { useOptionalCluster } from "../../context/ClusterContext.js";
import { LogLevel, LogSource, useLogs } from "../../context/LogContext.js";

export const LogStreamerView: React.FC = () => {
  const cluster = useOptionalCluster();
  const setInputFocused = cluster?.setInputFocused;
  const {
    filteredLogs,
    filterSource,
    filterLevel,
    searchQuery,
    isPaused,
    setFilterSource,
    setSearchQuery,
    togglePause,
    cycleFilterLevel,
    clearLogs,
  } = useLogs();

  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    setInputFocused?.(isSearching);
    return () => {
      setInputFocused?.(false);
    };
  }, [isSearching, setInputFocused]);

  useInput((input, key) => {
    if (isSearching) {
      if (key.escape || key.return) {
        setIsSearching(false);
      }
      return;
    }

    if (input === "/") {
      setIsSearching(true);
      return;
    }

    if (input === " ") {
      togglePause();
    } else if (input === "a" || input === "A") {
      setFilterSource("ALL");
    } else if (input === "c" || input === "C") {
      setFilterSource("coordinator");
    } else if (input === "d" || input === "D") {
      setFilterSource("daemon");
    } else if (input === "t" || input === "T") {
      setFilterSource("task");
    } else if (input === "l" || input === "L") {
      cycleFilterLevel();
    } else if (input === "x" || input === "X") {
      clearLogs();
    }
  });

  // Display the last 16 lines for viewport
  const visibleLogs = filteredLogs.slice(-16);

  const formatSource = (src: LogSource) => {
    switch (src) {
      case "coordinator":
        return chalk.magenta("[COORD]");
      case "daemon":
        return chalk.blueBright("[DAEMON]");
      case "task":
        return chalk.greenBright("[TASK]");
      case "system":
      default:
        return chalk.gray("[SYS]");
    }
  };

  const formatLevel = (lvl: LogLevel) => {
    switch (lvl) {
      case "ERROR":
        return chalk.redBright("ERROR");
      case "WARN":
        return chalk.yellowBright("WARN ");
      case "DEBUG":
        return chalk.gray("DEBUG");
      case "INFO":
      default:
        return chalk.cyan("INFO ");
    }
  };

  return (
    <Box flexDirection="column" paddingX={1}>
      {/* 1. FILTER CONTROLS BAR */}
      <Box
        flexDirection="column"
        borderStyle="single"
        borderColor="cyan"
        paddingX={1}
        marginBottom={1}
      >
        <Box justifyContent="space-between">
          <Text bold color="cyanBright">
            MULTI-STREAM LOG STREAMER & CONSOLE
          </Text>
          <Box>
            <Text>
              {isPaused ? chalk.bgYellow.black(" [PAUSED] ") : chalk.bgGreen.black(" [STREAMING] ")}{" "}
              {chalk.dim("│")} {filteredLogs.length} lines
            </Text>
          </Box>
        </Box>

        <Box flexDirection="row" justifyContent="space-between" marginTop={1}>
          {/* Channel Filters */}
          <Box flexDirection="row">
            <Box marginRight={1}>
              <Text color="gray">Source:</Text>
            </Box>
            <Box marginRight={1}>
              <Text
                color={filterSource === "ALL" ? "black" : "white"}
                backgroundColor={filterSource === "ALL" ? "cyan" : undefined}
              >
                [A] ALL
              </Text>
            </Box>
            <Box marginRight={1}>
              <Text
                color={filterSource === "coordinator" ? "black" : "magenta"}
                backgroundColor={filterSource === "coordinator" ? "magenta" : undefined}
              >
                [C] COORD
              </Text>
            </Box>
            <Box marginRight={1}>
              <Text
                color={filterSource === "daemon" ? "black" : "blueBright"}
                backgroundColor={filterSource === "daemon" ? "blue" : undefined}
              >
                [D] DAEMON
              </Text>
            </Box>
            <Box marginRight={1}>
              <Text
                color={filterSource === "task" ? "black" : "greenBright"}
                backgroundColor={filterSource === "task" ? "green" : undefined}
              >
                [T] TASKS
              </Text>
            </Box>
          </Box>

          {/* Level Filter */}
          <Box>
            <Text color="gray">Level: </Text>
            <Text color="yellowBright">
              [L] {filterLevel}
            </Text>
          </Box>

          {/* Pause / Clear */}
          <Box>
            <Text color="gray">
              [Space] {isPaused ? "Resume" : "Pause"} {chalk.dim("│")} [X] Clear
            </Text>
          </Box>
        </Box>

        {/* Search Input */}
        <Box marginTop={1}>
          <Text color={isSearching ? "cyanBright" : "gray"}>
            [/] Filter / Regex Search:{" "}
          </Text>
          <TextInput
            value={searchQuery}
            onChange={setSearchQuery}
            focus={isSearching}
            placeholder="Type search string or press / to focus..."
          />
        </Box>
      </Box>

      {/* 2. LOG STREAM VIEWPORT */}
      <Box
        flexDirection="column"
        borderStyle="single"
        borderColor="gray"
        paddingX={1}
        minHeight={16}
      >
        {visibleLogs.length === 0 ? (
          <Box justifyContent="center" paddingY={2}>
            <Text color="gray">
              {filteredLogs.length === 0
                ? "No logs captured yet. Daemon and task outputs will stream here."
                : "No logs matching current filters."}
            </Text>
          </Box>
        ) : (
          visibleLogs.map((log) => {
            const timeStr = log.timestamp.toTimeString().split(" ")[0];
            return (
              <Box key={log.id} flexDirection="row">
                <Text color="gray">{timeStr} </Text>
                <Text>{formatSource(log.source)} </Text>
                <Text>{formatLevel(log.level)} </Text>
                <Text color="white"> {log.message}</Text>
              </Box>
            );
          })
        )}
      </Box>
    </Box>
  );
};
