#!/usr/bin/env python3
"""Audit references offline by default. See review/checking-links.md."""
import argparse
import csv
import datetime
import ipaddress
import json
import re
import socket
import ssl
import subprocess
import time
from collections import Counter
from contextlib import closing
from http.client import HTTPException, HTTPSConnection
from pathlib import Path
from urllib.parse import quote, unquote, urldefrag, urljoin, urlsplit

ROOT = Path(__file__).resolve().parents[1]
SNAPSHOT = ROOT / "review/link-audit.csv"
FIELDS = ["Result", "HTTP", "URL", "Record or observation", "Evidence", "Files"]
REGISTRIES = {"Crossref": "https://api.crossref.org/works/", "DataCite": "https://api.datacite.org/dois/"}
PENDING = "Needs review"


def load_snapshot():
    rows = {}
    with SNAPSHOT.open(encoding="utf-8", newline="") as stream:
        reader = csv.DictReader(stream, strict=True)
        if reader.fieldnames != FIELDS:
            raise ValueError(f"Unexpected columns in {SNAPSHOT}")
        for row in reader:
            if None in row or None in row.values() or not row["URL"] or row["URL"] in rows:
                raise ValueError(f"Malformed or duplicate row at line {reader.line_num}")
            rows[row["URL"]] = row
    return rows


def refresh(rows, inventory):
    # Keep manual observations and ordering. Never transfer evidence across a URL change.
    added = inventory.keys() - rows.keys()
    retired = rows.keys() - inventory.keys()
    for url in sorted(retired):
        print("Retired", url)
        del rows[url]
    for url in sorted(added):
        rows[url] = {"URL": url, "Result": PENDING}
    for url, row in rows.items():
        row["Files"] = inventory[url]
    temp = SNAPSHOT.with_suffix(".csv.new")
    with temp.open("x", encoding="utf-8", newline="") as stream:
        writer = csv.DictWriter(stream, FIELDS, lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows.values())
    temp.replace(SNAPSHOT)
    print(f"Refreshed file locations. Added {len(added)}, retired {len(retired)}. No network checks.")


def doi_of(url):
    parts = urlsplit(url)
    if parts.hostname in ("doi.org", "dx.doi.org"):
        doi = unquote(parts.path[1:])
        if not re.fullmatch(r"10\.\d{4,9}/\S+", doi):
            raise ValueError(f"Invalid DOI resolver URL {url}")
        return doi.lower()
    return ""


def check_snapshot(rows, inventory):
    issues = []
    for url in sorted(rows.keys() | inventory.keys()):
        row = rows.get(url)
        if not row:
            issues.append(f"New URL in {inventory[url]} — {url}")
            continue
        if url not in inventory:
            issues.append(f"Retired URL — {url}")
        elif inventory[url] != row["Files"]:
            issues.append(f"Update Files to {inventory[url]} — {url}")
        if row["Result"] == PENDING:
            print(PENDING, url)
        elif not row["Result"].strip() or not row["Record or observation"].strip():
            issues.append(f"Incomplete observation — {url}")
        elif not re.fullmatch(r"[1-5]\d\d|Connection failed", row["HTTP"]):
            issues.append(f"Invalid HTTP observation — {url}")
        if row["Result"] == "DOI registered":
            doi = doi_of(url)
            if not doi or unquote(row["Evidence"]).lower() not in {base + doi for base in REGISTRIES.values()}:
                issues.append(f"Registration evidence differs from DOI — {url}")
    return issues


def references(inventory):
    # The generator already validates IDs, ISBN checksums, citations and all export formats.
    subprocess.run(["node", "tools/build-library.mjs", "--check"], cwd=ROOT, check=True)
    readings = json.loads((ROOT / "data/library.json").read_text(encoding="utf-8"))
    refs = {}
    for record in readings:
        url = record["url"]
        if "sources.html" not in inventory.get(url, "").split(" | "):
            raise ValueError(f"{record['id']} lacks a publication link in sources.html — {url}")
        if doi_of(url) != record.get("doi", "").lower():
            raise ValueError(f"{record['id']} DOI differs from its link — {url}")
        refs[url] = record
    for url, files in inventory.items():
        if doi_of(url) and "sources.html" in files.split(" | "):
            refs.setdefault(url, {"id": "sources.html", "doi": doi_of(url)})
    return refs


# Only publication HEAD requests and bounded registry JSON. Check every redirect
# before connecting and use the exact public address that passed validation.
def allowed(url):
    parts = urlsplit(url)
    host = parts.hostname or ""
    media = r"\.(?:mp[34]|m4[av]|web[mp]|wav|mov|ogg|flac|aac|midi?|mxl|musicxml|m3u8|jpg|jpeg|png|gif|svg)$"
    return (parts.scheme == "https" and "." in host and not parts.username and not parts.password
            and parts.port in (None, 443) and not re.search(media, unquote(parts.path), re.I)
            and not re.search(r"(^|\.)(youtube|youtu|spotify|vimeo|imslp|musescore)\.", host))


class Client:
    def __init__(self):
        self.next_request = 0
        self.paused = set()
        self.tls = ssl.create_default_context()

    def request(self, url, metadata=False):
        for _ in range(6):
            parts = urlsplit(url)
            host = parts.hostname
            if not allowed(url) or (metadata and not url.startswith(tuple(REGISTRIES.values()))):
                raise ValueError("outside permitted destinations")
            if host in self.paused:
                raise ValueError(f"{host} paused after rate limit")
            time.sleep(max(0, self.next_request - time.monotonic()))
            self.next_request = time.monotonic() + 1
            address = socket.getaddrinfo(host, 443, type=socket.SOCK_STREAM)[0][4][0]
            if not ipaddress.ip_address(address).is_global:
                raise ValueError("non-public destination")
            headers = {"User-Agent": "WilisVeilReferences/1.0 (+https://wilis-veil.sinaida.eu/)"}
            target = parts.path or "/"
            if parts.query:
                target += "?" + parts.query
            conn = HTTPSConnection(host, timeout=10, context=self.tls)
            with closing(conn), socket.create_connection((address, 443), timeout=10) as raw:
                conn.sock = self.tls.wrap_socket(raw, server_hostname=host)
                conn.request("GET" if metadata else "HEAD", target, headers=headers)
                with conn.getresponse() as response:
                    status = response.status
                    if status == 429 or response.getheader("Retry-After"):
                        self.paused.add(host)
                    if status in (301, 302, 303, 307, 308) and response.getheader("Location"):
                        url = urljoin(url, response.getheader("Location"))
                        continue
                    data = None
                    if metadata and status == 200:
                        content = response.headers.get_content_type()
                        if content != "application/json" and not content.endswith("+json"):
                            raise ValueError("unexpected registry response")
                        data = json.loads(response.read(2_000_000))
                    return status, url, data
        raise ValueError("too many redirects")


def registration(client, doi):
    for registry, base in REGISTRIES.items():
        status, _, data = client.request(base + quote(doi, safe="/"), metadata=True)
        if status == 404:
            continue
        if status != 200:
            raise ValueError(f"{registry} HTTP {status}")
        if registry == "Crossref":
            item = data["message"]
            identifier, title = item["DOI"], item["title"][0]
        else:
            item = data["data"]["attributes"]
            identifier, title = item["doi"], item["titles"][0]["title"]
        if identifier.lower() != doi.lower():
            raise ValueError(f"{registry} returned a different DOI")
        return f"{registry} registered — {' '.join(title.split())}"
    raise ValueError("no matching Crossref or DataCite record")


def report(refs, rows, live):
    client = Client() if live else None
    outcomes = Counter()
    for url, record in refs.items():
        row = rows.get(url, {})
        doi = record.get("doi")
        identifiers = "".join(f" · {key.upper()} {record[key]}" for key in ("doi", "isbn") if record.get(key))
        title = record.get("title", row.get("Record or observation", ""))
        print(f"\n{record['id']}{identifiers} — {title}\n  {url}")
        print(f"  Snapshot {row.get('HTTP') or 'unchecked'} · {row.get('Result', PENDING)}")
        if row.get("Evidence"):
            print("  Evidence", row["Evidence"])
        if not client:
            continue
        if record.get("genre") == "Score" or not allowed(url):
            print("  Skipped")
            outcomes["skipped"] += 1
            continue
        try:
            start = urldefrag(url).url
            status, final, _ = client.request(start)
            print(f"  HEAD {status}" + (f" → {final}" if final != start else ""))
            outcomes["HTTP 200" if status == 200 else "review HTTP"] += 1
        except (HTTPException, OSError, ValueError) as error:
            print(f"  Review access — {error}")
            outcomes["inconclusive"] += 1
        if doi:
            try:
                print(" ", registration(client, doi))
                outcomes["registered"] += 1
            except (HTTPException, OSError, ValueError, KeyError, TypeError, IndexError, AttributeError) as error:
                print(f"  Review DOI — {error}")
                outcomes["review DOI"] += 1
    if live:
        print("\nLive results ·", ", ".join(f"{n} {key}" for key, n in outcomes.items()))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--refresh", action="store_true", help="update snapshot file locations offline")
    mode.add_argument("--report", action="store_true", help="list scholarly records and historical access")
    mode.add_argument("--live", nargs="?", const="all", metavar="READING_ID", help="check publication headers and DOI metadata")
    args = parser.parse_args()
    links = json.loads(subprocess.check_output(["node", "tools/list-links.mjs"], cwd=ROOT))
    inventory = {item["url"]: " | ".join(item["files"]) for item in links}
    refs = references(inventory)
    rows = load_snapshot()
    if args.refresh:
        refresh(rows, inventory)
    issues = check_snapshot(rows, inventory)
    print(f"{len(inventory)} public URLs · {len(rows)} snapshot rows · {sum(bool(doi_of(u)) for u in refs)} DOI links")
    if args.report or args.live:
        if args.live:
            print("Live check", datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"))
            if args.live != "all":
                refs = {u: r for u, r in refs.items() if r["id"] == args.live and args.live.startswith("reading-")}
                if not refs:
                    parser.error("unknown reading ID")
        report(refs, rows, args.live)
    for issue in issues:
        print(issue)
    print(f"{len(issues)} local issues · {sum(r['Result'] == PENDING for r in rows.values())} awaiting review")
    return int(bool(issues))


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (csv.Error, OSError, ValueError, subprocess.CalledProcessError) as error:
        raise SystemExit(str(error))
