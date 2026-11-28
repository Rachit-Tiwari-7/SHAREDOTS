# Host Environment Report

Recorded during workspace environment verification.

## Operating System & Hardware
- **OS**: Windows (`x86_64-pc-windows-msvc`), Git Bash available at `C:\Program Files\Git\bin\bash.exe`.
- **CPU**: Multi-core x86_64 host (14 physical cores, 20 logical processors).
- **Memory**: 16 GB physical RAM.
- **GPU**: Hardware GPU discovery (`nvidia-smi` / CUDA when `--gpu` is passed; integrated GPU hosts report `gpus: []` honestly and do not fabricate CUDA GPUs).

## Installed Toolchains
- **Node.js**: `v22.20.0` (satisfies `>= 20`)
- **pnpm**: `10.31.0`
- **Rust**: `rustc 1.94.0` / `cargo 1.94.0` (`x86_64-pc-windows-msvc`)
- **Python**: `Python 3.11+` (`%LOCALAPPDATA%\Programs\Python\Python311\python.exe`) with `numpy`.
  - *Important platform finding*: On Windows, `python3.exe` resolves to the Microsoft Store App Execution Alias stub (`0.0.0.0`), whereas `python.exe` resolves to the real Python 3.11 interpreter with NumPy installed. The worker daemon probes candidate binaries (`python3`, `python`, `py -3`), verifies `import numpy` succeeds, resolves `sys.executable`, and pins that exact interpreter path.
- **Git**: `C:\Program Files\Git\cmd\git.exe` (workspace not initially initialized as a git repo).

## OS-Specific Enforcement Notes
- **Linux**: Supports `PR_SET_PDEATHSIG`, POSIX process groups (`setpgid` + `kill(-pgid, SIGKILL)`), `RLIMIT_AS`, and cgroups v2 memory/CPU quotas (when configured).
- **macOS**: Supports POSIX process groups (`setpgid` + `kill(-pgid, SIGKILL)`) and `setrlimit` / watchdog memory sampling via `sysinfo`.
- **Windows**: POSIX `RLIMIT_AS` and Linux cgroups are not available. The Rust daemon spawns child task processes in an isolated working directory, enforces wall-clock timeouts and cancellation via process-tree termination (`taskkill /F /T /PID` fallback + Windows Job Objects / child kill), monitors child memory usage via a `sysinfo` watchdog when `--memory-limit` is configured, and always cleans up per-task temporary directories.
