# DP3A Kabupaten Dompu — Website, Pengaduan & Dashboard Superadmin

Bilingual (ID default / EN toggle) public site of the Women's Empowerment & Child Protection Office of Dompu Regency, with complaint system and role-based officer dashboard. Admin dashboard UI is Indonesian-only.

## Public pages (frontend/src/pages)
- `/` Home (hero text, services, contact from editable site content), `/tentang` (vision/missions/structure/legal from content), `/layanan`, `/kontak`, `/panduan-deploy`
- `/pengaduan` complaint form — anonymous or identified (name required when identified). Ticket `DPU-<year>-XXXXX-XXXXX`.
- `/lacak?tiket=` public tracking (status, history, officer response only — no chronology/identity)
- `/statistik` charts from `/api/stats`; `/berita`, `/berita/:slug`
- `/admin?tab=<key>` dashboard; `/sign-in`, `/sign-up` (Clerk)

## Roles & permissions (backend/lib/roles.py)
- superadmin: everything — tabs overview, complaints, reports (incl. audit CSV), news, content, stats, users, audit
- admin: overview, complaints, reports (no audit CSV)
- petugas: no data access ("Akun menunggu persetujuan")
- First superadmin: ADMIN_EMAIL secret (verified email) at first sign-in; boot migration promotes existing `admin` users whose email is in ADMIN_EMAIL when no superadmin exists. Last superadmin cannot be demoted (409).
- `/api/me` returns role + permissions; frontend shows tabs by permission.

## API (all under /api)
- Public: POST /complaints, GET /complaints/track/{ticket}, GET /news, GET /news/{slug}, GET /stats, GET /content, GET /files/{id}, GET /clerk/config
- dashboard:read: GET /stats/auto?year= (live counts from complaints; Ditolak excluded from total; resolved = Selesai)
- complaints:read/update: GET /complaints?status&category&kecamatan&q, GET/PATCH /complaints/{id} (no delete route)
- reports:export: GET /reports/columns, /reports/complaints.csv (start,end YYYY-MM-DD WITA, status, category, kecamatan, columns=comma keys, sep=semicolon|comma, header=true|false), /reports/summary.csv, /reports/stats.csv
- audit:read: GET /audit?limit, /reports/audit.csv
- news:manage: POST /news, PUT /news/{id}, DELETE /news/{id} (soft delete is_deleted)
- content:manage: PUT /content, POST /content/reset (content includes `branding`: logo_url (/api/files/… or https), name, tagline{id,en} — shown in header & footer)
- stats:manage: PUT /stats/{year} (source manual|auto), DELETE /stats/{year}
- uploads:create: POST /uploads (multipart `file`, jpg/png/webp ≤5MB, magic-byte check) → {url:/api/files/{id}} (Emergent object storage)
- users:manage: GET /users, PATCH /users/{user_id}/role

## Data (Mongo)
complaints, news (is_deleted), case_statistics (source), site_content (key=main), files, audit_logs, users (user_id, role, email, env), tracking_logs/submission_logs (rate limit, TTL 30d). Seed: `cd backend && python seed.py`.

## Security
- Rate limits: tracking 20/IP/10min + global 200 misses/10min; submissions 10/IP/hour → 429. Client IP from right-most XFF after dropping LB + Cloudflare/private hops. Tests may clear tracking_logs/submission_logs.
- CSV cells starting = + - @ prefixed with '. CSV UTF-8 BOM, optional header block (dinas name, period, print time).
- evidence_links http(s) only; field length caps; admin search re.escape.

## Seed facts
- Complaints: DPU-2026-08819 (KDRT, Diverifikasi), DPU-2026-09052 (Dalam Proses), DPU-2026-08417 (Selesai, anon), DPU-2026-09331 (Baru, anon)
- 6 news (e.g. `mengenali-tanda-kdrt`), 3 stats rows (manual; current year total 142)
