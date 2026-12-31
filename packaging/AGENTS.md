# Installer agent guide

Follow the repository-wide rules, including the prohibition on running packaged installers on the development machine and the guidance on Git Bash argument rewriting.

- Verify installation and uninstallation through the silent tests in `release.yml` and real VM tests. To verify uninstall-hook branches, use NSIS `makensis` to compile a test package with substituted service registry keys and Program Files paths. Write artifacts only to temporary directories.
- Installer hooks (`windows/installer-hooks.nsh`) cannot read the JSON catalogs. Maintain messages in each language's `locales/<language-tag>/installer.json`. Packaging generates NSIS `LangString` entries, and hooks reference text keys through the `ARGUS_TEXT` macro.
