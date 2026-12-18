require("dotenv").config({ path: require("path").resolve(__dirname, "..", ".env") });
const { MongoClient } = require("mongodb");
const crypto = require("crypto");

const id = () => crypto.randomUUID();
const now = () => new Date();
const DB_NAME = process.env.DB_NAME || "dp3a_dompu";
const MONGO_URL = process.env.MONGO_URL;

if (!MONGO_URL || MONGO_URL.includes("127.0.0.1") || MONGO_URL.includes("localhost")) {
  console.error("MONGO_URL harus menunjuk ke MongoDB Atlas sebelum seed demo dijalankan.");
  process.exit(1);
}

const content = {
  key: "main",
  branding: { logo_url: "", name: "DP3A KABUPATEN DOMPU", tagline: { id: "Nusa Tenggara Barat", en: "West Nusa Tenggara" } },
  hero: {
    title: { id: "Ruang Aman untuk Perempuan & Anak Dompu", en: "A Safe Space for Women & Children in Dompu" },
    subtitle: { id: "Laporkan kekerasan dengan aman. Anda dapat melapor secara anonim dan memantau nomor tiket.", en: "Report violence safely. You can report anonymously and track your ticket." },
  },
  about: { vision: { id: "Terwujudnya Perempuan Berdaya dan Anak Terlindungi menuju Dompu Maju.", en: "Empowered Women and Protected Children toward a Progressive Dompu." }, missions: [], structure: [], legal: [] },
  services: [
    { icon: "siren", title: { id: "Penanganan Pengaduan", en: "Complaint Handling" }, desc: { id: "Penerimaan laporan dan verifikasi cepat.", en: "Report intake and rapid verification." } },
    { icon: "heart-handshake", title: { id: "Konseling Psikologis", en: "Psychological Counselling" }, desc: { id: "Pendampingan psikologis yang rahasia.", en: "Confidential psychological support." } },
  ],
  contact: { sapa: "129", wa: "+62 852-3888-129", email: "dp3a@dompukab.go.id", address: { id: "Kabupaten Dompu, NTB", en: "Dompu Regency, West Nusa Tenggara" }, hours: { id: "Senin–Jumat, 08.00–15.00 WITA", en: "Monday–Friday, 08:00–15:00 WITA" } },
  updated_at: now(),
};

const news = [
  { id: id(), title_id: "Layanan Pengaduan DP3A Dompu", title_en: "DP3A Dompu Complaint Service", slug: "layanan-pengaduan-dp3a-dompu", summary_id: "Informasi layanan pengaduan untuk perempuan dan anak.", summary_en: "Complaint service information for women and children.", content_id: "Layanan pengaduan DP3A Kabupaten Dompu menerima laporan kekerasan, diskriminasi, dan eksploitasi secara aman.", content_en: "The DP3A Dompu complaint service receives reports of violence, discrimination, and exploitation safely.", category: "Edukasi", image_url: "", author: "Humas DP3A Kab. Dompu", read_time_minutes: 3, created_at: now(), is_deleted: false },
  { id: id(), title_id: "Pencegahan Kekerasan terhadap Anak", title_en: "Preventing Violence against Children", slug: "pencegahan-kekerasan-terhadap-anak", summary_id: "Kenali tanda dan jalur pelaporan kekerasan terhadap anak.", summary_en: "Learn the signs and reporting channels for violence against children.", content_id: "Masyarakat dapat melapor kepada layanan resmi apabila mengetahui adanya kekerasan terhadap anak.", content_en: "The community can report to official services when they learn about violence against children.", category: "Sosialisasi", image_url: "", author: "Humas DP3A Kab. Dompu", read_time_minutes: 4, created_at: new Date(Date.now() - 86400000), is_deleted: false },
];

const complaints = [
  { id: id(), ticket_number: `DPU-${new Date().getUTCFullYear()}-DEMO1`, is_anonymous: false, reporter_name: "Siti Demo", reporter_phone: "0800000000", reporter_email: "demo@example.com", victim_category: "Perempuan Dewasa", category: "KDRT", kecamatan: "Woja", incident_date: "2026-01-15", chronology: "Data contoh untuk menguji alur pengaduan dan dashboard petugas.", evidence_links: [], needs_emergency_shelter: true, needs_psychological_aid: true, needs_legal_aid: false, status: "Diverifikasi", priority: "Tinggi", officer_notes: "Data demo, bukan laporan nyata.", history_logs: [{ timestamp: now(), status: "Baru", updated_by: "Sistem", note: "Data demo." }, { timestamp: now(), status: "Diverifikasi", updated_by: "Petugas UPTD PPA", note: "Data demo." }], created_at: new Date(Date.now() - 172800000), updated_at: now() },
  { id: id(), ticket_number: `DPU-${new Date().getUTCFullYear()}-DEMO2`, is_anonymous: true, reporter_name: null, reporter_phone: null, reporter_email: null, victim_category: "Anak Perempuan", category: "Perlindungan Anak", kecamatan: "Dompu", incident_date: "2026-02-03", chronology: "Data contoh anonim untuk menguji pelacakan tiket oleh masyarakat.", evidence_links: [], needs_emergency_shelter: false, needs_psychological_aid: true, needs_legal_aid: true, status: "Dalam Proses", priority: "Sedang", officer_notes: "Data demo, bukan laporan nyata.", history_logs: [{ timestamp: now(), status: "Baru", updated_by: "Sistem", note: "Data demo." }], created_at: new Date(Date.now() - 86400000), updated_at: now() },
];

const stats = [{ id: id(), year: new Date().getUTCFullYear(), source: "manual", total_cases: 2, resolved_cases: 0, by_category: { KDRT: 1, "Perlindungan Anak": 1 }, by_kecamatan: { Woja: 1, Dompu: 1 }, updated_at: now() }];

async function insertIfEmpty(db, name, rows) {
  const collection = db.collection(name);
  if (await collection.countDocuments() > 0) return `skip ${name}`;
  await collection.insertMany(rows);
  return `inserted ${rows.length} ${name}`;
}

async function main() {
  const client = new MongoClient(MONGO_URL);
  await client.connect();
  const db = client.db(DB_NAME);
  const collections = ["status_checks", "users", "complaints", "news", "case_statistics", "site_content", "files", "audit_logs", "tracking_logs", "submission_logs"];
  const existing = new Set((await db.listCollections({}, { nameOnly: true }).toArray()).map((x) => x.name));
  for (const name of collections) if (!existing.has(name)) await db.createCollection(name);
  const messages = [];
  messages.push(await insertIfEmpty(db, "site_content", [content]));
  messages.push(await insertIfEmpty(db, "news", news));
  messages.push(await insertIfEmpty(db, "complaints", complaints));
  messages.push(await insertIfEmpty(db, "case_statistics", stats));
  console.log(messages.join("\n"));
  console.log("Demo seed selesai. Semua baris demo bertanda data demo.");
  await client.close();
}

main().catch((error) => { console.error(error); process.exit(1); });
