# argus-app agent guide

Follow the repository-wide rules. See `docs/architecture/host.md` for module responsibilities and sampling/task mechanisms. This file lists only crate-specific constraints and troubleshooting points.

- Cross-platform gate (`pnpm check:portable`): keep command orchestration (`src/commands.rs`), host port traits (`src/ports.rs`), settings/preferences, and sampling-control types platform-independent. Guard Win32 implementations with `#[cfg(windows)]`. Do not report simulated success on non-Windows targets.
- Launch programs with standard privileges from administrator processes only through `argus_app::tasks`, which inherits the desktop shell's standard token and rebuilds the environment. A filtered `CreateRestrictedToken(LUA_TOKEN)` token still belongs to an elevated session (`QueryDosDevice` is denied and network drives differ); use it only as a fallback when no shell is available.
- Never launch as administrator, another user, `SYSTEM`, `TrustedInstaller`, or with all privileges enabled through the background `ArgusPrivileged` service. Worker threads impersonate `SYSTEM` using `ImpersonationScope`; call `revert_now` before `CreateProcessWithTokenW`. The `RUNNING` mutex serializes only elevation or multi-identity tasks; standard-privilege launches do not take it.
- Token-source diagnosis: logs containing both `standard user (elevated split token)` (or `(no split token)`) and access denied for `paths.device_mapping` indicate a filtered token. A shell-launched instance logs `standard user (limited split token)`.
- Define download proxy presets only in `PROXY_PRESETS` in `src/config.rs`. Before adding a proxy, test an actual release file and confirm its contents match a direct download byte for byte.
