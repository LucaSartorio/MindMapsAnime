/**
 * The two daily Reels, in the time of Rome. The hours are the ones of today's production (docs/SOCIAL_AGENT_CONTRACT.md);
 * the image post of 14:00 has its own flow and is not here. Summer time is the business of the time zone database.
 */
export const TIME_ZONE = 'Europe/Rome';
export type SlotName = 'morning' | 'evening';
type HourMinute = `${number}:${number}`;
/** `from`: first moment to choose and start. `lastStart`: later than this a video could not be ready and checked in time. */
export const SLOTS: Record<SlotName, { from: HourMinute; lastStart: HourMinute; publish: HourMinute }> = {
  morning: { from: '05:30', lastStart: '08:30', publish: '09:00' },
  evening: { from: '16:00', lastStart: '19:30', publish: '20:00' },
};
export type Slot = { id: string; date: string; name: SlotName; from: Date; lastStart: Date; publish: Date };

/**
 * Daily batch (V3): everything of a day is made together, ahead of its hours. It opens the day before, when the receipts of
 * the day in progress arrive and free the next selections: an event, not a clock, starts it, and a whole day is left to try
 * again. The hours of the agents are here only for the documents and the warnings. When a post goes out is `SLOTS`, and
 * stays apart from all this.
 */
export const BATCH = { opens: '07:00', images: '06:45', publishing: '07:30', complete: '08:00', overdue: '08:20' } as const;
/** `from`: first day made as a batch; earlier days are made slot by slot (V2). `only`: a rehearsal, that day and no other, at once. */
export type BatchDays = { from: string | null; only?: string };
export const isDay = (text: string): boolean => /^\d{4}-\d\d-\d\d$/.test(text) && !Number.isNaN(Date.parse(text)) && new Date(text).toISOString().startsWith(text);
export const inBatch = (date: string, days: BatchDays | undefined): boolean => Boolean(days && (days.only ? date === days.only : days.from && date >= days.from));

const format = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
/** Wall clock of Rome: { date: '2026-03-29', time: '09:00' }. */
export function romeTime(at: Date): { date: string; time: string } {
  const p = Object.fromEntries(format.formatToParts(at).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}

/** The instant when the clocks of Rome show that date and time. None of our hours is skipped or doubled by the change of hour. */
export function romeInstant(date: string, time: string): Date {
  const wanted = Date.parse(`${date}T${time}:00Z`);
  let at = wanted;
  // The offset depends on the answer: twice is enough.
  for (let i = 0; i < 2; i++) {
    const seen = romeTime(new Date(at));
    at += wanted - Date.parse(`${seen.date}T${seen.time}:00Z`);
  }
  return new Date(at);
}

export function slotOf(date: string, name: SlotName): Slot {
  const { from, lastStart, publish } = SLOTS[name];
  return { id: `${date}-${name}`, date, name, from: romeInstant(date, from), lastStart: romeInstant(date, lastStart), publish: romeInstant(date, publish) };
}

export const dayBefore = (date: string, days: number): string => new Date(Date.parse(`${date}T12:00:00Z`) - days * 86_400_000).toISOString().slice(0, 10);
/** Slots a tick looks at, oldest first: the ones of the last `days` days and of today. */
export function recentSlots(now: Date, days: number): Slot[] {
  const { date } = romeTime(now);
  return Array.from({ length: days + 1 }, (_, i) => dayBefore(date, days - i)).flatMap((d) => [slotOf(d, 'morning'), slotOf(d, 'evening')]);
}

/** The same, where some days are made as a batch: their slots open together, and tomorrow is looked at as soon as it opens. */
export function slotsAt(now: Date, days: number, batch?: BatchDays): Slot[] {
  if (batch?.only) return [slotOf(batch.only, 'morning'), slotOf(batch.only, 'evening')].map((s) => ({ ...s, from: new Date(0) }));
  const tomorrow = dayBefore(romeTime(now).date, -1);
  return [...recentSlots(now, days), slotOf(tomorrow, 'morning'), slotOf(tomorrow, 'evening')].flatMap((s) => {
    const opens = inBatch(s.date, batch) ? romeInstant(dayBefore(s.date, 1), BATCH.opens) : null;
    return s.date === tomorrow && !(opens && now >= opens) ? [] : [opens ? { ...s, from: opens } : s];
  });
}
