const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const multer = require("multer");
const { MongoClient } = require("mongodb");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "..", ".env") });

const app = express();
const PORT = Number(process.env.PORT || 8001);
const SECRET = process.env.AUTH_SECRET_KEY || "dp3a-development-secret-change-me";
const SESSION_DAYS = Number(process.env.AUTH_SESSION_DAYS || 7);
const COOKIE_SECURE = String(process.env.COOKIE_SECURE || "false").toLowerCase() === "true";
const AUTH_COOKIE = "dp3a_session";
const ROLES = ["superadmin", "admin", "petugas"];
const PERMISSIONS = {
  superadmin: ["dashboard:read", "complaints:read", "complaints:update", "reports:export", "content:manage", "news:manage", "stats:manage", "uploads:create", "users:manage", "audit:read"],
  admin: ["dashboard:read", "complaints:read", "complaints:update", "reports:export"],
  petugas: [],
};
const RANK = { superadmin: 3, admin: 2, petugas: 1 };
const CATEGORIES = ["KDRT", "Kekerasan Seksual", "Perlindungan Anak", "Trafficking/TPPO", "Penelantaran & Eksploitasi", "Diskriminasi", "Lainnya"];
const KECAMATAN = ["Dompu", "Woja", "Hu'u", "Kempo", "Kilo", "Manggelewa", "Pajo", "Pekat"];
const STATUSES = ["Baru", "Diverifikasi", "Dalam Proses", "Selesai", "Ditolak"];
const PRIORITIES = ["Tinggi", "Sedang", "Rendah"];
const VICTIMS = ["Perempuan Dewasa", "Anak Laki-laki", "Anak Perempuan", "Lainnya"];
const NEWS_CATEGORIES = ["Edukasi", "Kegiatan", "Regulasi", "Sosialisasi"];
const SERVICE_ICONS = ["siren", "heart-handshake", "scale", "shield-check", "home", "sprout", "phone", "users", "book-open", "stethoscope", "baby", "graduation-cap"];

const mongo = new MongoClient(process.env.MONGO_URL || "mongodb://127.0.0.1:27017");
let db;
const now = () => new Date();
const id = () => crypto.randomUUID();
const detail = (message) => ({ detail: message });
const asyncRoute = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const adminEmails = () => new Set(String(process.env.ADMIN_EMAIL || "").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean));
const publicUser = (u) => ({ user_id: u.user_id, email: u.email || null, role: u.role || "petugas" });

const allowedOrigins = (process.env.CORS_ORIGINS || "*").split(",").map((x) => x.trim()).filter(Boolean);
app.use(cors({
  origin: (origin, callback) => callback(null, !origin || allowedOrigins.includes("*") || allowedOrigins.includes(origin)),
  credentials: !allowedOrigins.includes("*"),
}));
app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());

function tokenFrom(req) {
  const header = req.get("authorization") || "";
  return header.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : req.cookies[AUTH_COOKIE];
}
async function member(req, optional = false) {
  const token = tokenFrom(req);
  if (!token) { if (optional) return null; throw Object.assign(new Error("Not signed in"), { status: 401 }); }
  let claims;
  try { claims = jwt.verify(token, SECRET); } catch { throw Object.assign(new Error("Invalid or expired session"), { status: 401 }); }
  const user = await db.collection("users").findOne({ user_id: claims.sub }, { projection: { password_hash: 0 } });
  if (!user) { if (optional) return null; throw Object.assign(new Error("Not signed in"), { status: 401 }); }
  const role = ROLES.includes(user.role) ? user.role : (adminEmails().has(String(user.email || "").toLowerCase()) ? "superadmin" : "petugas");
  if (user.role !== role) await db.collection("users").updateOne({ user_id: user.user_id }, { $set: { role, env: "local" } });
  return { ...user, role, env: "local" };
}
const requirePermission = (permission) => asyncRoute(async (req, res, next) => {
  const user = await member(req);
  if (!PERMISSIONS[user.role].includes(permission)) return res.status(403).json(detail("Not allowed"));
  req.user = user;
  next();
});
function setSession(res, user) {
  const token = jwt.sign({ sub: user.user_id, email: user.email }, SECRET, { expiresIn: `${SESSION_DAYS}d` });
  res.cookie(AUTH_COOKIE, token, { maxAge: SESSION_DAYS * 86400000, httpOnly: true, secure: COOKIE_SECURE, sameSite: "lax", path: "/" });
}
async function audit(user, action, target_type, target_id, summary = "") {
  await db.collection("audit_logs").insertOne({ id: id(), ts: now(), user_id: user.user_id, email: user.email || null, role: user.role, action, target_type, target_id, summary: String(summary).slice(0, 500) });
}
function validateComplaint(b) {
  if (!CATEGORIES.includes(b.category)) return "Kategori pengaduan tidak valid";
  if (!KECAMATAN.includes(b.kecamatan)) return "Kecamatan tidak valid";
  if (!VICTIMS.includes(b.victim_category || "Lainnya")) return "Kategori korban tidak valid";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(b.incident_date || "")) return "Tanggal kejadian tidak valid";
  if (String(b.chronology || "").trim().length < 20) return "Kronologi minimal 20 karakter";
  if (String(b.chronology).length > 5000) return "Kronologi maksimal 5000 karakter";
  if (!b.is_anonymous && !String(b.reporter_name || "").trim()) return "Nama pelapor wajib diisi untuk laporan beridentitas";
  const links = Array.isArray(b.evidence_links) ? b.evidence_links.filter(Boolean).map(String) : [];
  if (links.length > 5 || links.some((x) => x.length > 500 || !/^https?:\/\//i.test(x))) return "Tautan bukti harus diawali http:// atau https:// (maks. 500 karakter)";
  return null;
}
function publicComplaint(c) { return { ticket_number: c.ticket_number, category: c.category, kecamatan: c.kecamatan, incident_date: c.incident_date, status: c.status, priority: c.priority, officer_notes: c.officer_notes || "", history_logs: c.history_logs || [], created_at: c.created_at, updated_at: c.updated_at }; }
function clientIp(req) { return (req.headers["x-forwarded-for"] || req.ip || "unknown").toString().split(",")[0].trim().slice(0, 64); }
async function rateLimit(collection, ip, windowMs, max, message, extra = {}) {
  const since = new Date(Date.now() - windowMs);
  const count = await db.collection(collection).countDocuments({ ip, ts: { $gte: since }, ...extra });
  if (count >= max) throw Object.assign(new Error(message), { status: 429 });
}
function ticket() { const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; const part = () => Array.from({ length: 5 }, () => alphabet[crypto.randomInt(alphabet.length)]).join(""); return `DPU-${new Date().getUTCFullYear()}-${part()}-${part()}`; }
function slugify(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80) || "artikel"; }
async function uniqueSlug(base) { let s = base, n = 2; while (await db.collection("news").findOne({ slug: s })) s = `${base}-${n++}`; return s; }
function fillEnglish(b) { return { ...b, title_en: b.title_en?.trim() || b.title_id, summary_en: b.summary_en?.trim() || b.summary_id, content_en: b.content_en?.trim() || b.content_id }; }

// Authentication
app.post("/api/auth/register", asyncRoute(async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase(); const password = String(req.body.password || "");
  if (!/^\S+@\S+\.\S+$/.test(email) || password.length < 8 || password.length > 128) return res.status(422).json(detail("Email atau password tidak valid"));
  if (await db.collection("users").findOne({ email })) return res.status(409).json(detail("Email sudah terdaftar"));
  const user = { user_id: id(), email, password_hash: await bcrypt.hash(password, 12), role: adminEmails().has(email) ? "superadmin" : "petugas", env: "local", created_at: now() };
  await db.collection("users").insertOne(user); setSession(res, user); res.json({ authenticated: true, user: publicUser(user) });
}));
app.post("/api/auth/login", asyncRoute(async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase(); const user = await db.collection("users").findOne({ email });
  if (!user || !(await bcrypt.compare(String(req.body.password || ""), user.password_hash || ""))) return res.status(401).json(detail("Email atau password salah"));
  setSession(res, user); res.json({ authenticated: true, user: publicUser(user) });
}));
app.post("/api/auth/logout", (req, res) => { res.clearCookie(AUTH_COOKIE, { path: "/" }); res.json({ authenticated: false }); });
app.get("/api/auth/session", asyncRoute(async (req, res) => { const u = await member(req, true); res.json(u ? { authenticated: true, user: publicUser(u) } : { authenticated: false, user: null }); }));

// Public complaints and tracking
app.post("/api/complaints", asyncRoute(async (req, res) => {
  const error = validateComplaint(req.body); if (error) return res.status(422).json(detail(error)); const ip = clientIp(req);
  await rateLimit("submission_logs", ip, 3600000, 10, "Terlalu banyak pengaduan dari perangkat ini. Coba lagi dalam 1 jam atau hubungi SAPA 129.");
  const t = ticket(); const stamp = now(); const c = { ...req.body, id: id(), ticket_number: t, reporter_name: req.body.is_anonymous ? null : req.body.reporter_name, reporter_phone: req.body.is_anonymous ? null : req.body.reporter_phone, reporter_email: req.body.is_anonymous ? null : req.body.reporter_email, victim_category: req.body.victim_category || "Lainnya", status: "Baru", priority: "Sedang", officer_notes: "", history_logs: [{ timestamp: stamp, status: "Baru", updated_by: "Sistem", note: "Laporan diterima sistem. Menunggu verifikasi petugas UPTD PPA (maks. 1x24 jam)." }], created_at: stamp, updated_at: stamp };
  await db.collection("complaints").insertOne(c); await db.collection("submission_logs").insertOne({ ip, ticket: t, ts: stamp }); res.status(201).json(publicComplaint(c));
}));
app.get("/api/complaints/track/:ticket_number", asyncRoute(async (req, res) => {
  const ip = clientIp(req); await rateLimit("tracking_logs", ip, 600000, 20, "Terlalu banyak percobaan pelacakan. Coba lagi dalam 10 menit."); const t = String(req.params.ticket_number).trim().toUpperCase().slice(0, 40); const c = await db.collection("complaints").findOne({ ticket_number: t }); await db.collection("tracking_logs").insertOne({ ip, ticket: t, found: !!c, ts: now() }); if (!c) return res.status(404).json(detail("Nomor tiket tidak ditemukan")); res.json(publicComplaint(c));
}));
app.get("/api/complaints", requirePermission("complaints:read"), asyncRoute(async (req, res) => { const q = {}; for (const k of ["status", "category", "kecamatan"]) if (req.query[k]) q[k] = req.query[k]; if (req.query.q) { const rx = new RegExp(String(req.query.q).slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"); q.$or = [{ ticket_number: rx }, { chronology: rx }, { reporter_name: rx }]; } res.json(await db.collection("complaints").find(q, { projection: { _id: 0 } }).sort({ created_at: -1 }).limit(1000).toArray()); }));
app.get("/api/complaints/:id", requirePermission("complaints:read"), asyncRoute(async (req, res) => { const c = await db.collection("complaints").findOne({ id: req.params.id }, { projection: { _id: 0 } }); if (!c) return res.status(404).json(detail("Pengaduan tidak ditemukan")); res.json(c); }));
app.patch("/api/complaints/:id", requirePermission("complaints:update"), asyncRoute(async (req, res) => { const c = await db.collection("complaints").findOne({ id: req.params.id }); if (!c) return res.status(404).json(detail("Pengaduan tidak ditemukan")); const b = req.body; if (b.status && !STATUSES.includes(b.status)) return res.status(422).json(detail("Status tidak valid")); if (b.priority && !PRIORITIES.includes(b.priority)) return res.status(422).json(detail("Prioritas tidak valid")); const set = { updated_at: now() }; if (b.priority) set.priority = b.priority; if (b.officer_notes !== undefined) { if (String(b.officer_notes).length > 3000) return res.status(422).json(detail("Catatan terlalu panjang")); set.officer_notes = b.officer_notes; } const push = b.status && b.status !== c.status ? { history_logs: { timestamp: set.updated_at, status: b.status, updated_by: "Petugas UPTD PPA", note: b.officer_notes || "" } } : null; if (b.status) set.status = b.status; await db.collection("complaints").updateOne({ id: req.params.id }, { $set: set, ...(push ? { $push: push } : {}) }); const updated = await db.collection("complaints").findOne({ id: req.params.id }, { projection: { _id: 0 } }); await audit(req.user, "complaint.update", "complaint", updated.ticket_number, "tanggapan diperbarui"); res.json(updated); }));

// News
app.get("/api/news", asyncRoute(async (req, res) => { const q = { is_deleted: { $ne: true } }; if (req.query.category) q.category = req.query.category; res.json(await db.collection("news").find(q, { projection: { _id: 0 } }).sort({ created_at: -1 }).limit(200).toArray()); }));
app.get("/api/news/:slug", asyncRoute(async (req, res) => { const n = await db.collection("news").findOne({ slug: req.params.slug, is_deleted: { $ne: true } }, { projection: { _id: 0 } }); if (!n) return res.status(404).json(detail("Artikel tidak ditemukan")); res.json(n); }));
app.post("/api/news", requirePermission("news:manage"), asyncRoute(async (req, res) => { const b = fillEnglish(req.body); if (!b.title_id || !b.summary_id || !b.content_id || !NEWS_CATEGORIES.includes(b.category)) return res.status(422).json(detail("Data berita tidak valid")); const n = { ...b, id: id(), slug: await uniqueSlug(slugify(b.title_id)), created_at: now(), is_deleted: false }; await db.collection("news").insertOne(n); await audit(req.user, "news.create", "news", n.id, n.title_id); res.status(201).json(n); }));
app.put("/api/news/:id", requirePermission("news:manage"), asyncRoute(async (req, res) => { const current = await db.collection("news").findOne({ id: req.params.id, is_deleted: { $ne: true } }); if (!current) return res.status(404).json(detail("Artikel tidak ditemukan")); const b = fillEnglish(req.body); await db.collection("news").updateOne({ id: req.params.id }, { $set: { ...b, updated_at: now() } }); await audit(req.user, "news.update", "news", req.params.id, b.title_id); res.json(await db.collection("news").findOne({ id: req.params.id }, { projection: { _id: 0 } })); }));
app.delete("/api/news/:id", requirePermission("news:manage"), asyncRoute(async (req, res) => { const n = await db.collection("news").findOne({ id: req.params.id, is_deleted: { $ne: true } }); if (!n) return res.status(404).json(detail("Artikel tidak ditemukan")); await db.collection("news").updateOne({ id: req.params.id }, { $set: { is_deleted: true, deleted_at: now(), slug: `${n.slug}--deleted-${id().slice(0, 6)}` } }); await audit(req.user, "news.delete", "news", req.params.id, n.title_id); res.status(204).end(); }));

// Admin and content
app.get("/api/me", requirePermission("dashboard:read"), asyncRoute(async (req, res) => res.json({ user_id: req.user.user_id, role: req.user.role, email: req.user.email || null, permissions: PERMISSIONS[req.user.role] })));
app.get("/api/users", requirePermission("users:manage"), asyncRoute(async (req, res) => { const users = await db.collection("users").find({ env: { $in: ["local", null] } }, { projection: { _id: 0, password_hash: 0 } }).limit(1000).toArray(); res.json({ roles: ROLES.filter((r) => RANK[r] <= RANK[req.user.role]), users: users.map((u) => ({ user_id: u.user_id, role: ROLES.includes(u.role) ? u.role : "petugas", email: u.email || null, env: u.env })) }); }));
app.patch("/api/users/:user_id/role", requirePermission("users:manage"), asyncRoute(async (req, res) => { const role = req.body.role; if (!ROLES.includes(role) || RANK[role] > RANK[req.user.role]) return res.status(403).json(detail("Not allowed")); const u = await db.collection("users").findOne({ user_id: req.params.user_id, env: { $in: ["local", null] } }); if (!u) return res.status(404).json(detail("User not found")); if (u.role === "superadmin" && role !== "superadmin" && await db.collection("users").countDocuments({ role: "superadmin", env: { $in: ["local", null] } }) <= 1) return res.status(409).json(detail("Minimal harus ada satu superadmin")); await db.collection("users").updateOne({ user_id: u.user_id }, { $set: { role } }); await audit(req.user, "user.role_change", "user", u.user_id, `${u.email || u.user_id}: ${u.role} → ${role}`); res.json({ user_id: u.user_id, role, email: u.email || null, env: u.env }); }));
app.get("/api/audit", requirePermission("audit:read"), asyncRoute(async (req, res) => res.json(await db.collection("audit_logs").find({}, { projection: { _id: 0 } }).sort({ ts: -1 }).limit(Math.min(Number(req.query.limit || 200), 1000)).toArray())));
const DEFAULT_CONTENT = { branding: { logo_url: "", name: "DP3A KABUPATEN DOMPU", tagline: { id: "Nusa Tenggara Barat", en: "West Nusa Tenggara" } }, hero: { title: { id: "Ruang Aman untuk Perempuan & Anak Dompu", en: "A Safe Space for the Women & Children of Dompu" }, subtitle: { id: "Laporkan kekerasan, diskriminasi, atau eksploitasi dengan aman.", en: "Report violence, discrimination, or exploitation safely." } }, about: { vision: { id: "Terwujudnya Perempuan Berdaya dan Anak Terlindungi menuju Dompu Maju.", en: "Empowered Women and Protected Children toward a Progressive Dompu." }, missions: [], structure: [], legal: [] }, services: [], contact: { sapa: "129", wa: "", email: "", address: { id: "", en: "" }, hours: { id: "", en: "" } } };
app.get("/api/content", asyncRoute(async (req, res) => { const c = await db.collection("site_content").findOne({ key: "main" }, { projection: { _id: 0, key: 0 } }); res.json(c || DEFAULT_CONTENT); }));
app.put("/api/content", requirePermission("content:manage"), asyncRoute(async (req, res) => { const c = { ...req.body, updated_at: now() }; await db.collection("site_content").updateOne({ key: "main" }, { $set: c }, { upsert: true }); await audit(req.user, "content.update", "content", "main", "Konten halaman diperbarui"); res.json(c); }));
app.post("/api/content/reset", requirePermission("content:manage"), asyncRoute(async (req, res) => { const c = { ...DEFAULT_CONTENT, updated_at: now() }; await db.collection("site_content").updateOne({ key: "main" }, { $set: c }, { upsert: true }); await audit(req.user, "content.reset", "content", "main", "Konten dikembalikan ke bawaan"); res.json(c); }));

// Statistics
async function autoStats(year) { const start = new Date(Date.UTC(year, 0, 1)); const end = new Date(Date.UTC(year + 1, 0, 1)); const rows = await db.collection("complaints").find({ created_at: { $gte: start, $lt: end } }).toArray(); const by = (key, filter = () => true) => rows.filter(filter).reduce((o, r) => { if (r[key]) o[r[key]] = (o[r[key]] || 0) + 1; return o; }, {}); const byStatus = by("status"); const valid = rows.filter((r) => r.status !== "Ditolak"); return { year, total_cases: valid.length, resolved_cases: byStatus.Selesai || 0, by_category: valid.reduce((o, r) => { o[r.category] = (o[r.category] || 0) + 1; return o; }, {}), by_kecamatan: valid.reduce((o, r) => { o[r.kecamatan] = (o[r.kecamatan] || 0) + 1; return o; }, {}), by_status: byStatus }; }
app.get("/api/stats", asyncRoute(async (req, res) => { const rows = await db.collection("case_statistics").find().sort({ year: 1 }).limit(100).toArray(); for (const r of rows) if (r.source === "auto") Object.assign(r, await autoStats(r.year)); res.json(rows.map(({ _id, ...r }) => r)); }));
app.get("/api/stats/auto", requirePermission("dashboard:read"), asyncRoute(async (req, res) => res.json(await autoStats(Number(req.query.year || new Date().getUTCFullYear())))));
app.put("/api/stats/:year", requirePermission("stats:manage"), asyncRoute(async (req, res) => { const year = Number(req.params.year), b = req.body; if (year < 2000 || year > 2100) return res.status(422).json(detail("Tahun tidak valid")); if (b.source === "manual" && Number(b.resolved_cases) > Number(b.total_cases)) return res.status(422).json(detail("Kasus selesai tidak boleh melebihi total kasus")); const old = await db.collection("case_statistics").findOne({ year }); const row = { ...b, year, id: old?.id || id(), updated_at: now() }; await db.collection("case_statistics").updateOne({ year }, { $set: row }, { upsert: true }); await audit(req.user, "stats.upsert", "stats", String(year), `${b.source}: total ${b.total_cases}, selesai ${b.resolved_cases}`); res.json(row); }));
app.delete("/api/stats/:year", requirePermission("stats:manage"), asyncRoute(async (req, res) => { const r = await db.collection("case_statistics").deleteOne({ year: Number(req.params.year) }); if (!r.deletedCount) return res.status(404).json(detail("Data tahun tersebut tidak ditemukan")); await audit(req.user, "stats.delete", "stats", req.params.year); res.status(204).end(); }));

// Uploads
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });
const uploadRoot = path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, "uploads"));
function sniff(buf) { if (buf.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return ["jpg", "image/jpeg"]; if (buf.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))) return ["png", "image/png"]; if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") return ["webp", "image/webp"]; return null; }
app.post("/api/uploads", requirePermission("uploads:create"), upload.single("file"), asyncRoute(async (req, res) => { if (!req.file) return res.status(422).json(detail("File wajib diisi")); const kind = sniff(req.file.buffer); if (!kind) return res.status(415).json(detail("Format gambar harus JPG, PNG, atau WEBP")); const fileId = id(), relative = `dp3a-dompu/news/${fileId}.${kind[0]}`, target = path.join(uploadRoot, relative); fs.mkdirSync(path.dirname(target), { recursive: true }); fs.writeFileSync(target, req.file.buffer); await db.collection("files").insertOne({ id: fileId, storage_path: relative, original_filename: String(req.file.originalname || "").slice(0, 200), content_type: kind[1], size: req.file.size, uploaded_by: req.user.user_id, is_deleted: false, created_at: now() }); await audit(req.user, "upload.create", "file", fileId, req.file.originalname); res.status(201).json({ id: fileId, url: `/api/files/${fileId}`, content_type: kind[1], size: req.file.size }); }));
app.get("/api/files/:id", asyncRoute(async (req, res) => { const f = await db.collection("files").findOne({ id: req.params.id, is_deleted: false }); if (!f) return res.status(404).json(detail("File tidak ditemukan")); const target = path.resolve(uploadRoot, f.storage_path); if (!target.startsWith(uploadRoot) || !fs.existsSync(target)) return res.status(404).json(detail("File tidak ditemukan")); res.set({ "Cache-Control": "public, max-age=86400", "X-Content-Type-Options": "nosniff", "Content-Type": f.content_type }); res.sendFile(target); }));

// CSV reports (compatible with the existing frontend download flow).
const csvEscape = (v) => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; return `"${s.replace(/"/g, '""')}"`; };
function csvResponse(res, filename, headers, rows) { const text = "\ufeff" + [headers, ...rows].map((r) => r.map(csvEscape).join(";")).join("\r\n"); res.set({ "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${filename}"` }); res.send(text); }
app.get("/api/reports/columns", requirePermission("reports:export"), (req, res) => res.json({ columns: ["ticket_number", "created_at", "incident_date", "category", "victim_category", "kecamatan", "status", "priority", "is_anonymous", "reporter_name", "reporter_phone", "reporter_email", "needs", "chronology", "officer_notes", "updated_at"].map((key) => ({ key, label: key })), default: ["ticket_number", "created_at", "incident_date", "category", "victim_category", "kecamatan", "status", "priority", "is_anonymous"] }));
app.get("/api/reports/complaints.csv", requirePermission("reports:export"), asyncRoute(async (req, res) => { const rows = await db.collection("complaints").find({}).sort({ created_at: 1 }).limit(20000).toArray(); const keys = String(req.query.columns || "ticket_number,created_at,incident_date,category,victim_category,kecamatan,status,priority,is_anonymous").split(","); const headers = keys; csvResponse(res, "laporan-pengaduan-dp3a-dompu.csv", headers, rows.map((r) => keys.map((k) => k === "needs" ? [r.needs_emergency_shelter && "Rumah aman", r.needs_psychological_aid && "Psikologis", r.needs_legal_aid && "Hukum"].filter(Boolean).join(", ") : k === "is_anonymous" ? (r[k] ? "Ya" : "Tidak") : r[k]))); }));
app.get("/api/reports/summary.csv", requirePermission("reports:export"), asyncRoute(async (req, res) => {
  const rows = await db.collection("complaints").find({}).toArray(); const out = [];
  for (const [label, key] of [["Kategori", "category"], ["Kecamatan", "kecamatan"], ["Status", "status"]]) {
    const counts = {}; rows.forEach((r) => { const value = r[key] || "-"; counts[value] = (counts[value] || 0) + 1; }); const total = rows.length;
    for (const [value, count] of Object.entries(counts)) out.push([label, value, count, total ? `${(count / total * 100).toFixed(1).replace(".", ",")}` : "0"]);
    out.push([label, "TOTAL", total, "100"]);
  }
  await audit(req.user, "report.export", "report", "summary", ""); csvResponse(res, "rekap-pengaduan-dp3a-dompu.csv", ["Dimensi", "Nilai", "Jumlah", "Persentase (%)"], out);
}));
app.get("/api/reports/stats.csv", requirePermission("reports:export"), asyncRoute(async (req, res) => {
  const stats = await db.collection("case_statistics").find().sort({ year: 1 }).toArray(); const cats = [...new Set(stats.flatMap((s) => Object.keys(s.by_category || {})))].sort(); const kecs = [...new Set(stats.flatMap((s) => Object.keys(s.by_kecamatan || {})))].sort();
  const headers = ["Tahun", "Sumber", "Total Kasus", "Kasus Selesai", "Tingkat Penyelesaian (%)", ...cats.map((x) => `Kategori: ${x}`), ...kecs.map((x) => `Kecamatan: ${x}`)]; const out = stats.map((s) => [s.year, s.source === "auto" ? "Otomatis" : "Manual", s.total_cases, s.resolved_cases, s.total_cases ? `${(s.resolved_cases / s.total_cases * 100).toFixed(1).replace(".", ",")}` : "0", ...cats.map((x) => s.by_category?.[x] || 0), ...kecs.map((x) => s.by_kecamatan?.[x] || 0)]);
  await audit(req.user, "report.export", "report", "stats", ""); csvResponse(res, "statistik-kasus-dp3a-dompu.csv", headers, out);
}));
app.get("/api/reports/audit.csv", requirePermission("audit:read"), asyncRoute(async (req, res) => {
  const logs = await db.collection("audit_logs").find({}).sort({ ts: -1 }).limit(20000).toArray(); const out = logs.map((x) => [x.ts, x.email || x.user_id, x.role, x.action, x.target_type, x.target_id, x.summary]);
  await audit(req.user, "report.export", "report", "audit", `${out.length} baris`); csvResponse(res, "log-aktivitas-dp3a-dompu.csv", ["Waktu (WITA)", "Pengguna", "Peran", "Aksi", "Jenis Data", "ID Data", "Keterangan"], out);
}));

app.get("/api/", (req, res) => res.json({ message: "Hello World" }));

// One-domain deployment: serve the Vite build from the same Node process.
// On Plesk the public production build lives in /httpdocs/frontend/public.
// FRONTEND_DIST can override this path when a different layout is used.
const publicDir = path.resolve(process.env.FRONTEND_DIST || path.join(__dirname, "..", "frontend", "public"));
app.use(express.static(publicDir));
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api")) return next();
  const indexFile = path.join(publicDir, "index.html");
  if (!fs.existsSync(indexFile)) return next();
  res.sendFile(indexFile);
});
app.use((err, req, res, next) => { console.error(err); res.status(err.status || 500).json(detail(err.status ? err.message : "Internal server error")); });

async function start() {
  await mongo.connect(); db = mongo.db(process.env.DB_NAME || "dp3a_dompu");
  await ensureSchema();
  const email = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase(); const password = String(process.env.ADMIN_PASSWORD || "");
  if (email && password && !(await db.collection("users").findOne({ email }))) await db.collection("users").insertOne({ user_id: id(), email, password_hash: await bcrypt.hash(password, 12), role: "superadmin", env: "local", created_at: now() });
  fs.mkdirSync(uploadRoot, { recursive: true });
  app.listen(PORT, "0.0.0.0", () => console.log(`DP3A Node backend listening on ${PORT}`));
}

async function ensureSchema() {
  const names = ["status_checks", "users", "complaints", "news", "case_statistics", "site_content", "files", "audit_logs", "tracking_logs", "submission_logs"];
  const existing = new Set((await db.listCollections({}, { nameOnly: true }).toArray()).map((x) => x.name));
  for (const name of names) if (!existing.has(name)) await db.createCollection(name);
  const indexes = {
    status_checks: [[{ timestamp: -1 }, { name: "timestamp_desc" }]],
    complaints: [[{ id: 1 }, { name: "id", unique: true }], [{ ticket_number: 1 }, { name: "ticket_number", unique: true }], [{ status: 1, created_at: -1 }, { name: "status_created" }], [{ category: 1, created_at: -1 }, { name: "category_created" }], [{ kecamatan: 1 }, { name: "kecamatan" }]],
    news: [[{ id: 1 }, { name: "id", unique: true }], [{ slug: 1 }, { name: "slug", unique: true }], [{ category: 1, created_at: -1 }, { name: "category_created" }]],
    case_statistics: [[{ id: 1 }, { name: "id", unique: true }], [{ year: 1 }, { name: "year", unique: true }]],
    users: [[{ user_id: 1 }, { name: "user_id", unique: true }], [{ email: 1 }, { name: "email_unique", unique: true, sparse: true }]],
    audit_logs: [[{ ts: -1 }, { name: "ts_desc" }]],
    files: [[{ id: 1 }, { name: "id", unique: true }]],
    site_content: [[{ key: 1 }, { name: "key", unique: true }]],
    tracking_logs: [[{ ip: 1, ts: -1 }, { name: "ip_ts" }], [{ found: 1, ts: -1 }, { name: "found_ts" }], [{ ts: 1 }, { name: "ts_ttl", expireAfterSeconds: 2592000 }]],
    submission_logs: [[{ ip: 1, ts: -1 }, { name: "ip_ts" }], [{ ts: 1 }, { name: "ts_ttl", expireAfterSeconds: 2592000 }]],
  };
  for (const [collection, specs] of Object.entries(indexes)) for (const [keys, options] of specs) await db.collection(collection).createIndex(keys, options);
}
start().catch((err) => { console.error("Failed to start backend", err); process.exit(1); });
