"""
常驻 Whisper 转写进程

从 stdin 逐行读 JSON 请求，转写完成后向 stdout 写一行 JSON。
模型只在第一次请求或 warmup 时加载，之后复用，避免每句话都重新载入。
"""
import json
import sys
import time

import whisper

model = None
model_key = None


def respond(payload):
    sys.stdout.write(json.dumps(payload, ensure_ascii=False) + "\n")
    sys.stdout.flush()


def load_model(name, model_dir):
    global model, model_key
    key = str(name) + "|" + str(model_dir)
    if model is not None and model_key == key:
        return
    started = time.time()
    model = whisper.load_model(name, download_root=model_dir, device="cpu")
    model_key = key
    sys.stderr.write("model loaded in " + str(round(time.time() - started, 2)) + "s\n")
    sys.stderr.flush()


def transcribe(request):
    started = time.time()
    load_model(request.get("model") or "small", request.get("modelDir") or None)
    language = request.get("language") or None
    prompt = request.get("prompt") or None
    result = model.transcribe(
        request["audio"],
        language=language,
        fp16=False,
        beam_size=1,
        initial_prompt=prompt,
    )
    text = "".join(segment.get("text", "") for segment in result.get("segments", [])).strip()
    return {
        "id": request.get("id"),
        "ok": True,
        "text": text,
        "model": request.get("model") or "small",
        "ms": round((time.time() - started) * 1000),
    }


def main():
    for line in sys.stdin:
        if not line.strip():
            continue
        try:
            request = json.loads(line)
        except Exception:
            continue
        try:
            if request.get("type") == "warmup":
                load_model(request.get("model") or "small", request.get("modelDir") or None)
                respond({"type": "ready", "model": request.get("model") or "small"})
            else:
                respond(transcribe(request))
        except Exception as error:
            respond({"id": request.get("id"), "ok": False, "error": str(error)})


if __name__ == "__main__":
    main()
