import { Cloud, Server } from "lucide-react";
import PageHeader from "@/components/site/PageHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLang } from "@/lib/i18n";

interface Step {
  title: string;
  body: string;
  code?: string;
}

const EMERGENT_STEPS: Step[] = [
  { title: "1. Klik tombol “Deploy” di Emergent", body: "Di pojok kanan atas editor Emergent, tekan tombol Deploy lalu konfirmasi. Proses build memakan waktu ±10–15 menit." },
  { title: "2. Dapatkan URL produksi", body: "Setelah selesai, Anda mendapatkan URL publik (…emergent.host). Database, login admin, dan HTTPS sudah otomatis tersedia." },
  { title: "3. Hubungkan domain resmi (opsional)", body: "Masuk ke menu Deployments → Custom Domain, masukkan misalnya dp3a.dompukab.go.id, lalu tambahkan record DNS (A/CNAME) yang ditampilkan ke pengelola DNS Diskominfo Kab. Dompu." },
  { title: "4. Atur admin produksi", body: "Buka Manage → Secrets → ADMIN_EMAIL → Live, isi email resmi kepala/petugas, lalu deploy ulang. Petugas tersebut cukup daftar di /sign-up menggunakan email itu." },
];

const VPS_STEPS: Step[] = [
  {
    title: "1. Siapkan server Ubuntu 22.04/24.04",
    body: "Minimal 2 vCPU, 2 GB RAM. Instal paket dasar, Node.js 20+, Yarn, Python 3.11, dan Nginx.",
    code: "sudo apt update && sudo apt install -y git nginx python3.11 python3.11-venv\ncurl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -\nsudo apt install -y nodejs && sudo npm i -g yarn",
  },
  {
    title: "2. Instal MongoDB",
    body: "Gunakan MongoDB Community 7 atau MongoDB Atlas (cloud). Untuk Atlas, cukup salin connection string-nya.",
    code: "# ikuti panduan resmi: https://www.mongodb.com/docs/manual/installation/\nsudo systemctl enable --now mongod",
  },
  {
    title: "3. Ambil kode & isi konfigurasi",
    body: "Unduh kode dari Emergent (Save to GitHub), lalu salin konfigurasi environment. Login petugas dan data aplikasi disimpan langsung di MongoDB.",
    code: "git clone https://github.com/<akun>/dp3a-dompu.git /opt/dp3a && cd /opt/dp3a\ncp .env.example .env\n# edit .env: AUTH_SECRET_KEY, ADMIN_EMAIL, dan ADMIN_PASSWORD",
  },
  {
    title: "4. Jalankan backend (FastAPI)",
    body: "Buat virtualenv, instal dependensi, isi data awal, lalu jalankan dengan systemd.",
    code: "cd /opt/dp3a/backend && python3.11 -m venv .venv && . .venv/bin/activate\npip install -r requirements.txt && python seed.py\n\n# /etc/systemd/system/dp3a-api.service\n[Service]\nWorkingDirectory=/opt/dp3a/backend\nExecStart=/opt/dp3a/backend/.venv/bin/uvicorn server:app --host 127.0.0.1 --port 8001\nRestart=always\n[Install]\nWantedBy=multi-user.target\n\nsudo systemctl enable --now dp3a-api",
  },
  {
    title: "5. Build frontend (React)",
    body: "Hasil build statis berada di frontend/dist dan akan disajikan oleh Nginx.",
    code: "cd /opt/dp3a/frontend && yarn install && yarn build",
  },
  {
    title: "6. Konfigurasi Nginx",
    body: "Sajikan frontend dan teruskan /api ke backend pada satu domain.",
    code: "server {\n  server_name dp3a.dompukab.go.id;\n  root /opt/dp3a/frontend/dist;\n  location /api/ { proxy_pass http://127.0.0.1:8001; proxy_set_header Host $host; proxy_set_header X-Forwarded-For $remote_addr; }\n  location / { try_files $uri /index.html; }\n}\n\nsudo ln -s /etc/nginx/sites-available/dp3a /etc/nginx/sites-enabled/ && sudo nginx -t && sudo systemctl reload nginx",
  },
  {
    title: "7. Aktifkan HTTPS (SSL gratis)",
    body: "Arahkan DNS domain ke IP server, lalu pasang sertifikat Let's Encrypt.",
    code: "sudo apt install -y certbot python3-certbot-nginx\nsudo certbot --nginx -d dp3a.dompukab.go.id",
  },
  {
    title: "8. Login admin & akun petugas",
    body: "Akun petugas dibuat melalui /sign-up dan disimpan di MongoDB. ADMIN_EMAIL/ADMIN_PASSWORD pada .env menjadi akun superadmin awal; akun baru lainnya menunggu kenaikan peran dari superadmin.",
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
        subtitle={tx({ id: "Dua pilihan: cara tercepat lewat Emergent (sekali klik), atau mandiri di server/VPS milik Pemda.", en: "Two options: the fastest one-click way via Emergent, or self-hosting on a regional government server/VPS." })}
      />
      <section className="mx-auto max-w-4xl px-4 py-12">
        <Tabs defaultValue="emergent">
          <TabsList className="mb-6">
            <TabsTrigger value="emergent" data-testid="deploy-tab-emergent">
              <Cloud className="size-4" /> {tx({ id: "Emergent (disarankan)", en: "Emergent (recommended)" })}
            </TabsTrigger>
            <TabsTrigger value="vps" data-testid="deploy-tab-vps">
              <Server className="size-4" /> {tx({ id: "VPS / Server Sendiri", en: "Own VPS / Server" })}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="emergent">
            <StepList steps={EMERGENT_STEPS} prefix="deploy-emergent" />
          </TabsContent>
          <TabsContent value="vps">
            <StepList steps={VPS_STEPS} prefix="deploy-vps" />
          </TabsContent>
        </Tabs>
      </section>
    </div>
  );
}
