# T059 — README stub commands (SC-005, US4-1, quickstart §7)

Commit: c5b38b31, in a fresh clean detached worktree (git status empty) with its own target/ (CARGO_TARGET_DIR unset,
so target/debug/studio-stub is the path the README names). <port> is taken from the stub's first stdout line;
<name> = all-null (a vendored Project example other than the route default Project.example); <project-dir> = a
fresh empty directory; no <repo> placeholder occurs in these lines. Every curl carries --max-time. cargo run
execs the stub on Unix, so the SIGTERM exit below is cargo run's exit. The script pre-built the package
quietly before the first cargo run so the port wait did not include compile time.

== Run the stub (README "Run the stub"), in a clean checkout of HEAD
$ cargo run -p studio-stub -- --fixtures contracts/fixtures --port 0
(pre-build for the run below: exit 0)
first stdout line: listening 127.0.0.1:<port>  (<port> = the port it printed)
$ curl -s --max-time 10 http://127.0.0.1:<port>/api/v1/project
exit 0; body: {"name":"example-project","missionCount":3,"specKittyVersion":"4.0.0","schemaVersion":3,"health":"healthy","currentBranch":"main","lastActivityAt":"2026-10-01T09:30:00Z"}
$ curl -s --max-time 10 -H 'X-Studio-Stub-Example: Project.all-null' http://127.0.0.1:<port>/api/v1/project
exit 0; body: {"name":"example-project","missionCount":0,"specKittyVersion":null,"schemaVersion":null,"health":"schema_drift","currentBranch":null,"lastActivityAt":null}
the selected example differs from the default body
$ curl -sN --max-time 3 http://127.0.0.1:<port>/api/v1/events
exit 28 (28 = stopped by its --max-time, expected for a stream); bytes received: 1739
first frame:
event: mission-lifecycle
data: {"missionId":"01JZAB3C4D5E6F7G8H9JKMNPQR","eventId":"01JZAB3C4D5E6F7G8H9JKMNQ41","eventType":"MissionCreated","at":"2026-09-26T07:00:00Z","streamCursor":{"offset":312,"invariant":"7f973fc1001de2b75b3814ce113dbd03b7ce4147c202d950a54372b55fc0f0c5"}}

$ curl -s --max-time 10 http://127.0.0.1:<port>/__stub/last-request
exit 0; body: {"method":"GET","path":"/api/v1/events","headers":{"host":"127.0.0.1:<port>","user-agent":"curl/8.5.0","accept":"*/*"}}
stub stopped with SIGTERM: exit 0

== Run the stub as the service (README "Run the stub as the service"), stub lines
$ cargo build -p studio-stub
exit 0
<project-dir> = a fresh empty directory (0 entries)
$ target/debug/studio-stub --mission-status.project-root=<project-dir> --mission-status.port=0
first stdout line: listening 127.0.0.1:<port>
$ curl -s --max-time 10 -o /dev/null -w '%{http_code}' http://127.0.0.1:<port>/api/v1/project
exit 0; status 200
stub stopped with SIGTERM: exit 0

== README host line
not run until #20: no host reads `STUDIO_MISSION_STATUS_SERVICE` yet; the variable is proved by the US2-4 test in
`crates/studio-core/tests/discovery.rs`.
