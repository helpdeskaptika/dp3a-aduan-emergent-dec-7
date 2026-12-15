"""Seed demo content for DP3A Kab. Dompu: news, case statistics, sample complaints.

Run: cd /app/backend && python seed.py
Idempotent — each collection is only filled when still empty. Not imported by server.py.
"""

import asyncio
import os
import uuid
from datetime import datetime, timedelta, timezone

from lib.db import db, ensure_indexes
from local_auth import hash_password, normalize_email

YEAR = datetime.now(timezone.utc).year

IMG_HERO = "https://images.unsplash.com/photo-1604881991720-f91add269bed?crop=entropy&cs=srgb&fm=jpg&q=85"
IMG_CHILD = "https://images.unsplash.com/photo-1602436409073-79482153f14e?crop=entropy&cs=srgb&fm=jpg&q=85"
IMG_CONSULT = "https://images.unsplash.com/photo-1573497491208-6b1acb260507?crop=entropy&cs=srgb&fm=jpg&q=85"
IMG_FAMILY = "https://images.unsplash.com/photo-1729695632364-e057cdf7eb2f?crop=entropy&cs=srgb&fm=jpg&q=85"
IMG_COMMUNITY = "https://images.unsplash.com/photo-1708513524652-0e1694d7ebdd?crop=entropy&cs=srgb&fm=jpg&q=85"

NEWS = [
    {
        "title_id": "Mengenali Tanda-tanda Kekerasan dalam Rumah Tangga Sejak Dini",
        "title_en": "Recognising the Early Signs of Domestic Violence",
        "slug": "mengenali-tanda-kdrt",
        "summary_id": "KDRT sering dimulai dari bentuk kontrol dan ancaman yang dianggap wajar. Kenali delapan tanda ini agar Anda dapat membantu sebelum semakin berbahaya.",
        "summary_en": "Domestic violence often begins with control and threats dismissed as normal. Learn the eight signs so you can help before it escalates.",
        "content_id": (
            "Kekerasan dalam rumah tangga (KDRT) jarang terjadi tiba-tiba. Pelaku umumnya memulai dari pola yang "
            "tampak kecil: melarang pasangan bertemu keluarga, memegang penuh uang dapur, hingga memeriksa ponsel "
            "tanpa izin. Pola kontrol ini pelan-pelan mengikis keberanian korban untuk melawan.\n\n"
            "Delapan tanda yang perlu diwaspadai: pertama, kontrol berlebihan atas gerak dan komunikasi; kedua, "
            "ancaman verbal dan penghinaan berulang; ketiga, pukulan atau lemparan benda meski 'hanya sekali'; "
            "keempat, paksaan hubungan badan; kelima, pembatasan akses ekonomi; keenam, menyakiti hewan atau "
            "merusak barang sebagai ancaman; ketujuh, membuat korban merasa selalu bersalah; dan kedelapan, "
            "ancaman terhadap anak atau keluarga korban.\n\n"
            "Jika Anda mengenali tanda-tanda ini pada diri sendiri atau orang terdekat, jangan tunggu sampai "
            "kondisi memburuk. DP3A Kabupaten Dompu menyediakan konsultasi gratis dan rahasia melalui layanan "
            "SAPA 129 maupun formulir pengaduan pada situs ini. Setiap laporan akan diverifikasi petugas maksimal "
            "1x24 jam."
        ),
        "content_en": (
            "Domestic violence rarely happens out of nowhere. Perpetrators typically start with patterns that look "
            "small: forbidding a partner from seeing family, controlling all household money, or checking phones "
            "without consent. These controlling patterns slowly erode the victim's ability to resist.\n\n"
            "Eight signs to watch for: excessive control over movement and communication; repeated verbal abuse and "
            "humiliation; hitting or throwing objects even 'only once'; coerced intimacy; restriction of economic "
            "access; harming pets or destroying belongings as a threat; making the victim feel perpetually guilty; "
            "and threats against the victim's children or family.\n\n"
            "If you recognise these signs in yourself or someone close to you, do not wait for things to worsen. "
            "DP3A of Dompu Regency provides free, confidential consultation through the SAPA 129 hotline and the "
            "complaint form on this site. Every report is verified by officers within 24 hours."
        ),
        "category": "Edukasi",
        "image_url": IMG_CONSULT,
        "author": "Humas DP3A Kab. Dompu",
        "read_time_minutes": 4,
    },
    {
        "title_id": "DP3A Dompu Sosialisasikan Pencegahan Perkawinan Usia Anak di Kecamatan Woja",
        "title_en": "DP3A Dompu Holds Child Marriage Prevention Outreach in Woja District",
        "slug": "sosialisasi-pencegahan-perkawinan-anak-woja",
        "summary_id": "Lebih dari 150 warga desa di Kecamatan Woja mengikuti sosialisasi bahaya perkawinan usia anak dan peran kakak pelindung di tingkat dusun.",
        "summary_en": "More than 150 villagers in Woja District joined an outreach on the dangers of child marriage and the role of village-level child protection groups.",
        "content_id": (
            "Dinas Pemberdayaan Perempuan dan Perlindungan Anak (DP3A) Kabupaten Dompu menggelar sosialisasi "
            "pencegahan perkawinan usia anak di Aula Kecamatan Woja yang diikuti perangkat desa, tokoh adat, "
            "guru PAUD, dan remaja sebanyak lebih dari 150 orang.\n\n"
            "Dalam paparannya, para pemateri menekankan bahwa perkawinan usia anak berdampak pada kesehatan "
            "reproduksi, risiko kekerasan, dan putusnya pendidikan anak perempuan. Warga juga dilatih cara "
            "menggunakan surat keterangan belum siap nikah serta jalur rujukan ke UPTD PPA bila terjadi "
            "pencalonan pernikahan di bawah umur.\n\n"
            "Kegiatan ini bagian dari gerakan Kakak Pelindung dan PATBM (Perkumpulan Antan Bunde Melati) yang "
            "kini hadir di delapan kecamatan. Warga yang mengetahui rencana perkawinan anak dapat melapor melalui "
            "formulir pengaduan di situs ini atau menghubungi kader PATBM di dusun masing-masing."
        ),
        "content_en": (
            "The Women's Empowerment and Child Protection Office (DP3A) of Dompu Regency held a child marriage "
            "prevention outreach at the Woja District hall, attended by more than 150 villagers, village officials, "
            "customary leaders, early-childhood teachers, and teenagers.\n\n"
            "Speakers underlined how child marriage harms reproductive health, increases the risk of violence, and "
            "cuts short girls' education. Residents were also trained to use the certificate of readiness "
            "(surat keterangan belum siap nikah) and the referral pathway to UPTD PPA whenever an underage marriage "
            "is planned.\n\n"
            "The activity is part of the Kakak Pelindung movement and PATBM village child-protection groups now "
            "present in all eight districts. Anyone who learns of a planned child marriage can report it through "
            "the complaint form on this site or contact their village PATBM cadres."
        ),
        "category": "Sosialisasi",
        "image_url": IMG_CHILD,
        "read_time_minutes": 3,
    },
    {
        "title_id": "Kenali UU TPKA: Perlindungan Anak adalah Tanggung Jawab Kita Bersama",
        "title_en": "Understanding the Child Protection Act: Protecting Children Is Everyone's Duty",
        "slug": "kenali-uu-tpka",
        "summary_id": "UU No. 11 Tahun 2012 tentang Sistem Peradilan Pidana Anak dan UU Perlindungan Anak memberi kerangka hukum penanganan kasus anak. Ini ringkasan untuk warga.",
        "summary_en": "Law No. 11/2012 on the Juvenile Criminal Justice System and the Child Protection Act frame how child cases are handled. Here is a summary for residents.",
        "content_id": (
            "Negara menegaskan bahwa anak adalah amanah sekaligus generasi penerus yang wajib dilindungi. UU No. 35 "
            "Tahun 2014 (perubahan atas UU No. 23 Tahun 2002) tentang Perlindungan Anak mengatur hak anak atas "
            "perlindungan dari kekerasan, diskriminasi, diskriminasi, dan penelantaran.\n\n"
            "Bagi warga, hal paling praktis dari undang-undang ini adalah kewajiban melapor. Setiap orang yang "
            "mengetahui terjadinya kekerasan terhadap anak dianjurkan segera melapor ke UPTD PPA, polisi, atau "
            "tenaga kesehatan. Kerahasiaan identitas pelapor dilindungi.\n\n"
            "Sementara untuk anak yang berhadapan dengan hukum, UU No. 11 Tahun 2012 menempatkan pembinaan "
            "melalui diversi sebagai prioritas, bukan penjara. DP3A Kabupaten Dompu menyediakan pendamping "
            "khusus anak (PKA) dan penasihat hukum untuk mendampingi anak pada setiap tahap proses."
        ),
        "content_en": (
            "The state affirms that children are a trust and a rising generation that must be protected. Law No. "
            "35/2014 (amending Law No. 23/2002) on Child Protection guarantees children's rights to protection "
            "from violence, discrimination, and neglect.\n\n"
            "For residents, the most practical duty in this law is to report. Anyone who knows of violence against "
            "a child is urged to report it immediately to UPTD PPA, the police, or health workers. A reporter's "
            "identity is protected and kept confidential.\n\n"
            "For children in conflict with the law, Law No. 11/2012 prioritises rehabilitation through diversion "
            "rather than imprisonment. DP3A of Dompu Regency provides trained child companions (PKA) and legal "
            "counsel to accompany children at every stage of the process."
        ),
        "category": "Regulasi",
        "image_url": IMG_CHILD,
        "read_time_minutes": 5,
    },
    {
        "title_id": "Layanan Konseling Psikologis Gratis di UPTD PPA Dompu",
        "title_en": "Free Psychological Counselling Services at UPTD PPA Dompu",
        "slug": "layanan-konseling-gratis-uptd-ppa",
        "summary_id": "Konseling individual dan keluarga tersedia gratis setiap hari kerja, baik untuk korban maupun keluarga pendamping. Begini cara mendaftar.",
        "summary_en": "Individual and family counselling is free on working days for survivors and their accompanying family. Here is how to register.",
        "content_id": (
            "UPTD PPA Kabupaten Dompu membuka layanan konseling psikologis gratis bagi perempuan dan anak korban "
            "kekerasan, serta keluarga yang mendampingi. Layanan dilakukan psikolog klinis berpengalaman dan "
            "berlaku kerahasiaan penuh.\n\n"
            "Konseling dapat dilakukan langsung di kantor UPTD PPA, melalui telepon, atau kunjungan ke rumah "
            "bila korban memerlukan kehati-hatian khusus. Sesi pertama berfokus pada pemulihan rasa aman, "
            "kemudian dilanjutkan trauma healing dan penguatan psikologis sesuai kebutuhan.\n\n"
            "Pendaftaran cukup melalui SAPA 129, WhatsApp layanan, atau datang langsung pada hari kerja "
            "pukul 08.00-15.00 WITA. Tidak diperlukan surat pengantar."
        ),
        "content_en": (
            "UPTD PPA of Dompu Regency offers free psychological counselling for women and children who are "
            "survivors of violence, as well as their accompanying family. Sessions are conducted by experienced "
            "clinical psychologists under full confidentiality.\n\n"
            "Counselling can take place at the UPTD PPA office, over the phone, or through home visits when the "
            "survivor needs extra safety precautions. The first session focuses on restoring a sense of safety, "
            "followed by trauma healing and psychosocial strengthening as needed.\n\n"
            "Registration is simple: call SAPA 129, message the service WhatsApp line, or walk in on working days "
            "from 08:00 to 15:00 Central Indonesia Time. No referral letter is required."
        ),
        "category": "Edukasi",
        "image_url": IMG_CONSULT,
        "read_time_minutes": 3,
    },
    {
        "title_id": "Pemberdayaan Ekonomi Perempuan: Pelatihan UMKM di Kecamatan Hu'u",
        "title_en": "Women's Economic Empowerment: MSME Training in Hu'u District",
        "slug": "pemberdayaan-ekonomi-perempuan-huu",
        "summary_id": "Puluhan ibu rumah tangga di Hu'u dilatih manajemen usaha dan pemasaran digital untuk produk pangan lokal sebagai bagian dari pencegahanKDRT berbasis ekonomi.",
        "summary_en": "Dozens of homemakers in Hu'u were trained on business management and digital marketing for local food products as part of economically grounded violence prevention.",
        "content_id": (
            "DP3A Kabupaten Dompu bekerja sama dengan dinas terkait menggelar pelatihan pemberdayaan ekonomi "
            "perempuan di Kecamatan Hu'u yang diikuti puluhan ibu rumah tangga dan perempuan kepala keluarga.\n\n"
            "Peserta dilatih menghitung harga pokok produksi, mengemas produk pangan lokal seperti jagung dan "
            "kacang, serta memasarkan produk melalui marketplace dan media sosial. Setiap peserta juga mendapat "
            "pendampingan lanjutan selama tiga bulan.\n\n"
            "Program ini sejalan dengan pendekatan pencegahan kekerasan berbasis penguatan ekonomi: perempuan yang "
            "mandiri secara ekonomi memiliki daya tawar lebih besar dalam rumah tangga dan lebih berani keluar "
            "dari relasi yang kasar."
        ),
        "content_en": (
            "DP3A of Dompu Regency, together with related agencies, held a women's economic empowerment training "
            "in Hu'u District attended by dozens of homemakers and female heads of household.\n\n"
            "Participants learned to calculate production costs, package local food products such as corn and "
            "peanuts, and market them through marketplaces and social media. Each participant also receives "
            "three months of follow-up mentoring.\n\n"
            "The programme follows an economic-strengthening approach to violence prevention: women with greater "
            "economic independence hold stronger bargaining power at home and find it easier to leave abusive "
            "relationships."
        ),
        "category": "Kegiatan",
        "image_url": IMG_COMMUNITY,
        "read_time_minutes": 3,
    },
    {
        "title_id": "Cara Aman Melaporkan Kekerasan Seksual: Panduan untuk Korban dan Saksi",
        "title_en": "Reporting Sexual Violence Safely: A Guide for Survivors and Witnesses",
        "slug": "cara-aman-melaporkan-kekerasan-seksual",
        "summary_id": "Melapor tidak membuat Anda terbebani lebih jauh. Ikuti langkah aman berikut agar laporan Anda ditindaklanjuti tanpa memperlihatkan identitas Anda.",
        "summary_en": "Reporting should never put you at further risk. Follow these safe steps so your report is acted on without exposing your identity.",
        "content_id": (
            "Banyak korban dan saksi kekerasan seksual ragu melapor karena takut identitasnya tersebar. Padahal "
            "sistem pelaporan dirancang untuk melindungi: Anda dapat melaporkan secara anonim melalui formulir "
            "pengaduan situs ini, dan nomor tiket saja yang diperlukan untuk memantau perkembangan.\n\n"
            "Langkah aman: pertama, pastikan Anda berada di tempat aman dan butuhkan pertolongan medis secepatnya "
            "bila terjadi kekerasan fisik; kedua, catat kronologi, waktu, tempat, dan ciri pelaku; ketiga, isi "
            "formulir pengaduan dan pilih kategori Kekerasan Seksual; keempat, simpan nomor tiket untuk melacak "
            "status.\n\n"
            "Petugas UPTD PPA memverifikasi laporan maksimal 1x24 jam dan akan menghubungi Anda lewat kontak yang "
            "Anda tinggalkan bila Anda memilih beridentitas. Bila Anda memilih anonim, pantau perkembangan melalui "
            "halaman Lacak Kasus."
        ),
        "content_en": (
            "Many survivors and witnesses of sexual violence hesitate to report because they fear their identity "
            "will be exposed. The reporting system is designed to protect them: you can file an anonymous report "
            "through the complaint form on this site, and only the ticket number is needed to follow up.\n\n"
            "Safe steps: first, make sure you are in a safe place and seek medical care as soon as possible if "
            "there was physical violence; second, note the chronology, time, place, and identifying features of "
            "the perpetrator; third, fill in the complaint form and choose the Sexual Violence category; fourth, "
            "keep the ticket number to track progress.\n\n"
            "UPTD PPA officers verify reports within 24 hours and will reach out through the contact you left if "
            "you chose to identify yourself. If you chose to stay anonymous, follow progress on the Track Case "
            "page."
        ),
        "category": "Edukasi",
        "image_url": IMG_HERO,
        "read_time_minutes": 4,
    },
]

STATS = [
    {
        "year": YEAR - 2,
        "total_cases": 118,
        "resolved_cases": 97,
        "by_category": {"KDRT": 52, "Kekerasan Seksual": 18, "Perlindungan Anak": 31, "Trafficking/TPPO": 4, "Penelantaran & Eksploitasi": 8, "Diskriminasi": 5},
        "by_kecamatan": {"Dompu": 28, "Woja": 19, "Hu'u": 15, "Kempo": 12, "Kilo": 10, "Manggelewa": 14, "Pajo": 11, "Pekat": 9},
    },
    {
        "year": YEAR - 1,
        "total_cases": 154,
        "resolved_cases": 132,
        "by_category": {"KDRT": 61, "Kekerasan Seksual": 26, "Perlindungan Anak": 42, "Trafficking/TPPO": 6, "Penelantaran & Eksploitasi": 11, "Diskriminasi": 8},
        "by_kecamatan": {"Dompu": 34, "Woja": 22, "Hu'u": 18, "Kempo": 16, "Kilo": 13, "Manggelewa": 19, "Pajo": 18, "Pekat": 14},
    },
    {
        "year": YEAR,
        "total_cases": 142,
        "resolved_cases": 134,
        "by_category": {"KDRT": 55, "Kekerasan Seksual": 22, "Perlindungan Anak": 44, "Trafficking/TPPO": 3, "Penelantaran & Eksploitasi": 10, "Diskriminasi": 8},
        "by_kecamatan": {"Dompu": 30, "Woja": 21, "Hu'u": 16, "Kempo": 15, "Kilo": 12, "Manggelewa": 17, "Pajo": 17, "Pekat": 14},
    },
]


def _sample_complaint(
    ticket: str,
    category: str,
    kecamatan: str,
    status: str,
    chronology: str,
    *,
    anonymous: bool = False,
    name: str | None = None,
    phone: str | None = None,
    priority: str = "Sedang",
    notes: str = "",
    days_ago: int = 5,
    victim: str = "Perempuan Dewasa",
) -> dict:
    now = datetime.now(timezone.utc) - timedelta(days=days_ago)
    logs = [{"timestamp": now.isoformat(), "status": "Baru", "updated_by": "Sistem", "note": "Laporan diterima sistem. Menunggu verifikasi petugas UPTD PPA (maks. 1x24 jam)."}]
    if status != "Baru":
        logs.append({"timestamp": (now + timedelta(hours=10)).isoformat(), "status": status, "updated_by": "Petugas UPTD PPA", "note": notes})
    return {
        "id": str(uuid.uuid4()),
        "ticket_number": ticket,
        "is_anonymous": anonymous,
        "reporter_name": None if anonymous else name,
        "reporter_phone": None if anonymous else phone,
        "reporter_email": None,
        "victim_category": victim,
        "category": category,
        "kecamatan": kecamatan,
        "incident_date": (datetime.now(timezone.utc) - timedelta(days=days_ago + 3)).strftime("%Y-%m-%d"),
        "chronology": chronology,
        "evidence_links": [],
        "needs_emergency_shelter": category == "KDRT",
        "needs_psychological_aid": True,
        "needs_legal_aid": status in ("Dalam Proses", "Selesai"),
        "status": status,
        "priority": priority,
        "officer_notes": notes,
        "history_logs": logs,
        "created_at": now,
        "updated_at": now,
    }


COMPLAINTS = [
    _sample_complaint(
        f"DPU-{YEAR}-08819",
        "KDRT",
        "Woja",
        "Diverifikasi",
        "Sejak dua bulan terakhir saya selalu diancam dan dipukul suami setiap kali meminta uang untuk kebutuhan anak. Minggu lalu ia mendorong saya hingga terjatuh di dapur. Saya berani melapor sekarang karena takut kejadiannya berulang.",
        name="Siti M.",
        phone="0812xxxxxxx",
        notes="Laporan diterima dan diverifikasi. Petugas telah menghubungi pelapor untuk konseling awal.",
        days_ago=6,
    ),
    _sample_complaint(
        f"DPU-{YEAR}-09052",
        "Perlindungan Anak",
        "Pajo",
        "Dalam Proses",
        "Anak usia 14 tahun di lingkungan saya diperkerjakan mengangkut batu bata setiap hari dan berhenti bersekolah. Orang tuanya memaksakan hal ini dan anak terlihat cemas setiap kali ditanya. Mohon dilakukan pendampingan.",
        name="Abdul R.",
        phone="0852xxxxxxx",
        priority="Tinggi",
        notes="Tim layanan anak telah melakukan kunjungan rumah; anak didampingi konselor dan akan dikembalikan ke sekolah.",
        days_ago=12,
        victim="Anak Laki-laki",
    ),
    _sample_complaint(
        f"DPU-{YEAR}-08417",
        "Kekerasan Seksual",
        "Dompu",
        "Selesai",
        "Saya mengalami pelecehan verbal dan sentuhan paksa oleh kenalan keluarga saat pulang dari acara hajatan. Saya laporkan secara anonim karena belum siap dikenali.",
        anonymous=True,
        priority="Tinggi",
        notes="Kasus ditindaklanjuti bersama kepolisian; korban mendapat pendampingan psikologis dan pendamping hukum. Kasus dinyatakan selesai.",
        days_ago=30,
    ),
    _sample_complaint(
        f"DPU-{YEAR}-09331",
        "Diskriminasi",
        "Manggelewa",
        "Baru",
        "Seorang janda muda di dusun kami sering dilarang ikut kegiatan posyandu oleh perangkat setempat dengan alasan status sosialnya. Mohon bantuan mediasi agar ia dapat kembali mengakses layanan kesehatan.",
        anonymous=True,
        days_ago=1,
        victim="Perempuan Dewasa",
    ),
]


async def seed_admin() -> None:
    """Create the first local officer from Docker environment variables.

    Existing accounts and roles are preserved, so restarting the stack is safe.
    """
    email = normalize_email(os.environ.get("ADMIN_EMAIL", ""))
    password = os.environ.get("ADMIN_PASSWORD", "")
    if not email or not password:
        print("ADMIN_EMAIL/ADMIN_PASSWORD not set, skipped admin seed")
        return
    existing = await db.users.find_one({"email": email})
    if existing:
        print(f"admin {email} already present, skipped")
        return
    await db.users.insert_one(
        {
            "user_id": str(uuid.uuid4()),
            "email": email,
            "password_hash": hash_password(password),
            "role": "superadmin",
            "env": "local",
            "created_at": datetime.now(timezone.utc),
        }
    )
    print(f"seeded local superadmin {email}")


async def main() -> None:
    await ensure_indexes()
    await seed_admin()
    if await db.news.count_documents({}) == 0:
        now = datetime.now(timezone.utc)
        for idx, article in enumerate(NEWS):
            article["id"] = str(uuid.uuid4())
            article["created_at"] = now - timedelta(days=idx * 4)
        await db.news.insert_many(NEWS)
        print(f"seeded {len(NEWS)} news articles")
    else:
        print("news already present, skipped")

    if await db.case_statistics.count_documents({}) == 0:
        for row in STATS:
            row["id"] = str(uuid.uuid4())
            row["updated_at"] = datetime.now(timezone.utc)
        await db.case_statistics.insert_many(STATS)
        print(f"seeded {len(STATS)} case statistics rows")
    else:
        print("case_statistics already present, skipped")

    if await db.complaints.count_documents({}) == 0:
        await db.complaints.insert_many(COMPLAINTS)
        for c in COMPLAINTS:
            print(f"seeded complaint {c['ticket_number']} ({c['category']}, {c['status']})")
    else:
        print("complaints already present, skipped")


if __name__ == "__main__":
    asyncio.run(main())
