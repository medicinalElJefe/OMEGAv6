import json
import unittest
import bridge

KEY = "fake-seat-token"
TOKEN = "fake-github-token"
REPO = "owner/private-inbox"

def event(operation="read", text=None):
    body = {"version": 1, "operation": operation}
    if text is not None:
        body["text"] = text
    return {"action": "opened", "repository": {"private": True, "full_name": REPO, "owner": {"id": 42}},
            "sender": {"id": 42}, "issue": {"number": 7, "title": bridge.TITLE,
            "author_association": "OWNER", "user": {"id": 42}, "body": json.dumps(body)}}

class Fake:
    def __init__(self, e):
        self.issue = dict(e["issue"], state="open")
        self.comments = []
        self.calls = []
        self.status = 200
        self.fail = False
        self.truncated = False
    def __call__(self, url, token, method, payload, limit):
        if url == bridge.XI_URL:
            self.calls.append((method, payload, token))
            if self.fail:
                raise TimeoutError()
            return self.status, b'{"message":"hello fake-seat-token @everyone"}', self.truncated
        assert token == TOKEN
        if "/comments?" in url:
            return 200, json.dumps(self.comments).encode(), False
        if url.endswith("/comments"):
            item = {"id": len(self.comments)+1, **payload}
            self.comments.append(item)
            return 201, json.dumps(item).encode(), False
        if method == "PATCH":
            self.issue.update(payload)
        return 200, json.dumps(self.issue).encode(), False

def run(e, f, key=KEY):
    return bridge.execute(e, REPO, "42", key, TOKEN, transport=f)

class BridgeTests(unittest.TestCase):
    def test_read(self):
        e = event(); f = Fake(e)
        self.assertEqual(run(e, f), "RELAY_READ_OK")
        self.assertEqual(f.calls, [("GET", None, KEY)])
        self.assertNotIn(KEY, f.comments[-1]["body"])
        self.assertNotIn("@everyone", f.comments[-1]["body"])
        self.assertEqual(f.issue["state"], "closed")
    def test_status(self):
        e = event("status"); f = Fake(e)
        self.assertEqual(run(e, f), "RELAY_READ_OK")
        self.assertNotIn("response_sha256", f.comments[-1]["body"])
    def test_reply_once(self):
        e = event("reply", "hello"); f = Fake(e)
        self.assertEqual(run(e, f), "RELAY_HTTP_ACCEPTED")
        self.assertEqual(run(e, f), "ALREADY_CLAIMED")
        self.assertEqual(f.calls, [("POST", {"text": "hello"}, KEY)])
    def test_timeout_no_retry(self):
        e = event("reply", "hello"); f = Fake(e); f.fail = True
        self.assertEqual(run(e, f), "WRITE_OUTCOME_UNKNOWN")
        self.assertEqual(run(e, f), "ALREADY_CLAIMED")
        self.assertEqual(len(f.calls), 1)
    def test_non_success_no_retry(self):
        e = event("reply", "hello"); f = Fake(e); f.status = 503
        self.assertEqual(run(e, f), "WRITE_OUTCOME_UNKNOWN")
        self.assertEqual(run(e, f), "ALREADY_CLAIMED")
    def test_public_denied(self):
        e = event(); e["repository"]["private"] = False; f = Fake(e)
        self.assertEqual(run(e, f), "DENIED")
        self.assertEqual(f.calls, [])
    def test_sender_denied(self):
        e = event(); e["sender"]["id"] = 43; f = Fake(e)
        self.assertEqual(run(e, f), "DENIED")
    def test_changed_body_denied(self):
        e = event(); f = Fake(e); f.issue["body"] = "changed"
        self.assertEqual(run(e, f), "DENIED")
    def test_missing_secret(self):
        e = event(); f = Fake(e)
        self.assertEqual(run(e, f, ""), "CREDENTIAL_NOT_CONFIGURED")
        self.assertEqual(f.calls, [])
    def test_invalid_operation(self):
        e = event("shell"); f = Fake(e)
        self.assertEqual(run(e, f), "INVALID_REQUEST")
        self.assertEqual(f.calls, [])
    def test_secret_in_reply(self):
        e = event("reply", KEY); f = Fake(e)
        self.assertEqual(run(e, f), "SECRET_IN_REQUEST_DENIED")
        self.assertEqual(f.calls, [])
    def test_truncated(self):
        e = event(); f = Fake(e); f.truncated = True
        self.assertEqual(run(e, f), "RELAY_READ_OK")
        self.assertTrue(json.loads(f.comments[-1]["body"].split("\n",1)[1])["truncated"])
    def test_redirect_denied(self):
        self.assertIsNone(bridge.NoRedirect().redirect_request(None, None, 302, "", {}, "https://evil.test"))

if __name__ == "__main__":
    unittest.main()
