import { describe, it, expect } from "vitest";
import { MAX_NOTE_LENGTH } from "~/lib/notes";
import { noteDraftStatus } from "../index";

describe("noteDraftStatus", () => {
  it("counts the characters against the note limit", () => {
    const status = noteDraftStatus({ draft: "Generics", savedBody: null });
    expect(status.length).toBe(8);
    expect(status.maxLength).toBe(MAX_NOTE_LENGTH);
  });

  it("counts the characters that will be saved, not surrounding spaces", () => {
    expect(noteDraftStatus({ draft: "  ab  ", savedBody: null }).length).toBe(
      2
    );
  });

  it("cannot save an empty or blank draft", () => {
    const status = noteDraftStatus({ draft: "   \n ", savedBody: null });
    expect(status.empty).toBe(true);
    expect(status.canSave).toBe(false);
    expect(status.state).toBe("empty");
  });

  it("can save a new draft and calls it unsaved", () => {
    const status = noteDraftStatus({ draft: "Remember this", savedBody: null });
    expect(status.canSave).toBe(true);
    expect(status.state).toBe("unsaved");
  });

  it("calls a draft that matches the saved note saved, and does not offer to save it", () => {
    const status = noteDraftStatus({
      draft: "Remember this ",
      savedBody: "Remember this",
    });
    expect(status.state).toBe("saved");
    expect(status.canSave).toBe(false);
  });

  it("calls an edited draft unsaved", () => {
    const status = noteDraftStatus({
      draft: "Remember this too",
      savedBody: "Remember this",
    });
    expect(status.state).toBe("unsaved");
    expect(status.canSave).toBe(true);
  });

  it("allows a draft exactly at the limit", () => {
    const status = noteDraftStatus({
      draft: "a".repeat(MAX_NOTE_LENGTH),
      savedBody: null,
    });
    expect(status.tooLong).toBe(false);
    expect(status.canSave).toBe(true);
  });

  it("refuses a draft one character over the limit", () => {
    const status = noteDraftStatus({
      draft: "a".repeat(MAX_NOTE_LENGTH + 1),
      savedBody: null,
    });
    expect(status.tooLong).toBe(true);
    expect(status.canSave).toBe(false);
    expect(status.state).toBe("too-long");
  });
});
