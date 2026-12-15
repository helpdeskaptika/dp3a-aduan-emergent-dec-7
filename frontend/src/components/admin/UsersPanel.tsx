import { useAuth } from "@/components/auth/LocalAuthProvider";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { apiErrorMessage, apiGet, apiPatch } from "@/lib/api";
import type { UserEntry, UsersResponse } from "@/lib/types";

export const ROLE_LABELS: Record<string, string> = {
  superadmin: "Superadmin",
  admin: "Admin",
  petugas: "Petugas",
};

const ROLE_HINTS: Record<string, string> = {
  superadmin: "Semua menu: konten, berita, statistik, pengguna, log",
  admin: "Kelola pengaduan & unduh laporan",
  petugas: "Belum punya akses data",
};

export default function UsersPanel() {
  const { getToken } = useAuth();
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["users"],
    queryFn: async () => apiGet<UsersResponse>("/users", await getToken()),
    retry: false,
  });
  const mutation = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: string }) => apiPatch<UserEntry>(`/users/${userId}/role`, { role }, await getToken()),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["users"] });
      toast.success("Peran diperbarui");
    },
    onError: (err) => toast.error(apiErrorMessage(err, "Gagal mengubah peran")),
  });
  const data = q.isError ? null : q.data;

  return (
    <div className="space-y-3" data-testid="admin-users-panel">
      <p className="text-sm text-muted-foreground">
        Petugas baru mendaftar sendiri di halaman /sign-up, lalu naikkan perannya di sini. Minimal harus ada satu superadmin.
      </p>
      <div className="rounded-2xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Email</TableHead>
              <TableHead>Peran</TableHead>
              <TableHead>Akses</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {!data && (
              <TableRow>
                <TableCell colSpan={3} className="py-8 text-center text-muted-foreground">{q.isError ? "Gagal memuat pengguna." : "Memuat…"}</TableCell>
              </TableRow>
            )}
            {data?.users.map((u) => (
              <TableRow key={u.user_id} data-testid={`admin-user-row-${u.user_id}`}>
                <TableCell>{u.email ?? u.user_id}</TableCell>
                <TableCell>
                  <Select value={u.role} onValueChange={(v: string) => mutation.mutate({ userId: u.user_id, role: v })}>
                    <SelectTrigger className="w-40" data-testid={`admin-user-role-select-${u.user_id}`}>
                      <SelectValue>{(v) => ROLE_LABELS[String(v)] ?? String(v)}</SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {data.roles.map((r) => (
                        <SelectItem key={r} value={r}>{ROLE_LABELS[r] ?? r}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">{ROLE_HINTS[u.role] ?? ""}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
