import { Badge } from "@/components/ui/badge";
import { STATUS_LABELS, useLang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<string, string> = {
  Baru: "border-amber-200 bg-amber-100 text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300",
  Diverifikasi: "border-sky-200 bg-sky-100 text-sky-800 dark:border-sky-900 dark:bg-sky-950 dark:text-sky-300",
  "Dalam Proses": "border-teal-200 bg-teal-100 text-teal-800 dark:border-teal-900 dark:bg-teal-950 dark:text-teal-300",
  Selesai: "border-emerald-200 bg-emerald-100 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300",
  Ditolak: "border-red-200 bg-red-100 text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300",
};

export function statusTestId(status: string): string {
  return `status-badge-${status.toLowerCase().replace(/[^a-z]+/g, "-")}`;
}

export default function StatusBadge({ status, className }: { status: string; className?: string }) {
  const { tx } = useLang();
  const label = STATUS_LABELS[status] ?? { id: status, en: status };
  return (
    <Badge
      variant="outline"
      data-testid={statusTestId(status)}
      className={cn("font-semibold", STATUS_STYLES[status] ?? "", className)}
    >
      {tx(label)}
    </Badge>
  );
}
