# Contract: degraded banner copy (FR-009, FR-015)

Passed with `setCopy` as `ShellCopyOverrides` (`{ serviceMissing?: BannerText; contractMismatch?: BannerText }`,
`BannerText = { title, body }`). An override replaces both the with-data and the without-data variants, so each body
reads correctly whether or not data is shown. Words are fixed here; tests compare them exactly.

| Cause (`macos`) | Slot | Title | Body |
|---|---|---|---|
| `not-found` (false) | `serviceMissing` | Service not found | No runnable Mission Status service binary was found. Put mission-status-api on your PATH, or start the dashboard with STUDIO_MISSION_STATUS_SERVICE set to the binary's absolute path; on Linux and macOS the file needs its execute permission. Then restart the dashboard. |
| `not-found` (true) | `serviceMissing` | Service not found | No runnable Mission Status service binary was found. The service may publish no native binary for this Mac; see the README's platform limits, then restart the dashboard. |
| `cannot-execute` | `serviceMissing` | Service cannot run | The Mission Status service binary was found but could not be started. Unsigned downloads may be blocked by the operating system (Gatekeeper on macOS, SmartScreen on Windows), or the file may not be a program for this system; allow or replace the binary, then restart the dashboard. |
| `crashing` | `serviceMissing` | Service keeps stopping | The Mission Status service stopped repeatedly and the dashboard has stopped restarting it. Restart the dashboard to try again. |
| `supervisor-panicked` | `serviceMissing` | Dashboard fault | The dashboard hit an internal fault and cannot recover. Restart the dashboard. |
| `contract-mismatch` | `contractMismatch` | Incompatible service | The Mission Status service speaks a different contract version than this dashboard. Install the service version the README names, then restart the dashboard. |
| `pin-unreadable` | `contractMismatch` | Dashboard installation damaged | This dashboard could not read its own record of the service contract version, so its installation is damaged. Reinstall or rebuild the dashboard, then start it again. |
| `null` | none | (the shell's default copy) | (the shell's default copy) |

A discovered file without the execute permission is reported by the core as not found on Unix, so the not-found body
names that case; the cannot-execute body covers a file that is found and executable but fails to start. No body echoes
a path or an environment value. "Restart the dashboard" is the recovery until #102 adds a retry control.
