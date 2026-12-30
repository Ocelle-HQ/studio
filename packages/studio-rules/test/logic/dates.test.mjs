// Dates as the person reads them, from the host's time and time zone, never from the machine's own.
import assert from 'node:assert/strict';
import test from 'node:test';
import { dateText } from '../../src/logic/dates.ts';

const BERLIN = 'Europe/Berlin';
const NEW_YORK = 'America/New_York';

for (const [what, at, now, zone, expected] of [
  ['today', '2026-12-30T08:12:00Z', '2026-12-30T08:30:00Z', BERLIN, 'Today, 09:12'],
  ['another day of this year', '2026-12-28T14:20:00Z', '2026-12-30T08:30:00Z', BERLIN, '28 December, 15:20'],
  ['yesterday has its date', '2026-12-29T08:12:00Z', '2026-12-30T08:30:00Z', BERLIN, '29 December, 09:12'],
  ['another year is named', '2025-12-28T14:20:00Z', '2026-12-30T08:30:00Z', BERLIN, '28 December 2025, 15:20'],
  ['a day and an hour with one digit', '2026-01-05T06:05:00Z', '2026-12-30T08:30:00Z', BERLIN, '5 January, 07:05'],
  ['summer time counts', '2026-07-01T07:12:00Z', '2026-07-01T12:00:00Z', BERLIN, 'Today, 09:12'],
  ['a time with an offset of its own', '2026-12-30T03:12:00-05:00', '2026-12-30T08:30:00Z', BERLIN, 'Today, 09:12'],
  ['after midnight in the zone: today', '2026-12-29T23:30:00Z', '2026-12-30T08:30:00Z', BERLIN, 'Today, 00:30'],
  ['the same moment in UTC: the day before', '2026-12-29T23:30:00Z', '2026-12-30T08:30:00Z', 'UTC', '29 December, 23:30'],
  ['the same moment west of it: the day before', '2026-12-29T23:30:00Z', '2026-12-30T08:30:00Z', NEW_YORK, '29 December, 18:30'],
  ['midnight itself is 00:00', '2026-12-29T23:00:00Z', '2026-12-30T08:30:00Z', BERLIN, 'Today, 00:00'],
  ['the new year has begun in the zone: today', '2026-12-31T23:10:00Z', '2026-12-31T23:30:00Z', BERLIN, 'Today, 00:10'],
  ['the new year has begun in the zone: the old year is named', '2026-12-31T22:30:00Z', '2026-12-31T23:30:00Z', BERLIN, '31 December 2026, 23:30'],
]) {
  test(`${what}: "${expected}"`, () => assert.equal(dateText(at, now, zone), expected));
}
