"use client";
import { extractFileViaScraper } from "@/lib/server-extractor";
import Link from "next/link";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  rectSortingStrategy,
  useSortable,
  arrayMove,
} from "@dnd-kit/sortable";
import {
  Save,
  BookOpen,
  ImageIcon,
  Trash2,
  GripVertical,
  Plus,
  RefreshCcw,
} from "lucide-react";
import { CSS } from "@dnd-kit/utilities";
import { BACKEND_URL } from "@/lib/constant";
import {
  ChapterResponse,
  EditablePage,
  SortablePageCardProps,
} from "@/types/chapterPage";
import { ThemeToggle } from "@/components/theme-toggle";

export default function ChapterEditContent({
  slug,
  chapterId,
  initialChapterData,
  languages,
  censorships,
}: {
  slug: string;
  chapterId: string;
  initialChapterData: any;
  languages: any[];
  censorships: any[];
}) {
  const router = useRouter();

  const [chapterData, setChapterData] = useState<ChapterResponse | any>(
    initialChapterData,
  );

  const initialParts = String(initialChapterData?.chapter_number || "1")
    .trim()
    .split(/[.,]/);
  const initialMain = parseInt(initialParts[0], 10) || 1;
  const initialSub =
    initialParts[1] !== undefined ? parseInt(initialParts[1], 10) : 0;

  const [chapterMain, setChapterMain] = useState<number>(initialMain);
  const [chapterSub, setChapterSub] = useState<number>(initialSub);
  const [chapterMetadata, setChapterMetadata] = useState({
    title: initialChapterData?.title || "",
    summary: initialChapterData?.summary || "",
    source_link: initialChapterData?.source_link || "",
    censorship_id:
      censorships.find((c) => c.id === initialChapterData?.censorship?.id)
        ?.id ||
      censorships[0]?.id ||
      "",
    language_code:
      initialChapterData?.language?.code || languages[0]?.code || "",
  });

  const [deletedPages, setDeletedPages] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const handleSave = async () => {
    if (!chapterMetadata.censorship_id) {
      toast.error("Please select censorship");
      return;
    }

    if (!chapterMetadata.language_code) {
      toast.error("Please select language");
      return;
    }

    const invalidReplace = pages.find(
      (page) => page.isExisting && page.isReplaced && !page.file,
    );

    if (invalidReplace) {
      toast.error("Some replaced pages have no file selected");
      return;
    }

    setIsSaving(true);
    setUploadProgress(0);

    try {
      const currentPageIds = pages.filter((p) => p.isExisting).map((p) => p.id);
      const validDeletedPages = deletedPages.filter(
        (id) => !currentPageIds.includes(id),
      );

      if (validDeletedPages.length !== deletedPages.length) {
        console.warn(
          "Filtered out invalid deleted pages:",
          deletedPages.filter((id) => !validDeletedPages.includes(id)),
        );
      }

      const formattedChapterNumber = `${chapterMain}.${chapterSub}`;
      const payload = {
        title: chapterMetadata.title,
        summary: chapterMetadata.summary.trim() || null,
        source_link: chapterMetadata.source_link.trim() || null,
        chapter_number: formattedChapterNumber,
        censorship_id: chapterMetadata.censorship_id,
        language_code: chapterMetadata.language_code,
        pages: pages.map((page, index) => ({
          id: page.isExisting ? page.id : null,
          temp_id: !page.isExisting || page.isReplaced ? page.id : null,
          page_number: index + 1,
          action: page.isExisting
            ? page.isReplaced
              ? "replace"
              : "keep"
            : "create",
          filename: page.filename ?? null,
        })),
        deleted_pages: validDeletedPages,
      };

      const formData = new FormData();
      formData.append("document", JSON.stringify(payload));

      pages.forEach((page) => {
        const shouldUpload =
          (!page.isExisting && page.file) ||
          (page.isExisting && page.isReplaced && page.file);

        if (shouldUpload) {
          formData.append(`files_${page.id}`, page.file!);
        }
      });

      await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("PUT", `${BACKEND_URL}/chapters/${chapterId}`, true);
        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            const percentComplete = Math.round(
              (event.loaded / event.total) * 100,
            );
            setUploadProgress(percentComplete);
          }
        };

        xhr.onload = () => {
          try {
            const json = JSON.parse(xhr.responseText);
            if (xhr.status >= 200 && xhr.status < 300) {
              resolve(json);
            } else {
              const message = Array.isArray(json.message)
                ? json.message.join(", ")
                : json.message;
              reject(new Error(message || "Failed to update chapter"));
            }
          } catch (e) {
            reject(new Error("Failed to parse response"));
          }
        };

        xhr.onerror = () => reject(new Error("Network Error"));
        xhr.send(formData);
      });

      toast.success("Chapter updated successfully");
      router.push(`/comic/${slug}`);
    } catch (error) {
      console.error(error);
      toast.error(
        error instanceof Error ? error.message : "Failed to update chapter",
      );
    } finally {
      setIsSaving(false);
    }
  };
  const handleReplacePage = (pageId: string, file: File) => {
    setPages((prev) =>
      prev.map((page) =>
        page.id === pageId
          ? {
              ...page,
              file,
              filename: file.name,
              url: URL.createObjectURL(file),
              isReplaced: true,
            }
          : page,
      ),
    );
  };

  // DnD Sensors
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
  );
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setPages((items) => {
      const oldIndex = items.findIndex((i) => i.id === active.id);
      const newIndex = items.findIndex((i) => i.id === over.id);

      if (oldIndex === -1 || newIndex === -1) {
        console.warn("Invalid drag indices detected", {
          oldIndex,
          newIndex,
          activeId: active.id,
          overId: over.id,
        });
        return items;
      }

      const reordered = arrayMove(items, oldIndex, newIndex);
      return reordered.map((item, idx) => ({
        ...item,
        page: idx + 1,
      }));
    });
  };

  const initialMappedPages = (initialChapterData?.pages || [])
    .sort((a: any, b: any) => a.page_number - b.page_number)
    .map((page: any) => ({
      id: page.id,
      page: page.page_number,
      filename: page.filename,
      url: `${BACKEND_URL}${page.filepath}`,
      isExisting: true,
    }));
  const [pages, setPages] = useState<EditablePage[]>(initialMappedPages);

  const handleUploadPages = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const toastId = toast.loading("Processing files...");
    let newPages: any[] = [];
    let currentLength = pages.length;

    try {
      for (const file of files) {
        if (file.name.toLowerCase().match(/\.(pdf|zip|cbz)$/)) {
          toast.loading(`Extracting ${file.name} on server...`, {
            id: toastId,
          });
          try {
            const extractedFiles = await extractFileViaScraper(file);
            for (const extractedFile of extractedFiles) {
              newPages.push({
                id: crypto.randomUUID(),
                page: currentLength + newPages.length + 1,
                file: extractedFile,
                filename: extractedFile.name,
                url: URL.createObjectURL(extractedFile),
              });
            }
          } catch (err: any) {
            toast.error(err.message || "Failed to extract");
          }
        } else {
          newPages.push({
            id: crypto.randomUUID(),
            page: currentLength + newPages.length + 1,
            file,
            filename: file.name,
            url: URL.createObjectURL(file),
          });
        }
      }

      setPages((prev) => [...prev, ...newPages]);
      toast.success(`Processed ${newPages.length} pages`, { id: toastId });
    } catch (error) {
      console.error(error);
      toast.error("Failed to process files", { id: toastId });
    }
  };
  const handleClearPages = () => {
    const existingIds = pages.filter((p) => p.isExisting).map((p) => p.id);
    setDeletedPages((prev) => [...prev, ...existingIds]);
    setPages([]);
  };
  const handleDeletePage = (id: string) => {
    setPages((currentPages) => {
      const page = currentPages.find((x) => x.id === id);

      if (page?.isExisting) {
        setDeletedPages((prev) => (prev.includes(id) ? prev : [...prev, id]));
      }

      const filtered = currentPages.filter((page) => page.id !== id);
      const normalized = filtered.map((page, idx) => ({
        ...page,
        page: idx + 1,
      }));

      return normalized;
    });
  };
  const inputId = "chapter-pages-upload";

  const handleDeleteChapter = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/chapters/${chapterId}`, {
        method: "DELETE",
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || "Failed to delete chapter");
      }

      toast.success("Chapter deleted successfully");
      router.push(`/comic/${slug}`);
    } catch (error) {
      console.error(error);
      toast.error(
        error instanceof Error ? error.message : "Failed to delete chapter",
      );
    }
  };

  return (
    <main className="min-h-screen bg-background text-foreground">
      <input
        type="file"
        id={inputId}
        multiple
        accept="image/*,.pdf,.zip,.cbz"
        className="hidden"
        onChange={handleUploadPages}
        onClick={(e) => {
          (e.target as HTMLInputElement).value = "";
        }}
      />
      {/* ================= HEADER ================= */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-xl">
        <div className="grid grid-cols-1 gap-3 px-4 py-3 sm:px-6 md:grid-cols-[1fr_auto_1fr] md:py-4">
          {/* ================= LEFT ================= */}
          <div className="flex items-center gap-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                Edit Chapter
              </p>
            </div>
          </div>
          {/* ================= CENTER ================= */}
          {/* CENTER */}
          <div className="flex justify-center">
            <div className="flex items-center gap-3 rounded-2xl border border-border bg-card px-3 py-2.5 backdrop-blur-sm md:px-5 md:py-3">
              {/* Comic ID */}
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-indigo-400" />
                <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                  Comic ID
                </span>
                <span className="font-mono text-sm font-bold text-foreground">
                  {chapterData?.comic.legacy_id || "-"}
                </span>
              </div>

              {/* Divider */}
              <div className="h-5 w-px bg-border" />

              {/* Chapter Number */}
              <div className="flex items-center gap-2">
                <BookOpen className="h-3.5 w-3.5 text-amber-400" />

                <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                  Chapter
                </span>

                <span className="rounded-lg border border-amber-500/20 bg-amber-500/10 px-2 py-1 text-xs font-bold text-amber-300">
                  #{chapterData?.chapter_number || "-"}
                </span>
              </div>
            </div>
          </div>

          {/* ================= RIGHT ================= */}
          <div className="flex items-center justify-end gap-2 md:gap-3">
            <ThemeToggle />
            <Link href={`/comic/${chapterData?.comic.id || slug}`}>
              <button className="rounded-xl border border-border bg-card px-3 py-2.5 text-sm font-semibold text-muted-foreground transition hover:bg-accent hover:text-foreground md:px-5 md:py-3">
                Cancel
              </button>
            </Link>

            <button
              onClick={() => setShowConfirmDialog(true)}
              disabled={isSaving}
              className="flex items-center gap-2 rounded-2xl bg-indigo-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-400"
            >
              <Save className="h-4 w-4" />
              {isSaving
                ? uploadProgress < 100
                  ? `Uploading... ${uploadProgress}%`
                  : "Processing..."
                : "Save"}
            </button>
          </div>
        </div>
      </header>

      {/* ================= CONTENT ================= */}
      <div className="grid gap-6 p-6 xl:grid-cols-[360px_1fr]">
        {/* ================= LEFT ================= */}
        <div className="space-y-6">
          {/* Metadata */}
          <section className="rounded-3xl border border-border bg-card p-5 md:p-6">
            <div className="mb-6 flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-indigo-400" />

              <h2 className="text-lg font-bold text-foreground">
                Chapter Metadata
              </h2>
            </div>

            <div className="space-y-5">
              {/* Chapter Number */}
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                  Chapter Number
                </label>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-2 flex-1 rounded-2xl border border-border bg-background px-4 py-2">
                    <span className="text-xs font-semibold text-muted-foreground">
                      Ch.
                    </span>
                    <input
                      type="number"
                      min="0"
                      value={chapterMain}
                      onChange={(e) => setChapterMain(Number(e.target.value))}
                      className="w-16 bg-transparent text-center text-sm font-bold text-indigo-400 outline-none"
                    />
                    <span className="font-bold text-muted-foreground">.</span>
                    <input
                      type="number"
                      min="0"
                      value={chapterSub}
                      onChange={(e) => setChapterSub(Number(e.target.value))}
                      className="w-16 bg-transparent text-center text-sm font-bold text-indigo-400 outline-none"
                    />
                  </div>
                  <span className="text-xs text-muted-foreground">
                    Preview: #{chapterMain}
                    {chapterSub > 0 ? `,${chapterSub}` : ""}
                  </span>
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                  Chapter Title
                </label>
                <input
                  type="text"
                  value={chapterMetadata.title}
                  onChange={(e) =>
                    setChapterMetadata((prev) => ({
                      ...prev,
                      title: e.target.value,
                    }))
                  }
                  className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                  Chapter Summary{" "}
                  <span className="text-[10px] normal-case tracking-normal">
                    (Optional)
                  </span>
                </label>
                <textarea
                  value={chapterMetadata.summary}
                  onChange={(e) =>
                    setChapterMetadata((prev) => ({
                      ...prev,
                      summary: e.target.value,
                    }))
                  }
                  rows={3}
                  className="w-full resize-none rounded-2xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary"
                />
              </div>

              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                  Source Link{" "}
                  <span className="text-[10px] normal-case tracking-normal">
                    (Optional)
                  </span>
                </label>
                <input
                  type="url"
                  value={chapterMetadata.source_link}
                  onChange={(e) =>
                    setChapterMetadata((prev) => ({
                      ...prev,
                      source_link: e.target.value,
                    }))
                  }
                  placeholder="https://example.com/chapter/1"
                  className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary"
                />
              </div>

              {/* Censorship */}
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                  Censorship
                </label>
                <select
                  value={chapterMetadata.censorship_id}
                  onChange={(e) =>
                    setChapterMetadata((prev) => ({
                      ...prev,
                      censorship_id: e.target.value,
                    }))
                  }
                  className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary"
                >
                  {censorships.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Language */}
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                  Language
                </label>
                <select
                  value={chapterMetadata.language_code}
                  onChange={(e) =>
                    setChapterMetadata((prev) => ({
                      ...prev,
                      language_code: e.target.value,
                    }))
                  }
                  className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary"
                >
                  {languages.map((item) => (
                    <option key={item.code} value={item.code}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Save Confirm Dialog */}
          <AlertDialog
            open={showConfirmDialog}
            onOpenChange={setShowConfirmDialog}
          >
            <AlertDialogContent className="border-border bg-background">
              <AlertDialogHeader>
                <AlertDialogTitle className="text-foreground">
                  Save Changes
                </AlertDialogTitle>
                <AlertDialogDescription className="text-muted-foreground">
                  Are you sure you want to save these chapter changes? This will
                  replace the uploaded pages and update metadata.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground">
                  Cancel
                </AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => {
                    setShowConfirmDialog(false);
                    handleSave();
                  }}
                  className="bg-indigo-500 text-white hover:bg-indigo-400"
                >
                  Confirm Save
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <section className="rounded-3xl border border-red-500/20 bg-red-500/5 p-6">
            <h2 className="mb-4 text-lg font-bold text-red-300">Danger Zone</h2>

            <AlertDialog>
              <AlertDialogTrigger className="flex w-full items-center justify-center gap-2 rounded-2xl border border-red-500/20 bg-red-500/10 py-3 text-sm font-semibold text-red-300 transition hover:bg-red-500/20 hover:text-red-200">
                <Trash2 className="h-4 w-4" />
                Delete Chapter
              </AlertDialogTrigger>
              <AlertDialogContent className="border-border bg-background">
                <AlertDialogHeader>
                  <AlertDialogTitle className="text-red-400">
                    Delete Chapter
                  </AlertDialogTitle>
                  <AlertDialogDescription className="text-muted-foreground">
                    Are you sure you want to delete chapter "
                    {chapterMetadata.title}"? This will permanently delete the
                    chapter metadata, all pages, and images.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel className="border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground">
                    Cancel
                  </AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDeleteChapter}
                    className="bg-red-500/20 text-red-300 hover:bg-red-500/30"
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </section>
        </div>

        {/* ================= RIGHT ================= */}
        <div className="rounded-3xl border border-border bg-card">
          {/* Header */}
          <div className="flex flex-col gap-4 border-b border-border px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <h2 className="text-lg font-bold text-foreground">
                Chapter Pages
              </h2>

              <p className="mt-1 text-xs text-muted-foreground">
                {pages.length} pages uploaded
              </p>
            </div>

            <div className="flex items-center gap-3">
              {/* Add */}
              <button
                onClick={() => document.getElementById(inputId)?.click()}
                className="flex items-center gap-2 rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-muted-foreground transition hover:border-primary/50 hover:bg-primary/10 hover:text-foreground"
              >
                <Plus className="h-4 w-4" />
                Add Pages
              </button>

              {/* Clear */}
              <button
                onClick={handleClearPages}
                className="flex items-center gap-2 rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-muted-foreground transition hover:border-destructive/50 hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
                Clear
              </button>
            </div>
          </div>

          {/* Empty State */}
          {pages.length === 0 ? (
            <div className="flex h-120 flex-col items-center justify-center px-6 text-center">
              <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-3xl border border-border bg-background">
                <ImageIcon className="h-8 w-8 text-muted-foreground" />
              </div>

              <h3 className="text-lg font-bold text-foreground">
                No Pages Uploaded
              </h3>

              <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
                Start adding chapter pages to preview and manage them here.
              </p>

              <button
                onClick={() => document.getElementById(inputId)?.click()}
                className="mt-6 flex items-center gap-2 rounded-2xl bg-indigo-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-400"
              >
                <Plus className="h-4 w-4" />
                Add Pages
              </button>
            </div>
          ) : (
            /* Pages Grid */
            <div className="p-5">
              <DndContext
                id="dnd-chapter-edit"
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
                autoScroll={false}
              >
                <SortableContext
                  items={pages.map((p) => p.id)}
                  strategy={rectSortingStrategy}
                >
                  <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                    {pages.map((page) => (
                      <SortablePageCard
                        key={page.id}
                        page={page}
                        onDelete={handleDeletePage}
                        onReplace={handleReplacePage}
                      />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

// ================= SORTABLE PAGE CARD =================
const SortablePageCard = React.memo(function SortablePageCard({
  page,
  onDelete,
  onReplace,
}: SortablePageCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: page.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    willChange: "transform",
  } as React.CSSProperties;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`
        group relative overflow-hidden rounded-2xl border bg-background
        will-change-transform select-none
        ${
          isDragging
            ? "z-50 border-indigo-500 ring-2 ring-indigo-500/30"
            : "border-border hover:border-primary/50"
        }
      `}
    >
      {/* Image */}
      <div className="aspect-3/4 overflow-hidden bg-muted">
        {page.url ? (
          <img
            src={page.url}
            alt={`Page ${page.page}`}
            draggable={false}
            loading="lazy"
            className={`
              h-full w-full object-cover
              pointer-events-none select-none
              ${isDragging ? "" : "transition-transform duration-200 group-hover:scale-[1.02]"}
            `}
          />
        ) : (
          <div className="h-full w-full bg-muted" />
        )}
      </div>

      {/* Badge */}
      <div className="absolute left-2 top-2">
        <span className="rounded-lg bg-card/90 px-2 py-1 text-[10px] font-bold text-primary backdrop-blur">
          #{page.page}
        </span>
      </div>

      {page.isReplaced && (
        <div className="absolute right-2 top-2">
          <span
            className="
              rounded-lg
              bg-amber-500/90
              px-2 py-1
              text-[10px]
              font-bold
              text-white
            "
          >
            REPLACED
          </span>
        </div>
      )}

      {/* Overlay */}
      <div
        className={`absolute inset-0 flex items-end justify-between gap-2 p-3 transition-opacity duration-150
          ${
            isDragging
              ? "bg-black/20 opacity-100"
              : "bg-black/40 opacity-0 group-hover:opacity-100"
          }
        `}
      >
        {/* Drag */}
        <button
          {...attributes}
          {...listeners}
          className="
            cursor-grab active:cursor-grabbing
            rounded-xl bg-card/90 p-2
            text-muted-foreground backdrop-blur
            transition hover:text-foreground
            touch-none
          "
        >
          <GripVertical className="h-4 w-4" />
        </button>

        <label
          className="
            cursor-pointer
            rounded-xl
            bg-blue-500/90
            p-2
            text-white
            backdrop-blur
            transition
            hover:bg-blue-600
          "
        >
          <RefreshCcw className="h-4 w-4" />

          <input
            type="file"
            accept="image/*,.pdf,.zip,.cbz"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];

              if (!file) return;

              onReplace(page.id, file);

              e.target.value = "";
            }}
          />
        </label>

        {/* Delete */}
        <button
          onClick={() => onDelete(page.id)}
          className="
            rounded-xl bg-red-500/90 p-2
            text-white backdrop-blur
            transition hover:bg-red-600
          "
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
});
