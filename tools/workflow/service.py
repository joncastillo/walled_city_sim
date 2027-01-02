"""Database, file and vector access for the scene tools. Credentials stay in the host process."""
import base64
import gzip
import hashlib
import ipaddress
import json
import os
import re
import sys
from urllib.error import HTTPError
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

# Tailscale encrypts traffic to these addresses.
TAILSCALE = ipaddress.ip_network("100.64.0.0/10")


def private(host):
    try:
        address = ipaddress.ip_address(host)
        return address.is_private or address in TAILSCALE
    except ValueError:
        return "." not in host  # A plain name such as localhost or a container.


def login():
    """Return the address, username and password. Apps opened before the login was saved miss it."""
    names = ["SCENE_DB_" + k for k in ("URL", "USER", "PASSWORD")]
    values = [os.getenv(n) for n in names]
    if sys.platform == "win32" and not any(values):
        import winreg
        try:
            with winreg.OpenKey(winreg.HKEY_CURRENT_USER, "Environment") as key:
                values = [winreg.QueryValueEx(key, n)[0] for n in names]
        except OSError:
            pass
    return values


def request(path, body=None, method=None):
    url, user, password = login()
    if not url or not user or not password:
        raise ValueError("Set SCENE_DB_URL, SCENE_DB_USER and SCENE_DB_PASSWORD")
    parts = urlsplit(url)
    if parts.scheme != "https" and not (parts.scheme == "http" and private(parts.hostname)):
        raise ValueError("Use https for SCENE_DB_URL outside the local network")
    if body is not None and not isinstance(body, bytes):
        body = json.dumps(body).encode()
    headers = {
        "Authorization": "Basic " + base64.b64encode(f"{user}:{password}".encode()).decode(),
        "Content-Type": "application/octet-stream" if method == "PUT" else "application/json",
        "Accept-Encoding": "gzip",
        "User-Agent": "scene-tools",
    }

    def read(response):
        data = response.read()
        return gzip.decompress(data) if response.headers.get("Content-Encoding") == "gzip" else data

    try:
        with urlopen(Request(url.rstrip("/") + path, body, headers, method=method), timeout=90) as response:
            return read(response)
    except HTTPError as error:
        raise ValueError(f"Scene service {error.code}: {read(error)[:500].decode(errors='replace')}") from error


def query(sql, *, map_name=None):
    if map_name is not None and not re.fullmatch(r"[a-z0-9][a-z0-9-]{0,63}",map_name):
        raise ValueError("Check the map ID")
    path = "/raw" if map_name is None else "/maps/"+map_name+"/raw"
    return [item["results"] for item in json.loads(request(path, {"sql": sql}))["result"]]


def file_path(digest):
    if len(digest) != 64 or any(c not in "0123456789abcdef" for c in digest):
        raise ValueError("Invalid file digest")
    return "/files/" + digest


def upload(path, digest):
    data = path.read_bytes()
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError("Asset changed during upload")
    request(file_path(digest), data, "PUT")


def download(digest):
    data = request(file_path(digest))
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError("Asset hash mismatch")
    return data


def upsert(kind, entries):
    request(f"/vectors/{kind}/upsert", {"entries": entries})


def nearest(kind, vector, count):
    return json.loads(request(f"/vectors/{kind}/nearest", {"vector": vector, "count": count}))["result"]


def vector(kind, digest):
    return json.loads(request(f"/vectors/{kind}/get", {"digest": digest}))["result"]
