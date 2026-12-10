import { useState } from "react";
import { useFetcher } from "react-router";
import { Lock, NotebookPen } from "lucide-react";
import type { LessonPage } from "~/modules/lesson-page/index.server";
import {
  noteDraftStatus,
  type NoteDraftStatus,
} from "~/modules/lesson-notes/index";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { Textarea } from "~/components/ui/textarea";
import { cn, formatRelativeTime } from "~/lib/utils";

type SavedNote = Extract<LessonPage, { view: "full" }>["note"];

const PLACEHOLDER = "What do you want to remember from this lesson?";

export function LessonNote({ note }: { note: SavedNote }) {
  const fetcher = useFetcher<{ ok: boolean; error?: string }>();
  const [draft, setDraft] = useState(note?.body ?? "");
  const isSaving = fetcher.state !== "idle";
  const status = noteDraftStatus({ draft, savedBody: note?.body ?? null });

  return (
    <Card className="mb-8">
      <CardContent className="p-6">
        <LessonNoteHeading />

        <fetcher.Form method="post" className="space-y-2">
          <input type="hidden" name="intent" value="save-note" />
          <Textarea
            name="body"
            rows={4}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={PLACEHOLDER}
            aria-label="Your notes"
            className="resize-y"
          />

          <div className="flex items-center gap-3">
            <Button
              type="submit"
              size="sm"
              disabled={isSaving || !status.canSave}
            >
              {isSaving ? "Saving..." : "Save note"}
            </Button>
            <NoteStatusLine
              status={status}
              error={isSaving ? undefined : fetcher.data?.error}
              updatedAt={note?.updatedAt}
            />
            <span
              className={cn(
                "ml-auto text-xs",
                status.tooLong ? "text-destructive" : "text-muted-foreground"
              )}
            >
              {status.length} / {status.maxLength}
            </span>
          </div>
        </fetcher.Form>
      </CardContent>
    </Card>
  );
}

function LessonNoteHeading() {
  return (
    <>
      <div className="mb-1 flex items-center gap-2">
        <NotebookPen className="size-5 text-primary" />
        <h2 className="text-xl font-semibold">Your notes</h2>
        <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
          <Lock className="size-3" />
          Private
        </span>
      </div>
      <p className="mb-4 text-sm text-muted-foreground">
        Jot down what you want to remember. Only you can read these.
      </p>
    </>
  );
}

function NoteStatusLine({
  status,
  error,
  updatedAt,
}: {
  status: NoteDraftStatus;
  error: string | undefined;
  updatedAt: string | undefined;
}) {
  if (error) {
    return <span className="text-xs text-destructive">{error}</span>;
  }
  if (status.state === "unsaved") {
    return (
      <span className="text-xs text-muted-foreground">Unsaved changes</span>
    );
  }
  if (status.state === "saved" && updatedAt) {
    return (
      <span suppressHydrationWarning className="text-xs text-muted-foreground">
        Saved · last edited {formatRelativeTime(updatedAt)}
      </span>
    );
  }
  return null;
}
