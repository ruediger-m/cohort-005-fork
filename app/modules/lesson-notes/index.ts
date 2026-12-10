import { describeDraft, type NoteDraftStatus } from "./lib/note-draft";

export type { NoteDraftStatus, NoteDraftState } from "./lib/note-draft";

/**
 * Where a Student's Note draft stands against the Note they last saved: how
 * long it is, whether it can be saved, and what to tell them about it. The
 * draft is measured as the server will store it, trimmed.
 */
export function noteDraftStatus(input: {
  draft: string;
  savedBody: string | null;
}): NoteDraftStatus {
  return describeDraft(input.draft, input.savedBody);
}
