# Contract: degraded banner copy (FR-009, FR-015)

Passed with `setCopy` as `ShellCopyOverrides` (`{ serviceMissing?: BannerText; contractMismatch?: BannerText }`,
`BannerText = { title, body }`). An override replaces both the with-data and the without-data variants, so each body
reads correctly whether or not data is shown. Words are fixed here; tests compare them exactly.

| Cause (`macos`) | Slot | Title | Body |
|---|---|---|---|
| `not-found` (false) | `serviceMissing` | Service not found | No Mission Status service binary was found. Install it on your PATH, or start the dashboard with STUDIO_MISSION_STATUS_SERVICE set to its location, then restart the dashboard. |
| `not-found` (true) | `serviceMissing` | Service not found | No Mission Status service binary was found. The service may publish no native binary for this Mac; see the README's platform limits, then restart the dashboard. |
| `cannot-execute` | `serviceMissing` | Service cannot run | The Mission Status service was found but could not be started. Unsigned downloads may be blocked by the operating system (Gatekeeper on macOS, SmartScreen on Windows, a missing execute permission on Linux); allow the binary, then restart the dashboard. |
| `crashing` | `serviceMissing` | Service keeps stopping | The Mission Status service stopped repeatedly and the dashboard has stopped restarting it. Restart the dashboard to try again. |
| `supervisor-panicked` | `serviceMissing` | Dashboard fault | The dashboard hit an internal fault and cannot recover. Restart the dashboard. |
| `contract-mismatch` | `contractMismatch` | Incompatible service | The Mission Status service speaks a different contract version than this dashboard. Install the service version the README names, then restart the dashboard. |

No body echoes a path or an environment value. "Restart the dashboard" is the recovery until #102 adds a retry
control.
