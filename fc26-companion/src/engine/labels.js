// The three content labels the owner asked for, plus account labels for social posts.
// Every generated item carries `labels` built from these, so the UI (and a screenshot of a
// single card) always shows what is real and what is simulated.

export const FACT = 'REAL-WORLD FACT';
export const SIM = 'CAREER SIMULATION';
export const RUMOR = 'UNVERIFIED RUMOR';

export const ACCOUNT_FICTIONAL = 'Fictional account';
export const ACCOUNT_SIM_POST = 'Simulated post';
export const ACCOUNT_PLAYER = 'Your account';
export const ACCOUNT_SIM_THREAD = 'Simulated thread';

export const SIM_BROADCAST_NOTE =
  'Simulated broadcast. Real presenters and pundits appear in a fictional episode built from your career; ' +
  'nothing here was said on air.';
export const SIM_INTERVIEW_NOTE =
  'Simulated interview. The interviewer is real; the questions are written for your career and were never asked.';
export const SIM_INTERVIEW_NOTE_UNNAMED =
  'Simulated interview. The questions are written for your career; no real reporter is named.';
export const SIM_LIVE_NOTE =
  'Simulated interview. Claude wrote the questions live from your career, and the answers are your own words. No real reporter asked these questions.';
export const SIM_PANEL_NOTE =
  'Simulated broadcast. The UCL Today desk is real; this conversation was written for your career and never happened on air.';
export const SIM_PANEL_LIVE_NOTE =
  "Simulated broadcast. Claude wrote the desk's questions live from your career, and the answers are your own words. Nothing here was said on air.";
export const SIM_ARTICLE_NOTE =
  'Simulated article. Not written or published by the outlet or the named journalist.';
export const ILLUSTRATIVE_NOTE = 'Illustrative graphic: not match footage or tracking data.';

export function simLabels(...extra) {
  return [SIM, ...extra.filter(Boolean)];
}

export function rumorLabels() {
  return [SIM, RUMOR];
}

export function factLabels() {
  return [FACT];
}
