// Client-safe constants (lib/followups.ts imports the DB).
export const FOLLOWUP_STATUSES = ["letter_given", "appointment_booked", "seen_by_doctor", "in_therapy", "no_response"] as const;
