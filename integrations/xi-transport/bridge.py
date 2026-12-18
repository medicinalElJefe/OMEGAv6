#!/usr/bin/env python3
"""OMEGA external conversation transport. Stdlib only; private issue inbox."""
import hashlib
import json
import os
import re
import sys
import urllib.error
import urllib.request

XI_URL = "https://room.xi-field.com/api/model-seats/relay"
MAX_REQUEST = 12000
MAX_RESPONSE = 18000
TITLE = "XI transport request"
CLAIM = "<!-- omega-xi-transport-v1:claimed -->"
RECEIPT = "<!-- omega-xi-transport-v1:receipt -->"

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

OPENER = urllib.request.build_opener(NoRedirect())

def digest(value):
    return hashlib.sha256(value).hexdigest()

def request(url, token, method="GET", payload=None, limit=MAX_RESPONSE):
    body = None if payload is None else json.dumps(payload, ensure_ascii=False).encode()
    req = urllib.request.Request(url, data=body, method=method, headers={
        "Authorization": "Bearer " + token,
        "Accept": "application/json",
        "Content-Type": "application/json",
        "User-Agent": "OMEGA-XI-Transport/1",
    })
    try:
        with OPENER.open(req, timeout=25) as response:
            data = response.read(limit + 1)
            return response.status, data[:limit], len(data) > limit
    except urllib.error.HTTPError as error:
        # Do not retain error bodies; they may contain sensitive information.
        return error.code, b"", False

def parse_request(body):
    if not isinstance(body, str) or len(body.encode()) > MAX_REQUEST + 1000:
        raise ValueError("invalid request size")
    obj = json.loads(body)
    if not isinstance(obj, dict) or obj.get("version") != 1:
        raise ValueError("invalid protocol")
    op = obj.get("operation")
    expected = {"version", "operation"} | ({"text"} if op == "reply" else set())
    if set(obj) != expected or op not in ("read", "status", "reply"):
        raise ValueError("invalid operation")
    if op == "reply":
        value = obj["text"]
        if not isinstance(value, str) or not value.strip() or len(value.encode()) > MAX_REQUEST:
            raise ValueError("invalid reply")
    return obj

def authorized(event, repo_name, actor_id):
    repo = event.get("repository") or {}
    issue = event.get("issue") or {}
    sender = event.get("sender") or {}
    owner = repo.get("owner") or {}
    author = issue.get("user") or {}
    return (
        event.get("action") == "opened"
        and repo.get("private") is True
        and repo.get("full_name") == repo_name
        and str(owner.get("id")) == actor_id
        and str(sender.get("id")) == actor_id
        and str(author.get("id")) == actor_id
        and issue.get("author_association") == "OWNER"
        and not issue.get("pull_request")
        and issue.get("title") == TITLE
        and type(issue.get("number")) is int
        and issue["number"] > 0
    )

def safe_json(obj):
    # Prevent markup, notification mentions, and command-like content in receipts.
    return (json.dumps(obj, ensure_ascii=True, separators=(",", ":"))
            .replace("@", "\\u0040").replace("<", "\\u003c")
            .replace(">", "\\u003e").replace("`", "\\u0060"))

def execute(event, repo_name, actor_id, seat_key, gh_token, api="https://api.github.com", transport=request):
    if not actor_id or not authorized(event, repo_name, actor_id):
        return "DENIED"
    issue = event["issue"]
    number = issue["number"]
    if not re.fullmatch(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+", repo_name):
        return "DENIED"
    if api != "https://api.github.com" or not gh_token:
        return "DENIED"
    root = f"{api}/repos/{repo_name}/issues/{number}"
    def gh(path="", method="GET", body=None, limit=2000000):
        status, raw, truncated = transport(root + path, gh_token, method, body, limit)
        if not 200 <= status < 300 or truncated:
            raise RuntimeError("GitHub operation failed")
        return json.loads(raw)
    def comment(body):
        return gh("/comments", "POST", {"body": body})
    # Read all pages: a previous claim cannot be bypassed by adding comments.
    page = 1
    while True:
        comments = gh(f"/comments?per_page=100&page={page}")
        if not isinstance(comments, list):
            raise RuntimeError("invalid comment response")
        if any(str(c.get("body", "")).startswith((CLAIM, RECEIPT)) for c in comments):
            return "ALREADY_CLAIMED"
        if len(comments) < 100:
            break
        page += 1
        if page > 100:
            return "DENIED"
    current = gh()
    if current.get("state") != "open" or current.get("body") != issue.get("body") or current.get("title") != TITLE:
        return "DENIED"
    try:
        obj = parse_request(issue.get("body"))
    except (ValueError, TypeError):
        comment(RECEIPT + "\n" + safe_json({"status": "INVALID_REQUEST"}))
        return "INVALID_REQUEST"
    # Never call the relay when no seat credential is provisioned.
    if not seat_key:
        comment(RECEIPT + "\n" + safe_json({"status": "CREDENTIAL_NOT_CONFIGURED"}))
        return "CREDENTIAL_NOT_CONFIGURED"
    if obj["operation"] == "reply" and seat_key in obj["text"]:
        comment(RECEIPT + "\n" + safe_json({"status": "SECRET_IN_REQUEST_DENIED"}))
        return "SECRET_IN_REQUEST_DENIED"
    op = obj["operation"]
    request_hash = digest(safe_json(obj).encode())
    # Durable claim BEFORE the external request; never automatically replay writes.
    claim = comment(CLAIM + "\n" + safe_json({"issue": number, "operation": op, "request_sha256": request_hash}))
    if not claim.get("id"):
        raise RuntimeError("claim not acknowledged")
    result = {"version": 1, "issue": number, "claim_id": claim["id"],
              "operation": op, "request_sha256": request_hash}
    try:
        status, raw, truncated = transport(
            XI_URL, seat_key, "POST" if op == "reply" else "GET",
            {"text": obj["text"]} if op == "reply" else None, MAX_RESPONSE)
        result["http_status"] = status
        result["truncated"] = truncated
        if 200 <= status < 300:
            result["status"] = "RELAY_HTTP_ACCEPTED" if op == "reply" else "RELAY_READ_OK"
            if op != "status":
                # Hash only sanitized bytes; no secret value can enter a receipt.
                clean = raw.decode("utf-8", errors="replace").replace(seat_key, "[REDACTED]")
                result["response"] = clean
                result["response_sha256"] = digest(clean.encode())
        else:
            result["status"] = "WRITE_OUTCOME_UNKNOWN" if op == "reply" else "RELAY_READ_FAILED"
    except Exception:
        result["status"] = "WRITE_OUTCOME_UNKNOWN" if op == "reply" else "RELAY_READ_FAILED"
    encoded = safe_json(result)
    if len(encoded.encode()) > 60000:
        result.pop("response", None)
        result.pop("response_sha256", None)
        result["response_omitted"] = True
        encoded = safe_json(result)
    comment(RECEIPT + "\n" + encoded)
    gh("", "PATCH", {"state": "closed"})
    return result["status"]

def main():
    with open(os.environ["GITHUB_EVENT_PATH"], encoding="utf-8") as f:
        event = json.load(f)
    state = execute(event, os.environ["GITHUB_REPOSITORY"],
                    os.environ.get("XI_ALLOWED_ACTOR_ID", ""),
                    os.environ.get("XI_MODEL_SEAT_KEY", ""),
                    os.environ.get("GITHUB_TOKEN", ""))
    print("OMEGA Xi transport:", state)
    return 0 if state in ("RELAY_HTTP_ACCEPTED", "RELAY_READ_OK", "ALREADY_CLAIMED", "DENIED") else 1

if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception:
        print("OMEGA Xi transport: FAILED_CLOSED; inspect private receipt or claim")
        sys.exit(1)
