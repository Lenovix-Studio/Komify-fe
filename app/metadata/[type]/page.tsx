import { notFound } from "next/navigation";
import MetadataListContent from "./content";
import { BACKEND_URL } from "@/lib/constant";

const types = [
  "parodies",
  "characters",
  "artists",
  "groups",
  "tags",
  "language",
];

export default async function MetadataListPage({
  params,
  searchParams,
}: {
  params: Promise<{ type: string }>;
  searchParams: Promise<{ page?: string; q?: string }>;
}) {
  const { type } = await params;
  const query = await searchParams;
  if (!types.includes(type)) notFound();

  const page = query.page || "1";
  const q = query.q || "";
  const url = new URL(`${BACKEND_URL}/comics/metadata/${type}`);
  url.searchParams.set("page", page);
  url.searchParams.set("limit", "24");
  if (q) url.searchParams.set("q", q);

  let initialData = null;
  try {
    const response = await fetch(url.toString(), { cache: "no-store" });
    if (!response.ok) throw new Error("Failed to load metadata");
    initialData = await response.json();
  } catch (error) {
    console.error(error);
  }

  return (
    <MetadataListContent
      type={type}
      initialQuery={query}
      initialData={initialData}
    />
  );
}
