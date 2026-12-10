import { MAX_NOTE_LENGTH } from "~/lib/notes";

export type NoteDraftState = "empty" | "too-long" | "saved" | "unsaved";

export type NoteDraftStatus = {
  length: number;
  maxLength: number;
  empty: boolean;
  tooLong: boolean;
  canSave: boolean;
  state: NoteDraftState;
};

export function describeDraft(
  draft: string,
  savedBody: string | null
): NoteDraftStatus {
  const trimmed = draft.trim();
  const length = trimmed.length;
  const empty = length === 0;
  const tooLong = length > MAX_NOTE_LENGTH;
  const state = stateOf({ empty, tooLong, saved: trimmed === savedBody });

  return {
    length,
    maxLength: MAX_NOTE_LENGTH,
    empty,
    tooLong,
    canSave: state === "unsaved",
    state,
  };
}

function stateOf(draft: {
  empty: boolean;
  tooLong: boolean;
  saved: boolean;
}): NoteDraftState {
  if (draft.empty) return "empty";
  if (draft.tooLong) return "too-long";
  return draft.saved ? "saved" : "unsaved";
}
