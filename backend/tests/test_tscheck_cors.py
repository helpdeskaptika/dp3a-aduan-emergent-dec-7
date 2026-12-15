"""SEC-004: CORS must never echo Access-Control-Allow-Credentials:true for an
untrusted Origin when CORS_ORIGINS is configured permissively."""

import httpx

from .conftest import api_url


def test_cors_untrusted_origin_no_credentials():
    resp = httpx.get(
        api_url("/status"),
        headers={"Origin": "https://evil.example"},
        timeout=30.0,
    )
    assert resp.status_code in (200, 404)
    acac = resp.headers.get("access-control-allow-credentials")
    assert acac != "true", f"CORS leaked credentials to untrusted origin: {resp.headers}"


def test_cors_preflight_untrusted_origin_no_credentials():
    resp = httpx.options(
        api_url("/complaints/track/DPU-2026-08819"),
        headers={
            "Origin": "https://evil.example",
            "Access-Control-Request-Method": "GET",
        },
        timeout=30.0,
    )
    acac = resp.headers.get("access-control-allow-credentials")
    assert acac != "true", f"CORS preflight leaked credentials to untrusted origin: {resp.headers}"
