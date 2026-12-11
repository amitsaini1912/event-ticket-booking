/**
 * Pure business rules shared by services and mirrored in the UI.
 * Kept free of I/O so they are trivial to unit test.
 */

/** An event counts as started from its exact start time onwards. */
export const hasStarted = (event: { dateTime: string }, now: Date): boolean =>
  new Date(event.dateTime).getTime() <= now.getTime();

/** Rounds to 2 decimals, avoiding artefacts such as 0.1 * 3 = 0.30000000000000004. */
export const roundMoney = (amount: number): number => Math.round((amount + Number.EPSILON) * 100) / 100;
