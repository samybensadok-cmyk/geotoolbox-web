#!/usr/bin/env python3
"""Refresh the Vercel Firewall rule that denies Tor exit nodes. Stdlib only.

Env: VERCEL_FIREWALL_TOKEN (project-scoped token), VERCEL_ORG_ID, VERCEL_PROJECT_ID, RULE_ID.
Flow (same API calls the Vercel CLI makes for `rules edit` + `publish`):
  1. GET  /v1/security/firewall/config        -> refuse if any draft change is pending (never publish
                                                  someone else's unreviewed change)
  2. fetch + validate the Tor Project bulk exit list; exit 0 if the live rule already matches
  3. PATCH /v1/security/firewall/config/draft  -> rules.update on RULE_ID only
  4. GET  config again                         -> the draft must hold exactly that one change, else DELETE it
  5. POST /v1/security/firewall/config/draft/activate (publish), then verify the live rule
Exit codes: 0 ok / unchanged, 1 refused or failed (the workflow run goes red).

Vercel rejects an `ip_address inc` list above roughly 75-98 values (400 "`action` should be equal
to constant"), so the list is split into OR groups of 75.
"""

import ipaddress
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

SOURCE = "https://check.torproject.org/torbulkexitlist"
API = "https://api.vercel.com"
RULE_NAME = "Deny Tor exit nodes (auto-refreshed)"
CHUNK = 75
MIN_IPS, MAX_IPS = (
    500,
    5000,
)  # outside this range the list is treated as broken and never applied


def log(msg: str) -> None:
    print(msg, flush=True)


def api(method: str, path: str, body=None):
    q = urllib.parse.urlencode(
        {
            "projectId": os.environ["VERCEL_PROJECT_ID"],
            "teamId": os.environ["VERCEL_ORG_ID"],
        }
    )
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(
        f"{API}{path}?{q}",
        data=data,
        method=method,
        headers={
            "Authorization": f"Bearer {os.environ['VERCEL_FIREWALL_TOKEN']}",
            "Content-Type": "application/json",
            "User-Agent": "firewall-refresh/1.0",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            raw = r.read()
    except urllib.error.HTTPError as e:
        raise RuntimeError(
            f"{method} {path} -> HTTP {e.code}: {e.read()[:300]!r}"
        ) from None
    return json.loads(raw) if raw else {}


def fetch_tor() -> list:
    req = urllib.request.Request(SOURCE, headers={"User-Agent": "firewall-refresh/1.0"})
    body, last = None, None
    for attempt in range(3):  # the list host resets connections now and then
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                body = r.read().decode("ascii", "strict")
            break
        except (urllib.error.URLError, TimeoutError, ConnectionError) as e:
            last = e
            time.sleep(5 * (attempt + 1))
    if body is None:
        raise RuntimeError(f"fetch failed after 3 attempts: {last}")
    ips = set()
    for line in body.splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        ip = ipaddress.ip_address(line)  # raises on anything that is not a bare IP
        if not ip.is_global:
            raise ValueError(f"non-global address in list: {line}")
        ips.add(str(ip))
    if not (MIN_IPS <= len(ips) <= MAX_IPS):
        raise ValueError(f"implausible list size {len(ips)}")
    return sorted(ips, key=lambda s: ipaddress.ip_address(s).packed)


def rule_ips(rule: dict) -> set:
    return {
        v
        for g in rule.get("conditionGroup", [])
        for c in g.get("conditions", [])
        if c.get("type") == "ip_address"
        for v in (c.get("value") or [])
    }


def live_rule(cfg: dict, rule_id: str) -> dict:
    for r in (cfg.get("active") or {}).get("rules", []):
        if r.get("id") == rule_id:
            return r
    raise RuntimeError(f"rule {rule_id} not found in the active config")


def pending(cfg: dict) -> int:
    d = cfg.get("draft")
    return len((d or {}).get("changes") or [])


def main() -> int:
    rule_id = os.environ["RULE_ID"]
    dry = "--dry-run" in sys.argv
    cfg = api("GET", "/v1/security/firewall/config")
    if pending(cfg):
        log(
            f"REFUSE: {pending(cfg)} other draft change(s) pending; publish or discard them first"
        )
        return 1
    rule = live_rule(cfg, rule_id)
    try:
        ips = fetch_tor()
    except Exception as e:  # noqa: BLE001 - any failure means "do not touch the rule"
        log(f"REFUSE: Tor list rejected: {e}")
        return 1
    old = rule_ips(rule)
    added, removed = set(ips) - old, old - set(ips)
    log(
        f"list={len(ips)} live={len(old)} added={len(added)} removed={len(removed)} active={rule.get('active')}"
    )
    if (
        not added
        and not removed
        and rule.get("active")
        and rule.get("name") == RULE_NAME
        and "--force" not in sys.argv
    ):
        log("unchanged")
        return 0
    if dry:
        log("dry run: would update")
        return 0
    groups = [
        {
            "conditions": [
                {"type": "ip_address", "op": "inc", "value": ips[i : i + CHUNK]}
            ]
        }
        for i in range(0, len(ips), CHUNK)
    ]
    value = {
        "name": RULE_NAME,
        "active": True,
        "conditionGroup": groups,
        "action": {"mitigate": {"action": "deny"}},
    }
    if rule.get("description"):
        value["description"] = rule["description"]
    api(
        "PATCH",
        "/v1/security/firewall/config/draft",
        {"action": "rules.update", "id": rule_id, "value": value},
    )
    cfg2 = api("GET", "/v1/security/firewall/config")
    if pending(cfg2) != 1:
        log(f"ABORT: draft holds {pending(cfg2)} changes (expected 1); discarding")
        api("DELETE", "/v1/security/firewall/config/draft")
        return 1
    api("POST", "/v1/security/firewall/config/draft/activate", {})
    after = live_rule(api("GET", "/v1/security/firewall/config"), rule_id)
    n = len(rule_ips(after))
    log(f"published: active={after.get('active')} ips={n}")
    return 0 if after.get("active") and n == len(ips) else 1


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as e:  # noqa: BLE001
        log(f"ERROR: {e}")
        sys.exit(1)
