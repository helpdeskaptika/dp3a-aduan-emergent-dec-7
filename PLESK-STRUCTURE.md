# Struktur deployment Plesk satu domain

Plesk Application Root harus menunjuk ke `/httpdocs` dan Startup File harus
`app.js`.

```text
/httpdocs/
├── app.js                    # startup file Plesk
├── package.json              # dependency Node untuk Plesk
├── package-lock.json         # dibuat oleh npm install di Plesk
├── .htaccess                 # perlindungan web root
├── backend-node/             # source backend Node.js
│   ├── server.js
│   └── ...
├── public/                   # isi frontend/dist hasil build Vite
│   ├── index.html
│   ├── assets/
│   └── .htaccess
└── private/                  # opsional; jangan disajikan sebagai document root
    └── uploads/
```

Set environment variables melalui Plesk Node.js, bukan dengan menaruh `.env`
di web root. Untuk satu domain, frontend memakai `/api` sehingga tidak perlu
`VITE_API_BASE`.
