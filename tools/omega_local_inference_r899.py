#!/usr/bin/env python3
"""R899 optional, bounded local model inference via installed Ollama (no model downloads).

Only the Hub's authenticated, operator-submitted LOCAL_INFER task can call this.
Never contacts cloud endpoints or executes a shell. A local model and its backend
must already be running; absence is a held condition, not synthetic inference.
"""
from __future__ import annotations
import json
import re
import time
from urllib.parse import urlsplit
import urllib.error
import urllib.request

LOCAL_MODEL_ENDPOINT_R899 = "http://127.0.0.1:11434/api/generate"
MAX_PROMPT_CHARS_R899 = 8192
MAX_RESPONSE_BYTES_R899 = 65536
MAX_TOKENS_R899 = 512
LOCAL_GENERATE_TIMEOUT_R899 = 180
MODEL_PATTERN_R899 = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_.:/-]{0,127}$")


def _validate_loopback_endpoint_r899(endpoint: str, path: str) -> None:
    """The fixture seam cannot turn into a remote endpoint, even internally."""
    try:
        u = urlsplit(endpoint)
        port = u.port
    except (ValueError, TypeError) as exc:
        raise ValueError("LOCAL_MODEL_ENDPOINT_HELD") from exc
    if (u.scheme != "http" or u.hostname != "127.0.0.1"
            or port is None or not 1 <= port <= 65535
            or u.username is not None or u.password is not None
            or u.path != path or u.query or u.fragment):
        raise ValueError("LOCAL_MODEL_ENDPOINT_HELD")


def _performance_r899(data: dict, elapsed_ns: int) -> dict:
    # Ollama reports durations in nanoseconds. Missing/malformed counters do
    # not become zero measurements or hardware proof.
    metrics = {"clientElapsedNs": elapsed_ns}
    for key in ("total_duration", "load_duration", "prompt_eval_duration",
                "eval_duration", "prompt_eval_count", "eval_count"):
        value = data.get(key)
        if type(value) is int and 0 <= value <= 2**63 - 1:
            metrics[key] = value
    duration = metrics.get("eval_duration", 0)
    count = metrics.get("eval_count")
    if duration > 0 and count is not None:
        metrics["reportedTokensPerSecond"] = round(count * 1e9 / duration, 3)
    return metrics


def list_local_models_r899(*, endpoint: str = "http://127.0.0.1:11434/api/tags") -> dict:
    """Discover models from local Ollama only; never download or probe remote hosts."""
    _validate_loopback_endpoint_r899(endpoint, "/api/tags")
    req = urllib.request.Request(endpoint, method="GET", headers={"Accept": "application/json"})
    class NoRedirect(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, request, fp, code, msg, headers, newurl):
            return None
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect)
    try:
        with opener.open(req, timeout=5) as response:
            if response.status != 200: raise ValueError("LOCAL_MODELS_BACKEND_STATUS_HELD")
            data_bytes = response.read(MAX_RESPONSE_BYTES_R899 + 1)
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        raise ValueError("LOCAL_MODEL_BACKEND_NOT_AVAILABLE_HELD") from exc
    if len(data_bytes) > MAX_RESPONSE_BYTES_R899:
        raise ValueError("LOCAL_MODELS_RESPONSE_BOUND_HELD")
    try:
        data = json.loads(data_bytes.decode("utf-8"))
    except (UnicodeError, ValueError) as exc:
        raise ValueError("LOCAL_MODELS_JSON_HELD") from exc
    if not isinstance(data, dict) or not isinstance(data.get("models"), list):
        raise ValueError("LOCAL_MODELS_SCHEMA_HELD")
    if len(data["models"]) > 512: raise ValueError("LOCAL_MODELS_COUNT_HELD")
    names = []
    for entry in data["models"]:
        if not isinstance(entry, dict) or not isinstance(entry.get("name"), str):
            raise ValueError("LOCAL_MODELS_ENTRY_HELD")
        name = entry["name"]
        if not MODEL_PATTERN_R899.fullmatch(name): raise ValueError("LOCAL_MODELS_NAME_HELD")
        names.append(name)
    if len(set(names)) != len(names): raise ValueError("LOCAL_MODELS_DUPLICATE_HELD")
    return {"schema": "OMEGA_LOCAL_MODELS_R899", "models": sorted(names), "backend": "OLLAMA_LOOPBACK_ONLY",
            "nativePcAccepted": False, "gpuProven": False}


def infer_local_r899(args: dict, *, endpoint: str = LOCAL_MODEL_ENDPOINT_R899, chat_policy: str | None = None) -> dict:
    if not isinstance(args, dict):
        raise ValueError("LOCAL_INFER_ARGS_REQUIRED")
    # endpoint is an internal unit-test seam, never an operator argument.
    _validate_loopback_endpoint_r899(endpoint, "/api/generate")
    model = args.get("model")
    prompt = args.get("prompt")
    if not isinstance(model, str) or not MODEL_PATTERN_R899.fullmatch(model):
        raise ValueError("LOCAL_INFER_MODEL_REQUIRED")
    if not isinstance(prompt, str) or not 1 <= len(prompt) <= MAX_PROMPT_CHARS_R899 or "\0" in prompt:
        raise ValueError("LOCAL_INFER_PROMPT_BOUND_HELD")
    tokens = args.get("num_predict", 256)
    if type(tokens) is not int or not 1 <= tokens <= MAX_TOKENS_R899:
        raise ValueError("LOCAL_INFER_TOKEN_BOUND_HELD")
    if "endpoint" in args or "url" in args or "host" in args or "options" in args:
        raise ValueError("LOCAL_INFER_OPERATOR_ENDPOINT_OR_OPTIONS_HELD")
    # Internal native-chat policy only, never accepted from operator args.
    if chat_policy is not None and (not isinstance(chat_policy, str) or not 1 <= len(chat_policy) <= 4096):
        raise ValueError("LOCAL_CHAT_POLICY_HELD")
    request_data = {
        "model": model,
        "prompt": prompt,
        "stream": False,
        "options": {"num_predict": tokens, "temperature": 0}
    }
    effective_tokens = tokens
    if chat_policy is not None:
        request_data["system"] = chat_policy
        request_data["keep_alive"] = "10m"
        if model.split(":")[0].lower() == "gpt-oss":
            # Reasoning tokens share the generation budget; avoid a thinking-only return.
            effective_tokens = max(tokens, 1024)
            request_data["think"] = "low"
            request_data["options"]["num_predict"] = effective_tokens
    payload = json.dumps(request_data, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    req = urllib.request.Request(
        endpoint, data=payload, method="POST",
        headers={"Content-Type": "application/json", "Accept": "application/json"}
    )
    # Do not honor HTTP_PROXY/HTTPS_PROXY or follow 30x redirects to remote hosts.
    class NoRedirect(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, request, fp, code, msg, headers, newurl):
            return None
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect)
    started = time.perf_counter_ns()
    try:
        with opener.open(req, timeout=LOCAL_GENERATE_TIMEOUT_R899) as response:
            if response.status != 200:
                raise ValueError("LOCAL_INFER_BACKEND_STATUS_HELD")
            raw = response.read(MAX_RESPONSE_BYTES_R899 + 1)
            if len(raw) > MAX_RESPONSE_BYTES_R899:
                raise ValueError("LOCAL_INFER_RESPONSE_BOUND_HELD")
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        raise ValueError("LOCAL_MODEL_BACKEND_NOT_AVAILABLE_HELD") from exc
    try:
        data = json.loads(raw.decode("utf-8"))
    except (UnicodeError, ValueError) as exc:
        raise ValueError("LOCAL_INFER_BACKEND_JSON_HELD") from exc
    # Ollama's omitted model tag denotes :latest. Preserve identity without
    # rejecting a legitimate backend that returns the canonical tagged form.
    actual_model = data.get("model") if isinstance(data, dict) else None
    accepted_model_names = (model, model + ":latest") if ":" not in model else (model,)
    if actual_model not in accepted_model_names or data.get("done") is not True:
        raise ValueError("LOCAL_INFER_BACKEND_IDENTITY_OR_COMPLETION_HELD")
    answer = data.get("response")
    if not isinstance(answer, str) or len(answer) > 32768:
        raise ValueError("LOCAL_INFER_ANSWER_BOUND_HELD")
    if not answer.strip():
        raise ValueError("LOCAL_INFER_EMPTY_ANSWER_HELD")
    # This is software execution evidence, not proof of physical truth,
    # independent model correctness, R141 native host acceptance, or GPU use.
    return {
        "schema": "OMEGA_LOCAL_INFER_R899",
        "model": model,
        "response": answer,
        "state": "LOCAL_MODEL_RETURNED",
        "backend": "OLLAMA_LOOPBACK_ONLY",
        "tokensRequested": tokens,
        **({"effectiveGenerationBudget": effective_tokens} if chat_policy is not None else {}),
        "done": True,
        "performance": _performance_r899(data, time.perf_counter_ns() - started),
        "answerMayBeTruncated": data.get("done_reason") == "length",
        "nativePcAccepted": False,
        "gpuProven": False,
        "semanticTruthProven": False
    }
