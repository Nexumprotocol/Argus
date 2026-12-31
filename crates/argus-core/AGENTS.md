# argus-core agent guide

See `docs/architecture/core.md` and `docs/architecture/core/{hardware,process,history,operations}.md` for module responsibilities and mechanisms. This file lists only crate-specific boundaries, prohibitions, and version rules.

## Collection and data-model boundaries

- Use only native NT interfaces and Win32 APIs; do not introduce WMI. Standard-user operation is a prerequisite. Fall back to default/missing data for inaccessible processes or devices rather than reporting errors.
- Compile data models and collection-source traits unconditionally (the cross-platform `pnpm check:portable` gate). Guard NT/Win32 collection and control code with `#[cfg(windows)]`. Control operations, handle scanning, and service paths return structured error enums, not pretranslated `tr!` messages. Synchronize UI model adapters and tests when changing serde types.
- Add `windows` features centrally under `[workspace.dependencies]` in the root `Cargo.toml`. For coexistence of workspace 0.101 and vendored GPUI 0.62, see `docs/development/gpui/vendor.md#验证升级`: pass only raw handle values between them, not `windows` types.
- Read data requiring MSR/SMU access, such as per-core temperatures and CPU voltage, only through the privileged service's fixed PawnIO modules (support: `docs/guide/hardware-support/supported.md`). Do not introduce alternative paths.
- Never query PDH `\\Thermal Zone Information(*)`: on some laptops it triggers passive `acpi.sys` throttling that locks frequency until reboot (GitHub issue 218). Read CPU temperature only through kernel sensors.
- Preserve GPU prefetch order, process snapshot order, and original sampling timestamps in `Collector::sample_unsealed` (see `docs/architecture/core/process.md`). Reuse priority and efficiency-mode properties when the window is in the background. Measure new collection items; long-lived caches and high-water buffers must have bounded reclamation.
- Enable case-insensitive `CPU`/`CPU_*` EMI meter matching only on ARM64; do not enable `CPU_RAILS` on x64. Before mapping `GPU`/`NPU` meters, verify the chip using the `sensor sources` log line. Do not rely on undocumented `SchedulingClass` for Intel LP E cores; check cache topology for new hybrid architectures.
- Enumerate sessions on the `SessionTracker` background thread. Do not move enumeration back to synchronous sampling-thread calls or read ownership tokens per process. Do not call `sessions::sign_out` or run `ExitWindowsEx`/`WTSLogoffSession` tests on the development machine; test only `sessions_to_end`.
- Allow disk-temperature and NVMe protocol queries by controller-driver allowlist (`stornvme`/`storahci`/`atapi`, etc.; see `docs/architecture/core/hardware.md`), not bus type. Do not add third-party drivers such as Intel RST/VMD. Before adding storage- or GPU-driver queries, confirm mainstream tools routinely use them; otherwise restrict by driver. Keep physical-disk opening, geometry, and volume queries isolated on background threads. Never restore synchronous sampling-thread calls or periodically reopen handles for healthy disks.
- Periodic sampling must not wake powered-down GPUs or prevent HDD spindown. Put new GPU-driver queries in the `Access::Read` branch of `GpuTracker::sample`, and restrict vendor-library calls through the `VendorGpu::sample` allowlist. Do not infer display output from `HybridDiscrete`/`RuntimePowerManagement` flags. New periodic disk requests must reuse power-state and HDD I/O-counter checks; do not call `GetDevicePowerState` on every unfiltered disk each time.
- Confirm no callbacks remain before unloading third-party SDK DLLs (IGCL/ADL/NVML). Keep `ControlLib.dll` pinned with `Library::pin`. Investigate crashes through Application Error 1000 events and `%LOCALAPPDATA%\CrashDumps`. CrashRpt dialogs injected by input methods are not Argus itself.
- Before starting per-process network ETW sessions, clean up same-name leftovers. GUI and service sessions are independent and must not stop each other. Stop sessions through `stop_network_session` on exit or before installing updates.
- Verify PID and start time through `actions::open_with_policy` / `open_verified` before changing process state. Do not offer or execute `NtResumeProcess` for Windows-frozen app packages (`process::frozen`; see `docs/architecture/core/operations.md`).
- Run `handles::scan` only in a terminable helper process, never on UI, sampling, or service threads. Do not close handles in source processes. Preserve PID + start time when merging results or terminating processes.
- Close cached process handles when snapshot thread counts reach zero or the process disappears; do not cache handles for zero-thread records. Resolve image paths by PID through a verified handle or ownership confirmed by snapshots bracketing the read; never read the path first and verify afterward. Drive the rules engine from a separate host thread without blocking sampling.
- History day-file and watch-file format boundaries are documented in `docs/architecture/core/history.md`. Preserve in-place compatibility with 0.8.0 v3/v4 and `ARGWCH01`. Compare against `VERSION`/`V3_VERSION`/`MINUTE_VERSION`/`V4_VERSION`, not numeric literals. Synchronize index scans, incremental checkpoints, and truncated-tail recovery when changing v5 packet types; preserve v3's fixed-stride contract. Verify collection/history changes with the corresponding examples (commands: `docs/development/README.md#验证采集数据`). For history changes, alternate comparisons for at least three rounds using `--trace`.
- Hardware coverage: the development machine (x64, i5-13500HX, RTX 4060 with direct discrete-GPU output, NVMe SSDs only) does not cover ARM64 EMI, LP E cores, hybrid-GPU D3 power-off, or HDD spindown. Mention the corresponding real-hardware verification needs in the response after changing those paths.

## Diagnostic logs

All crates log through `argus_core::diagnostics`. See root `AGENTS.md` for privacy boundaries and `docs/architecture/core.md` for the mechanism.

- Include only paths for files, directories, or registry keys directly involved in a failure. Limit and escape them using `diagnostics::path`. Do not extract paths from arbitrary error text.
- Rate-limit repeated failures with `diagnostics::warn`; do not use an exhaustible global occurrence cap.

## Format and protocol versions

These rules apply to history files, watch files, and the privileged-service IPC protocol. See `docs/development/README.md#开发数据的清除` for cleanup.

- Change a version at most once since the previous release tag. Formats or protocols introduced in the current cycle start at v1 and remain there until release.
- Before changing a version, inspect the released value with `git show <previous-tag>:<file>`. If the current version is already higher, reuse it for subsequent incompatible changes, without intermediate-version compatibility or another `!` marker.
- Only development scripts clear old development layouts. In the same commit, increment the corresponding category revision in `scripts/dev-data.json`; register new categories in `KINDS` in `scripts/dev-data.mjs`. Running development scripts do not reload themselves, so remind the user to restart `start.bat`.
- If an IPC protocol changes again while reusing its version, the old-layout privileged service installed on the development machine cannot be detected by version. Remind the user to reinstall the service as administrator.
