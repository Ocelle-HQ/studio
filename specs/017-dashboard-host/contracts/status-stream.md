# Contract: host status stream `/__studio/status`

Host-owned, never forwarded; same Host, Origin, fetch metadata and method rules as every path (proxy-adapter §2).

## Wire

`GET /__studio/status` → `200 text/event-stream`, `Cache-Control: no-cache`, uncompressed. One frame per message:

```text
event: status
data: {"state":"connected","cause":null,"macos":false,"generation":3}

```

The first frame is sent at open (the current status); then one frame per core status transition whose message differs
from the previous one. `: keep-alive` every 15 s while idle, only between frames. Fields and the mapping from the
core's status: `data-model.md` "StatusMessage". `state: null` means the host is stopping and nothing else (an unknown
core status maps to a non-null state); the stream ends after it.

## Adapter rules

- The client opens the stream when the adapter is created and keeps one for the adapter's life.
- On end or failure after first contact it reconnects under the backoff of research D-06; while lost,
  `connection.state` is `reconnecting` unless the last status was degraded (FR-014, research D-11).
- The first message after (re)connecting replaces the adapter's view; a `connected` state sets `connected`.
- A message whose `generation` is greater than an open shared stream's connection generation reconnects that stream
  only (one `resync`, proxy-adapter §4); a stream already reconnecting is not reconnected again. A message also
  releases shared streams waiting on a local not-ready answer when it is `connected` with a generation at least the
  answer's.
- For each message, listeners registered with `onStatus` (the web entry's copy, research D-12) run before the
  connection reducer, in the same task.
- Unknown fields are ignored; an unknown `state` or `cause` value is treated as `null` cause with the shell's default
  copy, and a frame whose `data` is not a JSON object ends the stream (reconnect).
