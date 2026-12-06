/**
 * Event types created by user actions (origin ACTION) and by the universe's
 * own cycle (origin SYSTEM). Detected events come from games; these come from
 * things the user did (a trade, an injury report, a role change, a press
 * answer) or from the calendar. Facts must only contain what the user entered
 * or what the system decided, never invented stats.
 */

export const ACTION_EVENT_TYPES = {
  INJURY_REPORTED: "Injury reported",
  INJURY_UPDATED: "Injury update",
  INJURY_RETURN: "Return from injury",
  TRADE_MADE: "Trade",
  PLAYER_SIGNED: "Signing",
  CONTRACT_EXTENDED: "Extension",
  PLAYER_RELEASED: "Release",
  CALL_UP: "Call-up",
  SENT_DOWN: "Sent down",
  RETIREMENT: "Retirement",
  ROLE_CHANGED: "Role change",
  CUSTOM_EVENT: "Custom event",
  CLINCH_MARKED: "Clinch recorded",
  CONVERSATION_RESOLVED: "Clubhouse conversation",
  MEETING_HELD: "Front office meeting",
  PROMISE_MADE: "Promise made",
  PRESS_CONFERENCE: "Press conference",
  PRESS_SKIPPED: "Press conference skipped",
} as const;

export const SYSTEM_EVENT_TYPES = {
  PROMISE_KEPT: "Promise kept",
  PROMISE_BROKEN: "Promise broken",
  STATEMENT_CONTRADICTED: "Statement contradicted",
  HOT_SEAT: "Hot seat",
  HOT_SEAT_EASED: "Hot seat eased",
  CONTRACT_YEAR: "Contract year",
  RANDOM_EVENT: "Around the clubhouse",
  RUMOR_STARTED: "Trade rumor",
  RUMOR_UPDATED: "Rumor update",
  RUMOR_RESOLVED: "Rumor resolved",
  TRADE_DEADLINE_PASSED: "Trade deadline passed",
  SEASON_OPENED: "Opening Day",
  INJURY_DUE_BACK: "Injury: eligible to return",
} as const;

export type ActionEventType = keyof typeof ACTION_EVENT_TYPES;
export type SystemEventType = keyof typeof SYSTEM_EVENT_TYPES;

/** Severity ranks for injury arcs. */
export const INJURY_IMPORTANCE: Record<string, number> = {
  DAY_TO_DAY: 1,
  IL_10: 2,
  IL_15: 2,
  IL_60: 3,
  SEASON_ENDING: 4,
};
