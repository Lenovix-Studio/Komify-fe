"use client";

import React from "react";
import {
  DndContext,
  closestCenter,
  SensorDescriptor,
  SensorOptions,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CardContent } from "@/components/ui/card";
import { Chapter, OptionItem } from "@/types/uploadPage";
import { ChapterItem } from "./ChapterItem";
import { SortableChapter } from "./SortableChapter";

interface ChapterListSectionProps {
  sensors: SensorDescriptor<SensorOptions>[];
  sortedChapters: Chapter[];
  censorships: OptionItem[];
  languages: OptionItem[];
  handleDragEnd: (event: DragEndEvent) => void;
  updateChapter: (id: string, field: keyof Chapter, value: any) => void;
  removeChapter: (id: string) => void;
  handlePagesChange: (
    e: React.ChangeEvent<HTMLInputElement>,
    id: string,
  ) => void;
  handleOpenPreview: (id: string, pages: any[]) => void;
}

export const ChapterListSection: React.FC<ChapterListSectionProps> = ({
  sensors,
  sortedChapters,
  censorships,
  languages,
  handleDragEnd,
  updateChapter,
  removeChapter,
  handlePagesChange,
  handleOpenPreview,
}) => {
  return (
    <CardContent className="p-6 pt-0">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={sortedChapters.map((c) => c.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="space-y-3">
            {Array.from(
              { length: Math.ceil(sortedChapters.length / 10) },
              (_, groupIndex) => {
                const start = groupIndex * 10;
                const end = Math.min(start + 10, sortedChapters.length);
                const group = sortedChapters.slice(start, end);
                const startChapter = group[0];
                const endChapter = group[group.length - 1];

                return (
                  <details
                    key={`chapter-group-${start}`}
                    open={groupIndex === 0 ? true : undefined}
                    className="group/chapter-list rounded-2xl border border-border/80 bg-background"
                  >
                    <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-semibold select-none">
                      <span>
                        Chapters {startChapter.main}
                        {startChapter.sub > 0 ? `.${startChapter.sub}` : ""}
                        {" - "}
                        {endChapter.main}
                        {endChapter.sub > 0 ? `.${endChapter.sub}` : ""}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {group.length} chapters
                      </span>
                    </summary>
                    <div className="space-y-4 border-t border-border/60 p-4">
                      {group.map((chapter) => (
                        <SortableChapter key={chapter.id} chapter={chapter}>
                          {({ dragHandleProps }: any) => (
                            <ChapterItem
                              chapter={chapter}
                              dragHandleProps={dragHandleProps}
                              censorships={censorships}
                              languages={languages}
                              updateChapter={updateChapter}
                              removeChapter={removeChapter}
                              handlePagesChange={handlePagesChange}
                              handleOpenPreview={handleOpenPreview}
                            />
                          )}
                        </SortableChapter>
                      ))}
                    </div>
                  </details>
                );
              },
            )}
          </div>
        </SortableContext>
      </DndContext>
    </CardContent>
  );
};

export default ChapterListSection;
