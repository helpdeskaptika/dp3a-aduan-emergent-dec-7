import { HeartHandshake } from "lucide-react";
import { cn } from "@/lib/utils";

// The office logo set by superadmin (Konten Halaman → Logo & Identitas), or the default mark.
export default function SiteLogo({ logoUrl, className, testId }: { logoUrl: string; className?: string; testId: string }) {
  if (logoUrl) {
    return (
      <span className={cn("flex size-10 items-center justify-center overflow-hidden rounded-xl bg-white shadow-sm", className)}>
        <img src={logoUrl} alt="Logo" className="size-full object-contain p-0.5" data-testid={testId} />
      </span>
    );
  }
  return (
    <span className={cn("flex size-10 items-center justify-center rounded-xl bg-teal-900 text-amber-400 shadow-sm", className)} data-testid={testId}>
      <HeartHandshake className="size-5" />
    </span>
  );
}
