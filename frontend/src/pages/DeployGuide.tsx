import { Server } from "lucide-react";
import PageHeader from "@/components/site/PageHeader";
import { useLang } from "@/lib/i18n";

interface Step {
  title: string;
  body: string;
  code?: string;
}

const VPS_STEPS: Step[] = [
  {
    title: "1. Siapkan server Ubuntu 22.04/24.04",
    body: "Minimal 2 vCPU dan 4 GB RAM. Instal Git dan Docker Engine dengan Docker Compose Plugin.",
    code: "sudo apt update\nsudo apt install -y git docker.io docker-compose-plugin\nsudo systemctl enable --now docker",
  },
  {
    title: "2. Ambil kode & isi konfigurasi",
    body: "Clone repository, salin environment, lalu isi secret admin dan domain produksi.",
    code: "git clone https://github.com/<akun>/dp3a-dompu.git /opt/dp3a\ncd /opt/dp3a\ncp env.example .env\nnano .env",
  },
  {
    title: "3. Jalankan aplikasi",
    body: "MongoDB, FastAPI, frontend, dan penyimpanan gambar lokal dijalankan oleh Docker Compose.",
    code: "docker compose up -d --build\ndocker compose ps",
  },
  {
    title: "4. Hubungkan domain",
    body: "Arahkan DNS domain ke IP server, lalu gunakan reverse proxy seperti Nginx atau Caddy untuk HTTPS.",
    code: "aduan.domain.go.id {\n  reverse_proxy 127.0.0.1:3000\n}",
  },
  {
    title: "5. Backup database & file",
    body: "Data aplikasi berada di volume MongoDB, sedangkan gambar berada di volume uploads_data. Keduanya harus masuk jadwal backup server.",
    code: "docker compose exec mongo mongodump --archive=/tmp/backup.archive\ndocker compose cp mongo:/tmp/backup.archive ./backup.archive",
  },
  {
    title: "6. Login admin",
    body: "ADMIN_EMAIL dan ADMIN_PASSWORD pada .env menjadi akun superadmin awal. Ganti password bawaan sebelum server dibuka ke publik.",
  },
];

function StepList({ steps, prefix }: { steps: Step[]; prefix: string }) {
  return (
    <ol className="space-y-5">
      {steps.map((s, i) => (
        <li key={s.title} className="rounded-2xl border bg-card p-6" data-testid={`${prefix}-step-${i + 1}`}>
          <h3 className="font-bold">{s.title}</h3>
          <p className="mt-2 leading-relaxed text-muted-foreground">{s.body}</p>
          {s.code && (
            <pre className="mt-4 overflow-x-auto rounded-xl bg-[#082F2C] p-4 text-xs leading-relaxed text-teal-50">
              <code>{s.code}</code>
            </pre>
          )}
        </li>
      ))}
    </ol>
  );
}

export default function DeployGuide() {
  const { tx } = useLang();
  return (
    <div data-testid="deploy-guide-page">
      <PageHeader
        testId="deploy-header"
        overline={tx({ id: "Panduan Deploy", en: "Deployment Guide" })}
        title={tx({ id: "Cara menayangkan website DP3A Dompu", en: "How to publish the DP3A Dompu website" })}
        subtitle={tx({ id: "Jalankan aplikasi secara mandiri di server atau VPS milik Pemda.", en: "Run the application independently on a government-owned server or VPS." })}
      />
      <section className="mx-auto max-w-4xl px-4 py-12">
        <div className="mb-6 flex items-center gap-2 text-sm font-semibold text-muted-foreground">
          <Server className="size-4" /> {tx({ id: "VPS / Server Sendiri", en: "Own VPS / Server" })}
        </div>
        <StepList steps={VPS_STEPS} prefix="deploy-vps" />
      </section>
    </div>
  );
}
