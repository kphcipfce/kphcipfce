// KAP surveys run in two rounds with the same questionnaire: the original baseline, and the
// endline. Records created before rounds existed have no `round` field and are baseline, so
// the baseline filter matches "anything that isn't endline" rather than round === "baseline".
export const KAP_ROUNDS = ["baseline", "endline"];

export function normalizeRound(value) {
  return value === "endline" ? "endline" : "baseline";
}

export function roundFilter(value) {
  return normalizeRound(value) === "endline" ? { round: "endline" } : { round: { $ne: "endline" } };
}
