# Contract: host status stream `/__studio/status`

Host-owned, never forwarded; same Host, Origin and method rules as every path (proxy-adapter §2).

## Wire

`GET /__studio/status` → `200 text/event-stream`, `Cache-Control: no-cache`, uncompressed. One frame per message:

```text
event: status
data: {"state":"connected","cause":null,"macos":false,"generation":3}

```

The first frame is sent at open (the current status); then one frame per core status transition whose message differs
from the previous one. `: keep-alive` every 15 s while idle. Fields: `data-model.md` "StatusMessage". `state: null`
means the host is stopping; the stream then ends.

## Adapter rules

- The client opens the stream when the adapter is created and keeps one for the adapter's life.
- On end or failure after first contact it reconnects under the backoff of research D-06; while lost,
  `connection.state` is `reconnecting` unless the last status was degraded (FR-014, research D-11).
- The first message after (re)connecting replaces the adapter's view; a `connected` state sets `connected`. If
  `generation` differs from the last one seen, every open shared stream reconnects with one `resync`.
- For each message, listeners registered with `onStatus` (the web entry's copy, research D-12) run before the
  connection reducer, in the same task.
- Unknown fields are ignored; an unknown `state` or `cause` value is treated as `null` cause with the shell's default
  copy, and a frame whose `data` is not a JSON object ends the stream (reconnect).
