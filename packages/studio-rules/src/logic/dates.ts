// Dates as the person reads them, from the host's time and time zone.
import { TODAY } from '../defaults/words.ts';

/** "Today, 09:12", "28 December, 15:20", and with the year if it is another one than now. */
export function dateText(at: string, now: string, timeZone: string): string {
  const format = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const read = (iso: string) => {
    const parts = format.formatToParts(new Date(iso));
    const part = (type: Intl.DateTimeFormatPartTypes): string => parts.find((each) => each.type === type)?.value ?? '';
    return { day: `${part('day')} ${part('month')}`, year: part('year'), time: `${part('hour')}:${part('minute')}` };
  };
  const then = read(at);
  const today = read(now);
  const thisYear = then.year === today.year;
  const day = thisYear && then.day === today.day ? TODAY : thisYear ? then.day : `${then.day} ${then.year}`;
  return `${day}, ${then.time}`;
}
