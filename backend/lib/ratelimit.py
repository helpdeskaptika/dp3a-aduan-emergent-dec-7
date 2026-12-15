"""Mongo-backed throttling + audit trail for the public complaint endpoints.

Counters live in Mongo (not process memory) so the limits hold across backend
pods and restarts. Each row also serves as the audit log of who looked up what;
TTL indexes in lib/db.py expire them.
"""

from datetime import datetime, timedelta, timezone
from ipaddress import ip_address, ip_network

from fastapi import HTTPException, Request

from lib.db import db

# Cloudflare edge ranges (https://www.cloudflare.com/ips/) — proxies in front of the app.
_PROXY_NETS = [
    ip_network(n)
    for n in (
        "173.245.48.0/20", "103.21.244.0/22", "103.22.200.0/22", "103.31.4.0/22", "141.101.64.0/18",
        "108.162.192.0/18", "190.93.240.0/20", "188.114.96.0/20", "197.234.240.0/22", "198.41.128.0/17",
        "162.158.0.0/15", "104.16.0.0/13", "104.24.0.0/14", "172.64.0.0/13", "131.0.72.0/22",
        "2400:cb00::/32", "2606:4700::/32", "2803:f800::/32", "2405:b500::/32", "2405:8100::/32",
        "2a06:98c0::/29", "2c0f:f248::/32",
    )
]


def _is_proxy(value: str) -> bool:
    try:
        addr = ip_address(value)
    except ValueError:
        return False
    if addr.is_private or addr.is_loopback:
        return True
    return any(addr.version == net.version and addr in net for net in _PROXY_NETS)

TRACK_WINDOW = timedelta(minutes=10)
TRACK_PER_IP = 20  # lookups per IP per window
TRACK_GLOBAL_MISSES = 200  # failed lookups site-wide per window -> circuit breaker vs distributed guessing

SUBMIT_WINDOW = timedelta(hours=1)
SUBMIT_PER_IP = 10  # complaints per IP per hour


def client_ip(request: Request) -> str:
    """Real client address. The hosting chain appends to X-Forwarded-For as
    `client, <Cloudflare edge>, <Google LB>` — so walk it from the RIGHT, drop the
    hop our load balancer appended, skip Cloudflare/private proxy hops, and take the
    first remaining address. Left-most values are caller-controlled and ignored."""
    hops = [h.strip() for h in request.headers.get("x-forwarded-for", "").split(",") if h.strip()]
    if hops:
        hops = hops[:-1] or hops  # right-most = our load balancer
        for hop in reversed(hops):
            if not _is_proxy(hop):
                return hop[:64]
        return hops[0][:64]
    return request.client.host if request.client else "unknown"


def _now() -> datetime:
    return datetime.now(timezone.utc)


async def check_track_allowed(ip: str) -> None:
    since = _now() - TRACK_WINDOW
    if await db.tracking_logs.count_documents({"ip": ip, "ts": {"$gte": since}}) >= TRACK_PER_IP:
        raise HTTPException(status_code=429, detail="Terlalu banyak percobaan pelacakan. Coba lagi dalam 10 menit.")
    if await db.tracking_logs.count_documents({"found": False, "ts": {"$gte": since}}) >= TRACK_GLOBAL_MISSES:
        raise HTTPException(status_code=429, detail="Layanan pelacakan sementara dibatasi. Coba lagi beberapa saat lagi.")


async def log_track(ip: str, ticket: str, found: bool) -> None:
    await db.tracking_logs.insert_one({"ip": ip, "ticket": ticket[:40], "found": found, "ts": _now()})


async def check_submit_allowed(ip: str) -> None:
    since = _now() - SUBMIT_WINDOW
    if await db.submission_logs.count_documents({"ip": ip, "ts": {"$gte": since}}) >= SUBMIT_PER_IP:
        raise HTTPException(status_code=429, detail="Terlalu banyak pengaduan dari perangkat ini. Coba lagi dalam 1 jam atau hubungi SAPA 129.")


async def log_submit(ip: str, ticket: str) -> None:
    await db.submission_logs.insert_one({"ip": ip, "ticket": ticket, "ts": _now()})
