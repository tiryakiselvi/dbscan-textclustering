"""Berechnet die Sentence-Embeddings für die drei Stichproben ohne Colab.

Liest cache/colab_input.jsonl (geschrieben von scripts/export_for_colab.py) und legt
pro Korpus eine .npy-Datei in cache/ ab, und zwar genau unter dem Dateinamen, den
run_experiments.py sucht. Läuft auf der CPU oder, falls vorhanden, auf einer CUDA-GPU.

    python scripts/compute_embeddings.py
"""

import json
import platform
import sys
import time
from pathlib import Path

import numpy as np
import sentence_transformers
import torch
import transformers
from sentence_transformers import SentenceTransformer

CACHE = Path(__file__).resolve().parent.parent / "cache"
jobs = [json.loads(line) for line in (CACHE / "colab_input.jsonl").read_text(encoding="utf-8").splitlines() if line.strip()]

device = "cuda" if torch.cuda.is_available() else "cpu"
print(f"Gerät: {device}", flush=True)
model = SentenceTransformer(jobs[0]["model"], device=device)

log = {"model": jobs[0]["model"], "device": device,
       "gpu": torch.cuda.get_device_name(0) if device == "cuda" else None,
       "processor": platform.processor(), "python": platform.python_version(),
       "torch": torch.__version__, "transformers": transformers.__version__,
       "sentence-transformers": sentence_transformers.__version__, "corpora": {}}
for job in jobs:
    target = CACHE / job["cache_file"]
    if target.exists():
        print(f"{job['corpus']}: bereits vorhanden", flush=True)
        continue
    model.max_seq_length = job["max_seq_length"]
    texts = [job["prefix"] + t for t in job["texts"]]
    t0 = time.perf_counter()
    E = model.encode(texts, batch_size=32, show_progress_bar=True, normalize_embeddings=True,
                     convert_to_numpy=True).astype(np.float32)
    np.save(target, E)
    lengths = [len(ids) for ids in model.tokenizer(texts)["input_ids"]]
    log["corpora"][job["corpus"]] = {
        "shape": list(E.shape), "seconds": round(time.perf_counter() - t0, 1),
        "truncated": int(sum(n > job["max_seq_length"] for n in lengths)),
    }
    print(job["corpus"], log["corpora"][job["corpus"]], flush=True)

(CACHE / "embedding_log.json").write_text(json.dumps(log, indent=2), encoding="utf-8")
print("fertig", flush=True)
sys.exit(0)
