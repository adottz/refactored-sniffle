/**
 * How a finished press conference is stored on its event: the answers live in
 * display.answers (facts stay flat and carry a hash of them). Shared by the
 * writer, the storyline rules and the social feed so all three read the same
 * answers the same way.
 */
import type { ArcEvent } from "@/lib/engine/storylines/types";

/** One answer as stored on a PRESS_CONFERENCE event (display.answers). */
export interface PressAnswerDisplay {
  questionId: string;
  topic: string;
  question: string;
  /** The manager's words, exactly as given. */
  answer: string;
  tone: string;
  subjectPlayerId: string | null;
  storylineKey: string | null;
  claims: Array<{ claim: string; playerId: string | null }>;
  challenge: { date: string; text: string } | null;
}

export function pressAnswers(e: ArcEvent): PressAnswerDisplay[] {
  const raw = e.display.answers;
  if (!Array.isArray(raw)) return [];
  return raw
    .map((r) => (r && typeof r === "object" ? (r as Record<string, unknown>) : null))
    .filter((r): r is Record<string, unknown> => Boolean(r && typeof r.answer === "string" && r.answer.trim()))
    .map((r) => {
      const ch = r.challenge && typeof r.challenge === "object" ? (r.challenge as Record<string, unknown>) : null;
      const claims = Array.isArray(r.claims)
        ? (r.claims as unknown[])
            .map((c) => (c && typeof c === "object" ? (c as Record<string, unknown>) : null))
            .filter((c): c is Record<string, unknown> => Boolean(c && typeof c.claim === "string"))
            .map((c) => ({ claim: String(c.claim), playerId: typeof c.playerId === "string" ? c.playerId : null }))
        : [];
      return {
        questionId: String(r.questionId ?? ""),
        topic: String(r.topic ?? ""),
        question: String(r.question ?? ""),
        answer: String(r.answer).trim(),
        tone: String(r.tone ?? "CALM"),
        subjectPlayerId: typeof r.subjectPlayerId === "string" ? r.subjectPlayerId : null,
        storylineKey: typeof r.storylineKey === "string" ? r.storylineKey : null,
        claims,
        challenge: ch && typeof ch.text === "string" && typeof ch.date === "string" ? { date: ch.date, text: ch.text } : null,
      };
    });
}

/** How newsworthy an answer's tone is (the loudest answer leads the story). */
const TONE_RANK: Record<string, number> = { GUARANTEE: 6, DEFIANT: 6, EMOTIONAL: 5, CRITICAL: 5, CONFIDENT: 4, ACCOUNTABLE: 3, HUMOROUS: 3, PRAISE: 3, HONEST: 2, DEFLECT: 2, EVASIVE: 2, CALM: 1 };

/** Answers ordered loudest first (the one a story or a post leads with). */
export function rankPressAnswers(answers: readonly PressAnswerDisplay[]): PressAnswerDisplay[] {
  return answers.slice().sort((a, b) => (TONE_RANK[b.tone] ?? 1) - (TONE_RANK[a.tone] ?? 1) || (b.challenge ? 1 : 0) - (a.challenge ? 1 : 0));
}
