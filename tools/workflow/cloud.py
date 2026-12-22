"""Cloudflare API access for the scene tools. Credentials stay in the host process."""
import hashlib
import json
import os
from functools import lru_cache
from urllib.parse import quote
from urllib.request import Request, urlopen
from urllib.error import HTTPError

BASE = "https://api.cloudflare.com/client/v4/accounts"
BUCKET = os.getenv("SCENE_BUCKET", "kowloon-scene-assets")
PREFIX = os.getenv("SCENE_VECTOR_PREFIX", "kowloon")


def request(url, body=None, method=None, content="application/json", binary=False):
    token = os.environ.get("CLOUDFLARE_API_TOKEN")
    if not token:
        raise ValueError("Set CLOUDFLARE_API_TOKEN for the scene tools")
    if body is not None and not isinstance(body, bytes):
        body = json.dumps(body).encode()
    headers = {"Authorization": "Bearer " + token, "Content-Type": content}
    try:
        with urlopen(Request(url, body, headers, method=method), timeout=90) as response:
            if binary:
                return response.read()
            result = json.load(response)
    except HTTPError as error:
        raise ValueError(f"Cloudflare {error.code}: {error.read(500).decode(errors='replace')}") from error
    if not result["success"]:
        raise ValueError(result["errors"])
    return result["result"]


@lru_cache
def account():
    key = os.getenv("CLOUDFLARE_ACCOUNT_ID")
    if not key:
        accounts = request(BASE)
        if len(accounts) != 1:
            raise ValueError("Set CLOUDFLARE_ACCOUNT_ID")
        key = accounts[0]["id"]
    return BASE + "/" + key


@lru_cache
def database():
    root = account() + "/d1/database"
    key = os.getenv("SCENE_D1_ID")
    if not key:
        name = os.getenv("SCENE_D1_NAME", "kowloon-scenes")
        matches = [d for d in request(root + "?name=" + quote(name)) if d["name"] == name]
        if len(matches) != 1:
            raise ValueError("Check SCENE_D1_NAME and D1 access")
        key = matches[0]["uuid"]
    return root + "/" + key + "/raw"


def query(sql):
    return [item["results"] for item in request(database(), {"sql": sql})]


def object_url(digest):
    if len(digest) != 64 or any(c not in "0123456789abcdef" for c in digest):
        raise ValueError("Invalid object digest")
    return account() + "/r2/buckets/" + BUCKET + "/objects/" + digest


def upload(path, digest):
    data = path.read_bytes()
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError("Asset changed during upload")
    request(object_url(digest), data, "PUT", "application/octet-stream")


def download(digest):
    data = request(object_url(digest), binary=True)
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError("Asset hash mismatch")
    return data


def vector_url(kind):
    return account() + "/vectorize/v2/indexes/" + PREFIX + "-" + kind


def upsert(kind, entries):
    data = "".join(json.dumps(dict(id=k, values=v)) + "\n" for k, v in entries)
    request(vector_url(kind) + "/upsert", data.encode(), content="application/x-ndjson")


def nearest(kind, vector, count):
    result = request(vector_url(kind) + "/query", {"vector": vector, "topK": min(count, 100)})
    return {match["id"]: match["score"] for match in result["matches"]}
