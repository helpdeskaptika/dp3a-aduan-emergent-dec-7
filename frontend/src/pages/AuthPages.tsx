import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { useAuth } from "@/components/auth/LocalAuthProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiErrorMessage, apiPost } from "@/lib/api";
import { useLang } from "@/lib/i18n";

function AuthShell({ children }: { children: React.ReactNode }) {
  const { tx } = useLang();
  return (
    <section className="mx-auto flex max-w-7xl flex-col items-center gap-6 px-4 py-14" data-testid="auth-page">
      <div className="text-center">
        <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-teal-900 text-amber-400">
          <ShieldCheck className="size-6" />
        </span>
        <h1 className="mt-4 text-2xl font-bold">{tx({ id: "Portal Petugas DP3A", en: "DP3A Officer Portal" })}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {tx({ id: "Khusus petugas berwenang. Masyarakat tidak perlu login untuk melapor.", en: "Authorised officers only. The public does not need to log in to report." })}
        </p>
      </div>
      <div className="flex w-full items-center justify-center">{children}</div>
    </section>
  );
}

function AuthForm({ mode }: { mode: "login" | "register" }) {
  const navigate = useNavigate();
  const { refresh } = useAuth();
  const { tx } = useLang();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setPending(true);
    try {
      await apiPost(`/auth/${mode}`, { email, password });
      await refresh();
      navigate("/admin", { replace: true });
    } catch (err) {
      setError(apiErrorMessage(err, mode === "login" ? "Email atau password salah" : "Pendaftaran gagal"));
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-2xl border bg-card p-6 shadow-sm">
      <div className="space-y-1.5">
        <Label htmlFor="auth-email">Email</Label>
        <Input id="auth-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="auth-password">Password</Label>
        <Input id="auth-password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} />
      </div>
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
      <Button type="submit" className="w-full bg-orange-600 text-white hover:bg-orange-700" disabled={pending}>
        {pending ? "Memproses…" : mode === "login" ? "Masuk" : "Daftar"}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        {mode === "login" ? tx({ id: "Belum punya akun?", en: "Need an account?" }) : tx({ id: "Sudah punya akun?", en: "Already have an account?" })}{" "}
        <Link className="font-semibold text-teal-700 underline dark:text-teal-300" to={mode === "login" ? "/sign-up" : "/sign-in"}>
          {mode === "login" ? "Daftar" : "Masuk"}
        </Link>
      </p>
    </form>
  );
}

export function SignInPage() {
  return <AuthShell><AuthForm mode="login" /></AuthShell>;
}

export function SignUpPage() {
  return <AuthShell><AuthForm mode="register" /></AuthShell>;
}
