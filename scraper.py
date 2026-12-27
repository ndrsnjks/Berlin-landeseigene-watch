#!/usr/bin/env python3
"""
Wohnungs-Watch: monitors https://www.inberlinwohnen.de/wohnungsfinder for new
listings matching the filters in config.json and posts them to a Telegram channel.

Can be run locally or through a manually dispatched GitHub Actions workflow.
Runtime state is kept in these files:
  seen.json      - listing IDs already processed
  telegram.json  - non-sensitive notification status
  options.json   - district/company filter options (for the admin site form)

The wohnungsfinder page embeds every listing of the current page as a JSON array
inside a Livewire wire:snapshot attribute; we extract that (DOM fallback included).
"""

import html as html_module
import json
import os
import re
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

import requests
from bs4 import BeautifulSoup

BASE_DIR = Path(__file__).parent
CONFIG_FILE = BASE_DIR / "config.json"
SEEN_FILE = BASE_DIR / "seen.json"
TELEGRAM_FILE = BASE_DIR / "telegram.json"
OPTIONS_FILE = BASE_DIR / "options.json"

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
    ),
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "de-DE,de;q=0.9,en;q=0.8",
}

TOTAL_RE = re.compile(r"Wir haben ([\d.]+) Wohnungen")
TG_API = "https://api.telegram.org/bot{token}/{method}"


def load_config() -> dict:
    cfg = json.loads(CONFIG_FILE.read_text(encoding="utf-8"))
    cfg.setdefault("base_url", "https://www.inberlinwohnen.de/wohnungsfinder")
    cfg.setdefault("max_pages", 60)
    cfg.setdefault("page_delay_seconds", 1.0)
    cfg.setdefault("notify_on_first_run", False)
    cfg.setdefault("seen_ttl_days", 30)
    cfg.setdefault("filters", {})
    cfg.setdefault("query", {})
    return cfg


def build_params(cfg: dict) -> dict:
    """Map high-level filters to the site's q[...] GET params, then apply raw overrides."""
    f = cfg["filters"]
    params: dict = {}
    scalar_map = {
        "rent_net_min": "q[rent_net][min]",
        "rent_net_max": "q[rent_net][max]",
        "rent_total_min": "q[rent_total][min]",
        "rent_total_max": "q[rent_total][max]",
        "rooms_min": "q[rooms][min]",
        "rooms_max": "q[rooms][max]",
        "area_min": "q[area][min]",
        "area_max": "q[area][max]",
        "level_min": "q[level][min]",
        "level_max": "q[level][max]",
        "wbs": "q[wbs]",  # "" = all, "1" = WBS required, "0" = only without WBS
        "sort": "q[sort]",  # e.g. "created_at.desc"
    }
    for key, param in scalar_map.items():
        if f.get(key) not in (None, ""):
            params[param] = f[key]
    for d in f.get("districts") or []:
        params.setdefault("q[district][]", []).append(d)
    for c in f.get("companies") or []:
        params.setdefault("q[company][]", []).append(c)
    for k, v in cfg["query"].items():
        params[k] = v
    return params


# ---------------------------------------------------------------- parsing

def extract_flats_from_json(text: str) -> dict:
    text = html_module.unescape(text)
    flats = {}
    decoder = json.JSONDecoder()
    for m in re.finditer(r'\[\{"id":\d+,', text):
        try:
            arr, _ = decoder.raw_decode(text[m.start():])
        except json.JSONDecodeError:
            continue
        if not isinstance(arr, list):
            continue
        for item in arr:
            if isinstance(item, dict) and item.get("id") and item.get("deeplink"):
                flats[item["id"]] = item
    return flats


LABEL_MAP = {
    "Adresse": "address_text",
    "Zimmeranzahl": "rooms",
    "Wohnfläche": "area",
    "Kaltmiete": "rent_net",
    "Nebenkosten": "extra_costs",
    "Gesamtmiete": "rent_total",
    "WBS": "wbs_text",
    "Bezugsfertig ab": "ready",
    "Eingestellt am": "listed",
}


def extract_flats_from_dom(text: str) -> dict:
    soup = BeautifulSoup(text, "html.parser")
    flats = {}
    for row in soup.select("div.results__row"):
        btn = row.select_one('[wire\\:click*="flatClicked"]')
        if not btn:
            continue
        m = re.search(r'"id":(\d+)', btn.get("wire:click", ""))
        if not m:
            continue
        flat = flats.setdefault(int(m.group(1)), {"id": int(m.group(1))})
        for dt in row.find_all("dt"):
            dd = dt.find_next_sibling("dd")
            if dd is None:
                continue
            key = LABEL_MAP.get(dt.get_text(strip=True).rstrip(":"))
            if key and key not in flat:
                flat[key] = dd.get_text(" ", strip=True)
        if "address_text" not in flat:
            flat["address_text"] = btn.get_text(" ", strip=True)
    return flats


def extract_attr_labels(text: str) -> dict:
    """flat-attribute id -> label, from the searchFilters JSON embedded in the page
    (the attributes control is a checkbox group, so labels are not in <select>s)."""
    text = html_module.unescape(text)
    labels: dict = {}
    dec = json.JSONDecoder()
    for m in re.finditer(r'"name":"flatAttributes"', text):
        seg = text[m.end():m.end() + 6000]
        i = seg.find('"options"')
        if i < 0:
            continue
        j = seg.find("[", i)
        if j < 0:
            continue
        try:
            arr, _ = dec.raw_decode(seg[j:])
        except json.JSONDecodeError:
            continue
        if isinstance(arr, list):
            for item in arr:
                if isinstance(item, dict) and "s" not in item:
                    labels.update({str(k): v for k, v in item.items()})
    return labels


def extract_options(text: str) -> dict:
    """Filter options from the search form selects (districts, companies) plus
    flat-attribute labels from the embedded searchFilters JSON."""
    soup = BeautifulSoup(text, "html.parser")
    out = {"districts": [], "companies": [], "flatAttributes": []}
    for sel in soup.find_all("select"):
        name = f"{sel.get('name') or ''} {sel.get('id') or ''}".lower()
        opts = [
            {"id": o.get("value"), "name": o.get_text(strip=True)}
            for o in sel.find_all("option")
            if o.get("value")
        ]
        if "district" in name and opts:
            out["districts"] = opts
        if "company" in name and opts:
            out["companies"] = opts
    labels = extract_attr_labels(text)
    out["flatAttributes"] = [{"id": k, "name": v} for k, v in sorted(labels.items(), key=lambda kv: int(kv[0]))]
    return out


def flatten_attr_ids(obj, out: list) -> None:
    """Recursively collect flat_attribute_id values from the nested Laravel
    attributes structure (lists of lists of pivot dicts with {'s': 'arr'} markers)."""
    if isinstance(obj, dict):
        if obj.get("flat_attribute_id") is not None:
            out.append(obj["flat_attribute_id"])
        for v in obj.values():
            flatten_attr_ids(v, out)
    elif isinstance(obj, list):
        for v in obj:
            flatten_attr_ids(v, out)


def parse_total(text: str):
    m = TOTAL_RE.search(text)
    return int(m.group(1).replace(".", "")) if m else None


def fetch_page(base_url: str, params: dict, page: int) -> str:
    p = dict(params)
    if page > 1:
        p["page"] = page
    resp = requests.get(base_url, params=p, headers=HEADERS, timeout=30)
    resp.raise_for_status()
    return resp.text


def get_all_flats(cfg: dict) -> tuple[dict, int | None, str]:
    """Returns (flats, total, first_page_html)."""
    params = build_params(cfg)
    max_pages = int(os.environ.get("MAX_PAGES", cfg["max_pages"]))
    delay = float(os.environ.get("PAGE_DELAY", cfg["page_delay_seconds"]))
    flats: dict = {}
    total = None
    first_html = ""
    for page in range(1, max_pages + 1):
        text = fetch_page(cfg["base_url"], params, page)
        if page == 1:
            first_html = text
            total = parse_total(text)
            print(f"[info] server reports {total} matching listings")
        page_flats = extract_flats_from_json(text) or extract_flats_from_dom(text)
        if not page_flats:
            print(f"[info] page {page}: no listings parsed, stopping")
            break
        flats.update(page_flats)
        print(f"[info] page {page}: {len(page_flats)} listings (total collected: {len(flats)})")
        if total and len(flats) >= total:
            break
        time.sleep(delay)
    return flats, total, first_html


# ---------------------------------------------------------------- state

def load_seen() -> dict:
    if SEEN_FILE.exists():
        try:
            return json.loads(SEEN_FILE.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            return {}
    return {}


def save_json(path: Path, obj) -> None:
    path.write_text(json.dumps(obj, ensure_ascii=False, indent=2, sort_keys=True) + "\n", encoding="utf-8")


# ---------------------------------------------------------------- telegram

def tg_api(token: str, method: str, data: dict) -> dict:
    try:
        resp = requests.post(TG_API.format(token=token, method=method), data=data, timeout=15)
        payload = resp.json()
    except (requests.RequestException, ValueError) as exc:
        raise RuntimeError(f"telegram {method} request failed ({type(exc).__name__})") from None
    if not payload.get("ok"):
        raise RuntimeError(f"telegram {method} failed: {payload.get('description')}")
    return payload["result"]


def resolve_telegram() -> tuple[dict, str | None]:
    """Resolve notification settings and write non-sensitive status."""
    token = os.environ.get("TELEGRAM_BOT_TOKEN", "")
    channel = os.environ.get("TELEGRAM_CHAT_ID", "").strip()
    info = {
        "updated": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "ok": False,
    }
    chat_id = None
    if not token:
        info["error"] = "TELEGRAM_BOT_TOKEN secret not set"
    elif not channel:
        info["error"] = "TELEGRAM_CHAT_ID secret not set"
    else:
        try:
            chat = tg_api(token, "getChat", {"chat_id": channel})
            chat_id = str(chat.get("id") or channel)
            info["ok"] = True
        except Exception:  # noqa: BLE001
            info["error"] = "Telegram setup failed"
    save_json(TELEGRAM_FILE, info)
    print(f"[info] telegram status: ok={info['ok']} {info.get('error', '')}")
    return info, chat_id


def esc(s) -> str:
    return html_module.escape(str(s or ""))


def de_num(s):
    """Parse numbers from both formats: JSON uses dot-decimal ('328.50'),
    DOM text uses German ('1.234,56 €'). Comma present -> German format."""
    if s is None:
        return None
    s = str(s).replace("€", "").replace("m²", "").replace("\xa0", "").strip()
    if "," in s:
        s = s.replace(".", "").replace(",", ".")
    try:
        return float(s)
    except ValueError:
        return None


def de_fmt(v) -> str:
    """Format a number German-style: 42.42 -> '42,42'."""
    return f"{v:g}".replace(".", ",")


def de_money(v) -> str:
    return f"{v:,.2f} €".replace(",", "X").replace(".", ",").replace("X", ".")


def format_telegram(f: dict, attr_labels: dict | None = None) -> str:
    """Channel message: title as link + basic info (no energy fields)."""
    addr = (f.get("address") or [{}])[0]
    district = (addr.get("district") or [{}])[0]
    main_district = (district.get("main_district") or [{}])[0]
    company = (f.get("company") or [{}])[0].get("name", "")

    street = f"{addr.get('street_name', '')} {addr.get('street_number', '')}".strip()
    ortsteil = (district.get("name") or "").strip()
    bezirk = (main_district.get("name") or "").strip()
    place = ortsteil or bezirk
    if ortsteil and bezirk and bezirk.lower() not in ortsteil.lower():
        place = f"{ortsteil} ({bezirk})"
    address = ", ".join(p for p in [
        street,
        f"{addr.get('zip_code', '')} {place}".strip(),
    ] if p) or f.get("address_text") or "Adresse unbekannt"

    rent_net = de_num(f.get("rent_net"))
    extra = de_num(f.get("extra_costs"))
    heating = de_num(f.get("heating_costs"))
    rent_total = de_num(f.get("rent_total")) or ((rent_net or 0) + (extra or 0) + (heating or 0) or None)
    rooms = de_num(f.get("rooms"))
    area = de_num(f.get("area"))

    wbs_required = f.get("wbs_required")
    wbs_text = f.get("wbs_text") or ("WBS erforderlich" if wbs_required else "nicht erforderlich" if wbs_required is not None else "")

    level = f.get("level")
    levels_total = f.get("levels_total")
    etage = f"{level} von {levels_total}" if level is not None and levels_total else ""

    heating_type = f.get("heating_type") or f.get("heating") or ""
    energy_source = f.get("main_source_of_energy") or ""
    if heating_type and energy_source and energy_source.lower() not in heating_type.lower():
        heizung = f"{heating_type} ({energy_source})"
    else:
        heizung = heating_type or energy_source

    attr_ids: list = []
    flatten_attr_ids(f.get("attributes") or f.get("flat_attributes") or [], attr_ids)
    if attr_labels:
        attrs = [attr_labels.get(str(i), str(i)) for i in attr_ids]
    else:
        attrs = [str(i) for i in attr_ids]
    attrs = [a for a in attrs if a and "energie" not in a.lower()]

    ready = f.get("ready_for_occupancy") or f.get("ready") or ""

    lines = [
        f'<a href="{esc(f.get("deeplink", ""))}"><b>{esc(f.get("title") or address)}</b></a>',
        esc(address),
        f"{de_fmt(rooms)} Zimmer · {de_fmt(area)} m²" if rooms and area else "",
        f"Kaltmiete {de_money(rent_net)}" if rent_net else "",
        f"Nebenkosten {de_money(extra)}" if extra else "",
        f"Gesamtmiete {de_money(rent_total)}" if rent_total else "",
        " · ".join(p for p in [f"WBS: {wbs_text}" if wbs_text else "", f"Etage {etage}" if etage else "",
                               f"{f.get('bathrooms')} Bad" if f.get("bathrooms") else "",
                               f"Baujahr {f.get('construction_year')}" if f.get("construction_year") else ""] if p),
        f"Heizung: {heizung}" if heizung else "",
        f"Bezugsfertig ab {ready}" if ready else "",
        " · ".join(str(a) for a in attrs),
        company,
    ]
    return "\n".join(l for l in lines if l)


def notify_telegram_channel(token: str, chat_id, f: dict, attr_labels: dict | None = None) -> None:
    tg_api(token, "sendMessage", {
        "chat_id": chat_id,
        "text": format_telegram(f, attr_labels),
        "parse_mode": "HTML",
        "disable_web_page_preview": "false",
    })


def notify_ntfy(topic: str, title: str, body: str, click: str = "") -> None:
    headers = {"Title": title[:80], "Priority": "high"}
    if click:
        headers["Click"] = click
    requests.post(f"https://ntfy.sh/{topic}", data=body.encode("utf-8"), headers=headers, timeout=15)


# ---------------------------------------------------------------- main

def main() -> int:
    cfg = load_config()
    seen = load_seen()
    was_empty = not seen

    tg_token = os.environ.get("TELEGRAM_BOT_TOKEN", "")
    _, tg_chat_id = resolve_telegram()

    try:
        flats, total, first_html = get_all_flats(cfg)
    except requests.RequestException as exc:
        print(f"[error] could not fetch wohnungsfinder ({type(exc).__name__})", file=sys.stderr)
        return 0  # keep old state, retry next run

    attr_labels: dict = {}
    if first_html:
        opts = extract_options(first_html)
        save_json(OPTIONS_FILE, opts)
        attr_labels = {str(o["id"]): o["name"] for o in opts.get("flatAttributes", [])}

    if not flats:
        print("[warn] no listings parsed at all — site layout may have changed; keeping old state", file=sys.stderr)
        return 0

    # Some companies set the WBS attribute wrong; when filtering "without WBS",
    # also drop listings whose title says "mit WBS".
    if str(cfg["filters"].get("wbs")) == "0":
        before = len(flats)
        flats = {fid: f for fid, f in flats.items()
                 if not re.search(r"mit\s+wbs", str(f.get("title") or ""), re.IGNORECASE)}
        excluded = before - len(flats)
        if excluded:
            print(f"[info] excluded {excluded} listing(s) with 'mit WBS' in title (wbs=0 filter)")

    # Ortsteil (Stadtteil) filter: match by the listing's district name (client-side,
    # the site only offers Bezirk-level filtering server-side). A listing WITHOUT an
    # Ortsteil still passes if its Bezirk is among the selected ones.
    ortsteile = [str(o) for o in (cfg["filters"].get("ortsteile") or [])]
    if ortsteile:
        before = len(flats)
        keep_names = set(ortsteile)
        bez_ids = {str(d) for d in (cfg["filters"].get("districts") or [])}

        def ortsteil_ok(f):
            a = (f.get("address") or [{}])[0]
            d = (a.get("district") or [{}])[0]
            if d.get("name"):
                return d["name"] in keep_names
            md = (d.get("main_district") or [{}])[0]
            return bool(bez_ids) and str(md.get("id")) in bez_ids

        flats = {fid: f for fid, f in flats.items() if ortsteil_ok(f)}
        print(f"[info] ortsteil filter kept {len(flats)}/{before}")

    new_flats = [f for fid, f in flats.items() if str(fid) not in seen]
    print(f"[info] {len(flats)} current, {len(seen)} seen, {len(new_flats)} new")

    if was_empty and not cfg["notify_on_first_run"]:
        print(f"[info] first run: marking {len(flats)} existing listings as seen, no notifications")
    else:
        ntfy_topic = os.environ.get("NTFY_TOPIC", "")
        for f in sorted(new_flats, key=lambda x: str(x.get("created_at", ""))):
            if tg_token and tg_chat_id:
                try:
                    notify_telegram_channel(tg_token, tg_chat_id, f, attr_labels)
                except Exception as exc:  # noqa: BLE001
                    print(f"[warn] telegram post failed ({type(exc).__name__})", file=sys.stderr)
            elif ntfy_topic:
                try:
                    title, body = f.get("title") or "Neue Wohnung", format_telegram(f)
                    notify_ntfy(ntfy_topic, title, body, f.get("deeplink", ""))
                except requests.RequestException as exc:
                    print(f"[warn] ntfy failed ({type(exc).__name__})", file=sys.stderr)

    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    for fid in flats:
        seen.setdefault(str(fid), now)
    ttl = int(cfg["seen_ttl_days"]) * 86400
    cutoff = datetime.now(timezone.utc).timestamp() - ttl
    seen = {k: v for k, v in seen.items() if datetime.fromisoformat(v).timestamp() >= cutoff}
    save_json(SEEN_FILE, seen)
    print(f"[info] seen.json now holds {len(seen)} ids")
    return 0


if __name__ == "__main__":
    sys.exit(main())
