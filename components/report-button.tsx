"use client";

import { useEffect, useState } from "react";
import { Flag } from "lucide-react";
import { toast } from "sonner";
import { BACKEND_URL } from "@/lib/constant";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";

export function ReportButton() {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState("BUG");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [pageUrl, setPageUrl] = useState("");

  useEffect(() => {
    setPageUrl(window.location.href);
  }, [open]);

  const submit = async () => {
    if (description.trim().length < 3) {
      toast.error("Deskripsi minimal 3 karakter");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(`${BACKEND_URL}/reports`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          description: description.trim(),
          page_url: pageUrl,
        }),
      });

      if (!response.ok) throw new Error("Gagal mengirim report");

      toast.success("Report berhasil dikirim");
      setDescription("");
      setCategory("BUG");
      setOpen(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Gagal mengirim report",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed bottom-4 left-4 z-40">
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger
          render={
            <Button
              variant="outline"
              size="sm"
              className="gap-2 rounded-full border-border/80 bg-card shadow-lg"
            />
          }
        >
          <Flag className="h-4 w-4" />
          <span>Report</span>
        </DialogTrigger>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Kirim report</DialogTitle>
            <DialogDescription>
              Jelaskan masalah atau saran untuk halaman ini.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Kategori</Label>
              <Select
                value={category}
                onValueChange={(value) => {
                  if (value) setCategory(value);
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="BUG">Bug / error</SelectItem>
                  <SelectItem value="CONTENT">Konten</SelectItem>
                  <SelectItem value="FEATURE">Permintaan fitur</SelectItem>
                  <SelectItem value="OTHER">Lainnya</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="report-description">Deskripsi</Label>
              <Textarea
                id="report-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Tulis detail report..."
                className="min-h-28"
              />
            </div>
            <p
              className="truncate text-xs text-muted-foreground"
              title={pageUrl}
            >
              Halaman: {pageUrl}
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <Button onClick={submit} disabled={submitting}>
              {submitting ? "Mengirim..." : "Kirim report"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
