// District-wise Session Report — reproduces every data table in
// "Report Sep-Nov Mr. Mukhtyar.docx" for any date range.
//
// Run (read-only, nothing is written to the database):
//   mongosh "<your MONGO_URI>" --quiet --file backend/scripts/district-session-report.mongosh.js
//
// Notes
// - Dates use each record's scheduled activity date (`dateTime`), grouped by
//   Pakistan time. Both FROM and TO are inclusive.
// - The Sep–Nov report titled "7 Sep – 23 Nov" actually contains data up to
//   22 Nov (23 Nov records are not in it); September and October match exactly.
// - The report's GRM table (134 sessions) was not produced from the MIS — the
//   database only holds the few GRM records submitted through the app, so the
//   GRM table below will show far lower numbers.

// ─── SETTINGS ─────────────────────────────────────────────────────────────
const FROM = "2026-09-07"; // first day included
const TO = "2026-12-15"; // last day included
// Record statuses to count. null = all (submitted, verified, flagged).
// Example: ["verified"] to count verified records only.
const STATUSES = null;
// ──────────────────────────────────────────────────────────────────────────

const TZ = "Asia/Karachi";
const DISTRICTS = ["Haripur", "Nowshera", "Peshawar", "Swabi"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const fromDate = new Date(`${FROM}T00:00:00+05:00`);
const toExclusive = new Date(new Date(`${TO}T00:00:00+05:00`).getTime() + 24 * 60 * 60 * 1000);

function baseMatch(extra = {}) {
  const m = { dateTime: { $gte: fromDate, $lt: toExclusive }, ...extra };
  if (STATUSES) m.status = { $in: STATUSES };
  return m;
}

const withDistrictName = [
  { $lookup: { from: "districts", localField: "district", foreignField: "_id", as: "_d" } },
  { $set: { districtName: { $ifNull: [{ $first: "$_d.name" }, "(no district)"] } } },
];

const fmt = (n) => Number(n || 0).toLocaleString("en-US");
function printTable(title, headers, rows) {
  print(`\n${title}`);
  const all = [headers, ...rows.map((r) => r.map((c) => String(c)))];
  const widths = headers.map((_, i) => Math.max(...all.map((r) => (r[i] || "").length)));
  const line = (r) => r.map((c, i) => (i < 2 ? c.padEnd(widths[i]) : c.padStart(widths[i]))).join(" | ");
  print(line(headers));
  print(widths.map((w) => "-".repeat(w)).join("-+-"));
  rows.forEach((r) => print(line(r.map(String))));
}

// Sessions + male/female participants by district and month for one activity type.
function sessionsByMonth(collection, activityType) {
  return db
    .getCollection(collection)
    .aggregate([
      { $match: baseMatch({ activityType }) },
      ...withDistrictName,
      {
        $group: {
          _id: {
            district: "$districtName",
            year: { $year: { date: "$dateTime", timezone: TZ } },
            month: { $month: { date: "$dateTime", timezone: TZ } },
          },
          sessions: { $sum: 1 },
          male: { $sum: { $ifNull: ["$maleAttendees", 0] } },
          female: { $sum: { $ifNull: ["$femaleAttendees", 0] } },
        },
      },
      { $sort: { "_id.district": 1, "_id.year": 1, "_id.month": 1 } },
    ])
    .toArray();
}

function districtMonthRows(data, valueCols) {
  const rows = [];
  const grand = valueCols.map(() => 0);
  for (const d of DISTRICTS) {
    const items = data.filter((x) => x._id.district === d);
    if (!items.length) continue;
    const tot = valueCols.map(() => 0);
    items.forEach((x, i) => {
      const vals = valueCols.map((f) => f(x));
      vals.forEach((v, k) => (tot[k] += v));
      rows.push([i === 0 ? d : "", `${MONTHS[x._id.month - 1]} ${x._id.year}`, ...vals.map(fmt)]);
    });
    tot.forEach((v, k) => (grand[k] += v));
    rows.push([`${d} Total`, "", ...tot.map(fmt)]);
  }
  rows.push(["Grand Total – All Districts", "", ...grand.map(fmt)]);
  return rows;
}

const SESSION_COLS = [(x) => x.sessions, (x) => x.male + x.female, (x) => x.male, (x) => x.female];
const SESSION_HEADERS = ["District", "Month", "Sessions", "Total Participants", "Male", "Female"];

const TYPES = [
  { key: "Community", title: "Community Engagement Sessions", coll: "activityrecords", type: "Community engagement session" },
  { key: "WASH", title: "WASH & Health Hygiene Sessions in Schools", coll: "activityrecords", type: "Wash and health hygiene in schools" },
  { key: "BCC", title: "BCC Campaign Sessions", coll: "activityrecords", type: "Behavioural change and communication campaign" },
  { key: "SEA/SH", title: "SEA/SH Sessions", coll: "coordinatoractivityrecords", type: "SEA/SH" },
  { key: "HCWM", title: "Environmental Awareness & HCWM Sessions", coll: "coordinatoractivityrecords", type: "Environmental awareness & HCWM" },
];
const GRM_TYPES = { capacity: "GRM capacity building of PCMC & HMC", coordination: "Coordination meeting" };

print(`District-wise Session Report Summary`);
print(`${fromDate.toLocaleDateString("en-GB", { timeZone: TZ, day: "numeric", month: "long", year: "numeric" })} – ${new Date(toExclusive.getTime() - 1).toLocaleDateString("en-GB", { timeZone: TZ, day: "numeric", month: "long", year: "numeric" })}`);
print(`Statuses counted: ${STATUSES ? STATUSES.join(", ") : "all"}`);

const results = {};
for (const t of TYPES) results[t.key] = sessionsByMonth(t.coll, t.type);

// GRM: split by type (coordination meetings vs capacity building).
const grm = db
  .getCollection("grmactivityrecords")
  .aggregate([
    { $match: baseMatch() },
    ...withDistrictName,
    {
      $group: {
        _id: {
          district: "$districtName",
          year: { $year: { date: "$dateTime", timezone: TZ } },
          month: { $month: { date: "$dateTime", timezone: TZ } },
        },
        sessions: { $sum: 1 },
        coordination: { $sum: { $cond: [{ $eq: ["$activityType", GRM_TYPES.coordination] }, 1, 0] } },
        capacity: { $sum: { $cond: [{ $eq: ["$activityType", GRM_TYPES.capacity] }, 1, 0] } },
        male: { $sum: { $ifNull: ["$maleAttendees", 0] } },
        female: { $sum: { $ifNull: ["$femaleAttendees", 0] } },
      },
    },
    { $sort: { "_id.district": 1, "_id.year": 1, "_id.month": 1 } },
  ])
  .toArray();

// Monitoring visits by overall rating.
const RATINGS = ["Excellent", "Good", "Satisfactory", "Needs Improvement", "Poor"];
const monitoring = db
  .getCollection("monitoringvisits")
  .aggregate([
    { $match: { dateTime: { $gte: fromDate, $lt: toExclusive } } },
    ...withDistrictName,
    {
      $group: {
        _id: {
          district: "$districtName",
          year: { $year: { date: "$dateTime", timezone: TZ } },
          month: { $month: { date: "$dateTime", timezone: TZ } },
        },
        visits: { $sum: 1 },
        ...Object.fromEntries(RATINGS.map((r) => [r, { $sum: { $cond: [{ $eq: ["$overallRating", r] }, 1, 0] } }])),
      },
    },
    { $sort: { "_id.district": 1, "_id.year": 1, "_id.month": 1 } },
  ])
  .toArray();

// ── Table 1: Overall Summary ──
const sum = (arr, d, f) => arr.filter((x) => x._id.district === d).reduce((a, x) => a + f(x), 0);
const summaryHeaders = ["District", "", ...TYPES.map((t) => t.key), "GRM", "Total Sessions", "Total Participants", "Male", "Female", "Monitoring Visits"];
const grandRow = summaryHeaders.slice(2).map(() => 0);
const summaryRows = DISTRICTS.map((d) => {
  const typeCounts = TYPES.map((t) => sum(results[t.key], d, (x) => x.sessions));
  const grmCount = sum(grm, d, (x) => x.sessions);
  const male = TYPES.reduce((a, t) => a + sum(results[t.key], d, (x) => x.male), 0) + sum(grm, d, (x) => x.male);
  const female = TYPES.reduce((a, t) => a + sum(results[t.key], d, (x) => x.female), 0) + sum(grm, d, (x) => x.female);
  const vals = [...typeCounts, grmCount, typeCounts.reduce((a, b) => a + b, 0) + grmCount, male + female, male, female, sum(monitoring, d, (x) => x.visits)];
  vals.forEach((v, i) => (grandRow[i] += v));
  return [d, "", ...vals.map(fmt)];
});
summaryRows.push(["Total", "", ...grandRow.map(fmt)]);
printTable("Overall Summary", summaryHeaders, summaryRows);

// ── Tables per activity type ──
for (const t of TYPES) printTable(t.title, SESSION_HEADERS, districtMonthRows(results[t.key], SESSION_COLS));

printTable(
  "GRM Activities",
  ["District", "Month", "Total Sessions", "Coordination Meetings", "Capacity-building / Orientation", "Total Participants", "Male", "Female"],
  districtMonthRows(grm, [(x) => x.sessions, (x) => x.coordination, (x) => x.capacity, (x) => x.male + x.female, (x) => x.male, (x) => x.female]),
);

printTable("Monitoring Visits", ["District", "Month", "Visits", ...RATINGS], districtMonthRows(monitoring, [(x) => x.visits, ...RATINGS.map((r) => (x) => x[r])]));
