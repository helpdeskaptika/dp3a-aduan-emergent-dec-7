"""Kelola berita + unggah foto: superadmin uploads a JPG, creates news referencing it,
the image is servable publicly, news shows up on the public list/detail, edits persist,
and (soft) delete removes it from the public list. Non-image/oversized uploads rejected."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from clerk_helpers import mint_jwt  # noqa: E402

# Minimal bytes starting with the real JPEG magic number (ff d8 ff) — the backend
# sniffs bytes, not the declared content-type, so this is enough to pass validation.
JPEG_BYTES = b"\xff\xd8\xff\xe0\x00\x10JFIF\x00\x01\x01\x00\x00\x01\x00\x01\x00\x00" + b"\x00" * 200 + b"\xff\xd9"


def _superadmin_headers():
    token = mint_jwt("superadmin")
    return {"Authorization": f"Bearer {token}"}


def test_upload_jpg_and_news_crud_with_photo(client):
    headers = _superadmin_headers()

    upload_resp = client.post(
        "/uploads",
        headers=headers,
        files={"file": ("tscheck-photo.jpg", JPEG_BYTES, "image/jpeg")},
    )
    assert upload_resp.status_code == 201, upload_resp.text
    upload_body = upload_resp.json()
    assert upload_body["content_type"] == "image/jpeg"
    file_url = upload_body["url"]

    # Publicly servable, no auth required. `client`'s base_url already includes
    # /api, and the upload response's url is "/api/files/{id}" -> strip the prefix.
    file_resp = client.get(file_url.removeprefix("/api"))
    assert file_resp.status_code == 200, file_resp.text
    assert file_resp.headers["content-type"].startswith("image/")

    create_resp = client.post(
        "/news",
        headers=headers,
        json={
            "title_id": "TEST_ Berita uji unggah foto",
            "summary_id": "Ringkasan uji coba berita dengan foto untuk pengujian otomatis.",
            "content_id": "Isi berita uji coba yang cukup panjang untuk melewati validasi minimal dua puluh karakter.",
            "category": "Edukasi",
            "image_url": file_url,
        },
    )
    assert create_resp.status_code == 201, create_resp.text
    article = create_resp.json()
    slug = article["slug"]
    news_id = article["id"]
    assert article["image_url"] == file_url

    try:
        # Appears in public list and detail.
        list_resp = client.get("/news")
        assert list_resp.status_code == 200
        assert any(a["slug"] == slug for a in list_resp.json())

        detail_resp = client.get(f"/news/{slug}")
        assert detail_resp.status_code == 200, detail_resp.text
        assert detail_resp.json()["image_url"] == file_url

        # Edit title -> persists.
        updated = {**article, "title_id": "TEST_ Berita uji unggah foto (diubah)"}
        for key in ("id", "slug", "created_at"):
            updated.pop(key, None)
        put_resp = client.put(f"/news/{news_id}", headers=headers, json=updated)
        assert put_resp.status_code == 200, put_resp.text
        assert put_resp.json()["title_id"] == "TEST_ Berita uji unggah foto (diubah)"

        detail_resp2 = client.get(f"/news/{slug}")
        assert detail_resp2.json()["title_id"] == "TEST_ Berita uji unggah foto (diubah)"
    finally:
        # Soft delete -> disappears from the public list.
        del_resp = client.delete(f"/news/{news_id}", headers=headers)
        assert del_resp.status_code == 204, del_resp.text

    list_after = client.get("/news")
    assert not any(a["id"] == news_id for a in list_after.json())
    detail_after = client.get(f"/news/{slug}")
    assert detail_after.status_code == 404


def test_upload_rejects_non_image_and_oversize(client):
    headers = _superadmin_headers()

    text_resp = client.post(
        "/uploads",
        headers=headers,
        files={"file": ("tscheck.txt", b"not an image at all", "text/plain")},
    )
    assert text_resp.status_code == 415, text_resp.text

    oversized = b"\xff\xd8\xff" + b"\x00" * (5 * 1024 * 1024 + 10)
    big_resp = client.post(
        "/uploads",
        headers=headers,
        files={"file": ("tscheck-big.jpg", oversized, "image/jpeg")},
    )
    assert big_resp.status_code == 413, big_resp.text
