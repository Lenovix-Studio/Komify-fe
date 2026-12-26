"use client";

import { useEffect, useState } from "react";
import { ExternalLink, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { BACKEND_URL } from "@/lib/constant";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Report, categoryLabel } from "@/types/homePage";

export function ReportsTab() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchReports = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${BACKEND_URL}/reports`);
      if (!response.ok) throw new Error("Gagal memuat report");
      setReports(await response.json());
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Gagal memuat report",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const updateStatus = async (id: string, status: string) => {
    try {
      const response = await fetch(`${BACKEND_URL}/reports/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) throw new Error("Gagal memperbarui status");
      setReports((items) =>
        items.map((item) =>
          item.id === id
            ? { ...item, status: status as Report["status"] }
            : item,
        ),
      );
      toast.success("Status report diperbarui");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Gagal memperbarui status",
      );
    }
  };

  const remove = async (id: string) => {
    try {
      const response = await fetch(`${BACKEND_URL}/reports/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Gagal menghapus report");
      setReports((items) => items.filter((item) => item.id !== id));
      toast.success("Report dihapus");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Gagal menghapus report",
      );
    }
  };

  return (
    <Card className="overflow-hidden rounded-2xl">
      <CardHeader className="flex-row items-center justify-between">
        <div>
          <CardTitle>Reports</CardTitle>
          <CardDescription>Masukan dan laporan dari pengguna</CardDescription>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={fetchReports}
          disabled={loading}
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
        </Button>
      </CardHeader>
      <CardContent>
        {loading ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            Memuat reports...
          </p>
        ) : reports.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            Belum ada report.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tanggal</TableHead>
                <TableHead>Kategori</TableHead>
                <TableHead>Deskripsi</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reports.map((report) => (
                <TableRow key={report.id}>
                  <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                    {new Date(report.created_at).toLocaleString("id-ID")}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {categoryLabel[report.category] ?? report.category}
                    </Badge>
                  </TableCell>
                  <TableCell className="max-w-md">
                    <p className="line-clamp-2">{report.description}</p>
                    {report.page_url && (
                      <a
                        href={report.page_url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-xs text-primary hover:underline"
                      >
                        Buka halaman <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </TableCell>
                  <TableCell>
                    <Select
                      value={report.status}
                      onValueChange={(status) => {
                        if (status) updateStatus(report.id, status);
                      }}
                    >
                      <SelectTrigger className="w-36">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="OPEN">Open</SelectItem>
                        <SelectItem value="IN_PROGRESS">Diproses</SelectItem>
                        <SelectItem value="RESOLVED">Selesai</SelectItem>
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="text-destructive"
                      onClick={() => remove(report.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
