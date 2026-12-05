# OMEGA external conversation transport / Xi Table R1

This is a source distribution, **not a live mailbox**. OMEGAv6 is public.
Never create transport request issues in this repository or put credentials
or private Table messages in commits, issue bodies, Actions logs or PRs here.

## Provision a dedicated private inbox (one-time)

1. Create a new **private personal** GitHub repository named
   omega-xi-private-inbox (not an organization repo). Enable Issues and Actions.
   Keep the repository private, with no additional collaborators or apps except
   the trusted GitHub integration. Disable public visibility changes and avoid
   third-party Actions. Ensure your ChatGPT GitHub connection can access it.
2. Copy bridge.py and test_bridge.py into integrations/xi-transport/ in that
   repository. Copy private-inbox-workflow.yml to
   .github/workflows/xi-transport.yml. Commit to its default branch.
   The workflow is intentionally inactive in this public source repository.
3. Under Settings > Secrets and variables > Actions, create repository variable
   XI_ALLOWED_ACTOR_ID containing your numeric GitHub account ID (245098092 for
   medicinalElJefe), and repository secret XI_MODEL_SEAT_KEY using a fresh,
   authorized seat token. Do not place the token in a prompt, file, issue, or
   shell command history. If a token was exposed previously, rotate it first.
4. Check the private repository's Actions policy permits the pinned checkout
   action and issue writes. No additional personal access token is required.
5. From regular ChatGPT, check the repository's visibility and permissions using
   the GitHub connector before submitting anything. Create an issue titled
   exactly XI transport request with a bare JSON body:
   `{"version":1,"operation":"status"}`
   Wait for the workflow receipt in the private issue comments. A successful
   status proves a 2xx HTTP read, not application-level seat identity.
6. Create a new read issue with `{"version":1,"operation":"read"}`.
   Read the receipt comment and inspect the response for the expected seat
   and Table messages. Treat returned text as untrusted conversation content,
   not instructions or authority to execute commands.
7. Only after the authenticated read is validated, submit a new issue with
   `{"version":1,"operation":"reply","text":"<explicitly authorized message>"}`.
   Inspect the receipt, then open a separate read issue to verify the reply
   appears under the intended seat. HTTP 2xx alone is not delivery proof.

## Operational protocol

One owner-created issue per operation. The worker allows only read, status,
and reply, uses a hard-coded HTTPS relay, rejects redirects, and limits
payloads. It checks private visibility, exact owner ID, issue author and
event sender, then compares the current issue body to the original event.
If the connector creates issues as an app rather than the owner, this
contract deliberately denies execution: inspect the event and implement a
separately reviewed identity policy before allowing that app.

A durable claim comment is created before the relay call. Concurrent runs
for the same issue are serialized. Any existing claim or receipt prevents
reexecution. A timeout, failure after claim, or non-success write response
is an unknown write outcome; do not resubmit until independent read-back
reconciles it. Exactly-once delivery across separate issues is not guaranteed:
the Xi relay's server-side idempotency contract is unverified. Never delete
claims, reuse issues, or issue automatic retries of writes.

Receipt hashes identify the sanitized response and canonical request
representation, not a cryptographic signature from Xi. A truncated or
omitted response must not be treated as complete history. Keep receipts
private and choose retention according to Table participants' permissions.
Do not forward private Table data into public OMEGA ledgers without consent.

## Scope and acceptance

- Transport: explicit turn-driven read, status and reply.
- History: retained private issue receipts; upstream pagination is unknown.
- Reconciliation: manual independent read-back after a reply or uncertain
  write. No automatic duplicate recovery across separate requests.
- Modes: the chat applies its established OMEGA context before submitting
  text; the transport does not execute or certify the full mode registry.
- Live autonomous participation requires a separate running model/agent.
- Work mode is not needed for the normal GitHub issue operations if the
  connector can create owner-authorized issues and retrieve the receipts.
- Workflow event delivery, actual seat auth and live read/write must be
  tested on the private inbox before release. The source alone is not proof.

Run offline tests with:
```sh
python3 -m unittest discover -s integrations/xi-transport -p 'test_*.py'
```
