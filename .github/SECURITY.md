# Security policy

<a id="安全策略"></a>
<a id="支持的版本"></a>

## Supported versions

Security fixes are released only in the latest stable version. Prereleases in the beta channel receive the same fixes; older versions are not updated separately.

<a id="报告漏洞"></a>

## Reporting a vulnerability

Report security vulnerabilities privately through either channel:

- [GitHub private vulnerability reporting](https://github.com/Ray-lea/Argus/security/advisories/new)
- [security@argustask.com](mailto:security@argustask.com)

Include as much of the following information as possible:

- Affected Argus and Windows versions (the version number shown by `winver`).
- Attacker prerequisites, such as a local standard user, another Windows account, or a low-integrity process.
- Reproduction steps or proof-of-concept code.
- Potential impact.

Reports will be acknowledged and assessed as soon as possible. Keep details confidential until a fix is released. After release, the security advisory will credit the reporter if attribution is desired.

<a id="重点关注的范围"></a>

## Priority areas

The following components cross privilege boundaries, so reports concerning them receive priority:

- **Privileged service** (`crates/argus-service`): runs as LocalSystem and performs fixed administrative operations over a local named pipe for a verified Argus instance under an authorized account. Bypassing account, token, or caller verification, or using the service to execute arbitrary code or write arbitrary files, is a vulnerability.
- **Windows Task Manager replacement** (`crates/argus-service/src/taskmgr`): intercepts the `taskmgr.exe` launch entry point using the Image File Execution Options (IFEO) Debugger value and installs a launcher and recovery program in a protected directory.
- **Administrator maintenance helpers**: helpers run with administrator privileges when installing, updating, or uninstalling the privileged service and Task Manager replacement.
- **In-app updates**: installation packages must carry a signature matching the built-in public key, and the signed version number must match the update manifest. Bypassing this verification is a vulnerability.
- **Installer and uninstaller** (`packaging/windows/installer-hooks.nsh`).

<a id="不在范围内"></a>

## Out of scope

- Attacks requiring existing administrator privileges or physical access.
- An authorized account using a verified Argus instance to perform administrative operations within the intended design, such as terminating processes or controlling services. See [Privileged service](../docs-en/architecture/privileged-service.md) for authorization scope and boundaries.
- Availability or privacy issues in third-party GitHub download proxies. Proxies cannot tamper with signature-verified updates; see [Proxies and signature verification](../docs-en/guide/settings/updates.md#proxies-and-signature-verification).
