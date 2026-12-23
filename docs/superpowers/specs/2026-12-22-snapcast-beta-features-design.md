# Optional Snapcast beta features

Status: approved 2026-12-22.

## Goal

Use two additions from Snapcast `v0.35.0-naturaldevcr.beta.7` when the server
offers them, let each browser turn them off, and leave other servers unaffected:

- [snapcast#1579](https://github.com/snapcast/snapcast/pull/1579): an explicit
  `--hostID` is the default display name.
- [snapcast#1580](https://github.com/snapcast/snapcast/pull/1580):
  `Server.GetActivityLog` and `params.controller_name`.

HTTPS/WSS authorization is out of scope.

## Settings (per browser)

| Setting | Default | Behavior |
| --- | --- | --- |
| Use speaker ID as name | On | Without a saved name, show the configured ID. Older servers do not report that an ID is explicit, so MAC, UUID, hexadecimal and Android IDs are ignored. Off shows the hostname. |
| Activity log | On | Server Information offers Activity when the server supports it. |
| Identify this device | Off | Sends the entered name with each change. |

## Non-blocking rules

- After the initial status arrives, one background request detects support. Any
  failure means unsupported, without an error message. Reconnecting repeats it.
- `controller_name` is sent only after support is confirmed and only with the
  methods that record it. The beta rejects a change that has an invalid name, so
  the name is cleaned and limited to 128 UTF-8 bytes first.
- The server sends no activity notifications. The log polls only while open.
- Speaker settings send `Client.SetName` only when the name was edited. This
  avoids saving the default ID as a custom name.

## Permissions

With a passcode, the log needs the new "Allow the activity log" permission,
which is off by default. Entries follow the zone and speaker restrictions, and
restricted speakers are omitted from membership lists. These are SnapCtrl
interface permissions; the server API stays readable to its clients.

## Limitation

With "Use speaker ID as name" off, a saved name identical to the ID cannot be
distinguished from the default, so the hostname is shown.
