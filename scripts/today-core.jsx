// The daily check's counts, for the server. `npm run today-core` bundles this
// into api/_today-core.js at build time, and api/today.js imports that, so
// the line of counts the cron keeps each morning is worked out by the same
// code the page at /today runs (src/engine/today.js).
import "./today-globals.js";
import { currentClasses } from "../src/config/registry.js";
import { withWorksheetSubmits } from "../src/engine/worksheetSubmits.js";
import { dayOf, owedFor, countsOf, sheetKeysOf, dayKey, DAY, REPORT_DAYS } from "../src/engine/today.js";

export { dayKey, DAY, REPORT_DAYS };

/** The running classes: id and the key of their row. */
export const classesNow = () => currentClasses().filter(c => !c.demo).map(c => ({ id: c.id, storageKey: c.storageKey }));

const configOf = (id) => currentClasses().find(c => c.id === id);

/** The worksheets whose hand-ins the count needs, for a class as stored. */
export const sheetKeysFor = (id, data) => sheetKeysOf(configOf(id), data);

/** The four counts for one class. `data` is the class row and plan row together. */
export function countFor(id, data, sheets, reports, now) {
  const config = configOf(id);
  return countsOf(owedFor(config, data, reports, now), dayOf(config, withWorksheetSubmits(data, config, sheets), now));
}
