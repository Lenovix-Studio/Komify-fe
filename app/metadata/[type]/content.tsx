"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { ArrowLeft, Library, Search } from "lucide-react";
import { Header } from "@/components/header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PaginationControl } from "@/components/pagination";

const tabs = [
  { type: "parodies", label: "Parodies", filter: "parodies" },
  { type: "characters", label: "Characters", filter: "characters" },
  { type: "artists", label: "Artists", filter: "artists" },
  { type: "groups", label: "Groups", filter: "groups" },
  { type: "tags", label: "Tags", filter: "tags" },
  { type: "language", label: "Languages", filter: "language" },
];

type MetadataItem = {
  id: string;
  name: string;
  slug: string;
  comic_count: number;
};

type MetadataResponse = {
  type: string;
  data: MetadataItem[];
  pagination: {
    page: number;
    limit: number;
    total_data: number;
    total_pages: number;
    has_prev: boolean;
    has_next: boolean;
  };
};

export default function MetadataListContent({
  type,
  initialQuery,
  initialData,
}: {
  type: string;
  initialQuery: { page?: string; q?: string };
  initialData: MetadataResponse | null;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();
  const [query, setQuery] = useState(initialQuery.q || "");
  const [data, setData] = useState(initialData);

  useEffect(() => {
    setQuery(initialQuery.q || "");
  }, [initialQuery.q]);

  useEffect(() => {
    setData(initialData);
  }, [initialData]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const current = searchParams.get("q") || "";
      if (query !== current) {
        const params = new URLSearchParams(searchParams.toString());
        if (query) params.set("q", query);
        else params.delete("q");
        params.set("page", "1");
        startTransition(() => {
          router.push(`/metadata/${type}?${params.toString()}`);
        });
      }
    }, 400);
    return () => window.clearTimeout(timer);
  }, [query, router, searchParams, type]);

  const activeTab = tabs.find((tab) => tab.type === type);
  const pagination = data?.pagination;

  const getFilterUrl = (item: MetadataItem) => {
    const tab = tabs.find((entry) => entry.type === type);
    if (!tab) return "/";
    return `/?${tab.filter}=${encodeURIComponent(item.slug)}`;
  };

  const changePage = (page: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", String(page));
    router.push(`/metadata/${type}?${params.toString()}`);
  };

  return (
    <main className="min-h-screen bg-background">
      <Header
        logo
        showSearch={false}
        showRandom={false}
        leftContent={
          <Link
            href="/"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-border/80 text-muted-foreground hover:bg-accent"
            aria-label="Back to comics"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
        }
        rightContent={
          <div className="flex h-9 items-center gap-2 rounded-xl bg-primary/10 px-3 text-sm font-semibold text-primary">
            <Library className="h-4 w-4" />
            <span className="hidden md:inline">Browse Lists</span>
          </div>
        }
      />

      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-6">
          <p className="text-sm font-medium text-primary">Browse library</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-foreground">
            {activeTab?.label || "Metadata"}
          </h1>
          {pagination && (
            <p className="mt-2 text-sm text-muted-foreground">
              {pagination.total_data} entries
            </p>
          )}
        </div>

        <div className="mb-6 flex gap-2 overflow-x-auto border-b border-border/70 pb-3">
          {tabs.map((tab) => (
            <Link
              key={tab.type}
              href={`/metadata/${tab.type}`}
              className={`shrink-0 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
                tab.type === type
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              }`}
            >
              {tab.label}
            </Link>
          ))}
        </div>

        <div className="mb-5 flex items-center gap-3">
          <div className="relative max-w-md flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={`Search ${activeTab?.label.toLowerCase() || "metadata"}...`}
              className="h-11 rounded-xl pl-9"
            />
          </div>
        </div>

        {data?.data.length ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.data.map((item) => (
              <Link
                key={item.id}
                href={getFilterUrl(item)}
                className="group flex min-h-20 items-center justify-between rounded-2xl border border-border/80 bg-card px-4 py-3 transition-all hover:border-primary/40 hover:bg-accent/40"
              >
                <div className="min-w-0 pr-3">
                  <h2 className="truncate text-sm font-semibold text-foreground group-hover:text-primary">
                    {item.name}
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {item.comic_count}{" "}
                    {item.comic_count === 1 ? "comic" : "comics"}
                  </p>
                </div>
                <span className="shrink-0 rounded-lg bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary">
                  {item.comic_count}
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-border py-16 text-center text-sm text-muted-foreground">
            No entries found.
          </div>
        )}

        {pagination && (
          <PaginationControl
            currentPage={pagination.page}
            totalPages={pagination.total_pages}
            onPageChange={changePage}
            className="mt-8"
          />
        )}
      </section>
    </main>
  );
}
