"""Kokoro worker of the social media engine: one JSON request per line on stdin, one JSON reply per line on stdout.

  {"op": "info"}
  {"op": "phonemize", "lang": "en-us", "items": [{"id", "text", "words": [...]}]}
  {"op": "synthesize", "voice": "am_fenrir", "speed": 1.0, "items": [{"id", "phonemes", "out"}]}

It only turns text into phonemes and phonemes into audio. What to say, where it goes and which word is which are
decided by the caller (tools/social-engine/media). No network access, CPU only.

The model must expose the frame durations it used (`durations`): they place every phoneme in the audio it produced.
"""

import argparse
import importlib.metadata
import json
import os
import struct
import sys
import time

SAMPLE_RATE = 24000
SAMPLES_PER_FRAME = 600

# Replies travel on the original stdout; anything a library prints goes to stderr.
REPLY = os.fdopen(os.dup(1), "w", encoding="utf-8")
os.dup2(2, 1)


class Worker:
    def __init__(self, model: str, voices: str, threads: int):
        self.model, self.voices_file, self.threads = model, voices, threads
        self._session = self._voices = self._tokenizer = self._backend = None
        self.load_seconds = 0.0

    def tokenizer(self):
        if self._tokenizer is None:
            from kokoro_onnx.tokenizer import Tokenizer

            self._tokenizer = Tokenizer()
        return self._tokenizer

    def backend(self, lang: str):
        self.tokenizer()  # selects the bundled espeak-ng library
        if self._backend is None or self._backend.language != lang:
            from phonemizer.backend import EspeakBackend

            self._backend = EspeakBackend(lang, preserve_punctuation=True, with_stress=True)
        return self._backend

    def session(self):
        if self._session is None:
            import numpy as np
            import onnxruntime as ort

            started = time.perf_counter()
            options = ort.SessionOptions()
            options.intra_op_num_threads = self.threads
            options.inter_op_num_threads = 1
            self._session = ort.InferenceSession(self.model, options, providers=["CPUExecutionProvider"])
            outputs = {o.name for o in self._session.get_outputs()}
            if not {"waveform", "durations"} <= outputs:
                raise ValueError(f"the model does not report durations (outputs: {sorted(outputs)})")
            self._voices = np.load(self.voices_file)
            self.load_seconds = time.perf_counter() - started
        return self._session

    def info(self, _request):
        names = ("kokoro-onnx", "onnxruntime", "numpy", "phonemizer", "espeakng-loader")
        return {"python": sys.version.split()[0], "packages": {n: importlib.metadata.version(n) for n in names}}

    def phonemize(self, request):
        vocab = self.tokenizer().vocab
        items = request["items"]
        flat = [t for item in items for t in (item["text"], *item["words"])]
        spoken = self.backend(request["lang"]).phonemize(flat, strip=False)
        spoken = iter("".join(p for p in s if p in vocab).strip() for s in spoken)
        return {"items": [{"id": i["id"], "phonemes": next(spoken), "words": [next(spoken) for _ in i["words"]]} for i in items]}

    def synthesize(self, request):
        import numpy as np
        from kokoro_onnx.trim import trim

        session, vocab = self.session(), self.tokenizer().vocab
        voice = self._voices[request["voice"]]
        done = []
        for item in request["items"]:
            started = time.perf_counter()
            tokens = [vocab[p] for p in item["phonemes"]]
            if not 0 < len(tokens) <= 510:
                raise ValueError(f"{item['id']}: {len(tokens)} phonemes (1-510 allowed)")
            waveform, durations = session.run(
                ["waveform", "durations"],
                {
                    "input_ids": np.array([[0, *tokens, 0]], dtype=np.int64),
                    "style": np.asarray(voice[len(tokens) - 1], dtype=np.float32),
                    "speed": np.array([request["speed"]], dtype=np.float32),
                },
            )
            audio = waveform.ravel()
            frames = np.maximum(1, np.round(durations.ravel())).astype(np.int64)
            if frames.sum() * SAMPLES_PER_FRAME != audio.size or not np.isfinite(audio).all():
                raise ValueError(f"{item['id']}: the durations do not describe the audio")
            audio, (head, _) = trim(audio)
            edges = np.clip(np.cumsum(frames)[:-1] * SAMPLES_PER_FRAME - head, 0, audio.size)
            write_wav(item["out"], audio.astype("<f4").tobytes())
            done.append(
                {
                    "id": item["id"],
                    "samples": int(audio.size),
                    "sampleRate": SAMPLE_RATE,
                    "edges": [int(e) for e in edges],
                    "seconds": round(time.perf_counter() - started, 4),
                }
            )
        return {"items": done, "loadSeconds": round(self.load_seconds, 4)}


def write_wav(path: str, data: bytes) -> None:
    """32-bit float mono WAV, visible only when complete."""
    fmt = struct.pack("<HHIIHH", 3, 1, SAMPLE_RATE, SAMPLE_RATE * 4, 4, 32)
    tmp = f"{path}.{os.getpid()}.tmp"
    try:
        with open(tmp, "wb") as f:
            f.write(b"RIFF" + struct.pack("<I", 36 + len(data)) + b"WAVEfmt " + struct.pack("<I", 16) + fmt)
            f.write(b"data" + struct.pack("<I", len(data)) + data)
        os.replace(tmp, path)
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--model", required=True)
    parser.add_argument("--voices", required=True)
    parser.add_argument("--threads", type=int, default=2)
    args = parser.parse_args()
    worker = Worker(args.model, args.voices, args.threads)
    ops = {"info": worker.info, "phonemize": worker.phonemize, "synthesize": worker.synthesize}
    for line in sys.stdin:
        if not line.strip():
            continue
        try:
            request = json.loads(line)
            reply = {"ok": True, **ops[request["op"]](request)}
        except Exception as error:  # noqa: BLE001 - reported to the caller, which decides
            reply = {"ok": False, "error": f"{type(error).__name__}: {error}"}
        REPLY.write(json.dumps(reply, ensure_ascii=False) + "\n")
        REPLY.flush()


if __name__ == "__main__":
    main()
