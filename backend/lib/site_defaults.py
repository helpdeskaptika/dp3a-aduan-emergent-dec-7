"""Default editable site content — used until a superadmin saves their own version.
Mirrors the frontend fallback constants in frontend/src/lib/i18n.tsx."""

DEFAULT_CONTENT: dict = {
    "branding": {
        "logo_url": "",
        "name": "DP3A KABUPATEN DOMPU",
        "tagline": {"id": "Nusa Tenggara Barat", "en": "West Nusa Tenggara"},
    },
    "hero": {
        "title": {"id": "Ruang Aman untuk Perempuan & Anak Dompu", "en": "A Safe Space for the Women & Children of Dompu"},
        "subtitle": {
            "id": "Laporkan kekerasan, diskriminasi, atau eksploitasi dengan aman. Anda bisa melapor secara anonim dan memantau tindak lanjutnya dengan nomor tiket.",
            "en": "Report violence, discrimination, or exploitation safely. You can report anonymously and follow up using a ticket number.",
        },
    },
    "about": {
        "vision": {
            "id": "“Terwujudnya Perempuan Berdaya dan Anak Terlindungi menuju Dompu Maju.”",
            "en": "“Empowered Women and Protected Children toward a Progressive (Maju) Dompu.”",
        },
        "missions": [
            {"id": "Meningkatkan kualitas hidup dan peran perempuan dalam pembangunan daerah.", "en": "Improve women's quality of life and their role in regional development."},
            {"id": "Menjamin pemenuhan hak dan perlindungan khusus bagi anak.", "en": "Guarantee the fulfilment of children's rights and special protection."},
            {"id": "Menyelenggarakan layanan pengaduan dan pendampingan korban yang cepat, rahasia, dan terpadu.", "en": "Provide fast, confidential, and integrated complaint and survivor support services."},
            {"id": "Membangun gerakan masyarakat untuk pencegahan kekerasan dan perkawinan usia anak.", "en": "Build community movements to prevent violence and child marriage."},
        ],
        "structure": [
            {"id": "Kepala Dinas", "en": "Head of Office"},
            {"id": "Sekretariat", "en": "Secretariat"},
            {"id": "Bidang Pemberdayaan Perempuan", "en": "Women's Empowerment Division"},
            {"id": "Bidang Perlindungan Anak", "en": "Child Protection Division"},
            {"id": "Bidang Data & Kualitas Keluarga", "en": "Data & Family Quality Division"},
            {"id": "UPTD PPA Kabupaten Dompu", "en": "UPTD PPA Dompu Regency (Service Unit)"},
        ],
        "legal": [
            "UU No. 23 Tahun 2004 — Penghapusan Kekerasan dalam Rumah Tangga",
            "UU No. 35 Tahun 2014 — Perlindungan Anak",
            "UU No. 21 Tahun 2007 — Pemberantasan Tindak Pidana Perdagangan Orang",
            "UU No. 12 Tahun 2022 — Tindak Pidana Kekerasan Seksual",
            "Permen PPPA No. 4 Tahun 2018 — Pembentukan UPTD PPA",
        ],
    },
    "services": [
        {"icon": "siren", "title": {"id": "Penanganan Pengaduan KDRT", "en": "Domestic Violence Response"}, "desc": {"id": "Penerimaan laporan, verifikasi cepat, dan rujukan medis–polisi untuk korban kekerasan dalam rumah tangga.", "en": "Report intake, rapid verification, and medical–police referral for survivors of domestic violence."}},
        {"icon": "heart-handshake", "title": {"id": "Konseling Psikologis", "en": "Psychological Counselling"}, "desc": {"id": "Konseling individual dan keluarga oleh psikolog klinis, gratis dan menjaga kerahasiaan penuh.", "en": "Individual and family counselling by clinical psychologists — free and fully confidential."}},
        {"icon": "scale", "title": {"id": "Pendampingan Hukum & Visum", "en": "Legal Aid & Forensic Support"}, "desc": {"id": "Pendamping advokat dan fasilitasi visum et repertum untuk proses hukum korban.", "en": "Advocate accompaniment and forensic medical examination facilitation for legal proceedings."}},
        {"icon": "shield-check", "title": {"id": "Perlindungan Anak & PATBM", "en": "Child Protection & Village Groups"}, "desc": {"id": "Kakak Pelindung, PATBM, dan pendampingan khusus anak (PKA) di seluruh kecamatan.", "en": "Child companion programmes, village protection groups, and trained child companions in every district."}},
        {"icon": "home", "title": {"id": "Rumah Aman / Shelter", "en": "Safe House / Shelter"}, "desc": {"id": "Tempat penampungan sementara yang rahasia dan aman bagi korban yang mengancam keselamatan.", "en": "A confidential, safe temporary refuge for survivors whose situation is dangerous."}},
        {"icon": "sprout", "title": {"id": "Pemberdayaan Ekonomi Perempuan", "en": "Women's Economic Empowerment"}, "desc": {"id": "Pelatihan UMKM, manajemen usaha, dan akses permodalan untuk kemandirian ekonomi perempuan.", "en": "MSME training, business management, and access to capital for women's economic independence."}},
    ],
    "contact": {
        "sapa": "129",
        "wa": "+62 852-3888-129",
        "email": "dp3a@dompukab.go.id",
        "address": {
            "id": "Gedung Cluster II, Jl. Bhayangkara No.13. Bada, Dompu - NTB",
            "en": "Gedung Cluster II, Jl. Bhayangkara No.13. Bada, Dompu - NTB",
        },
        "hours": {"id": "Senin–Jumat, 08.00–15.00 WITA", "en": "Mon–Fri, 08:00–15:00 WITA"},
    },
}
