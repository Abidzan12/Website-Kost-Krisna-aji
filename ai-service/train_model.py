import json
from pathlib import Path

import joblib
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.pipeline import FeatureUnion, Pipeline
from sklearn.svm import LinearSVC

from preprocessing import bersihkan

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
OUT_DIR = BASE_DIR / "model"
THRESHOLD = 0.68


def main():
    faq = pd.read_csv(DATA_DIR / "kos_faq_dataset.csv", encoding="utf-8-sig")
    tambahan = pd.read_csv(DATA_DIR / "intent_tambahan.csv", encoding="utf-8-sig")
    variasi = pd.read_csv(DATA_DIR / "variasi_tambahan.csv", encoding="utf-8-sig")

    frames = [
        faq[["pertanyaan", "id_fakta"]].rename(columns={"id_fakta": "intent"}),
        tambahan[["pertanyaan", "intent"]],
        variasi[["pertanyaan", "intent"]],
    ]
    train_df = pd.concat(frames, ignore_index=True).dropna(subset=["pertanyaan", "intent"])
    X = train_df["pertanyaan"].astype(str).map(lambda t: bersihkan(t, stem=False))
    y = train_df["intent"].astype(str)

    vec = FeatureUnion([
        ("word", TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True)),
        ("char", TfidfVectorizer(analyzer="char_wb", ngram_range=(2, 5), sublinear_tf=True)),
    ])
    model = Pipeline([("vec", vec), ("clf", LinearSVC(C=1.0))])
    model.fit(X, y)

    asli = faq[faq["jenis"] == "asli"].set_index("id_fakta")
    jawaban = {
        fid: {
            "kategori": r.kategori,
            "pertanyaan_asli": r.pertanyaan,
            "jawaban": r.jawaban,
            "status": r.status,
            "sumber": r.sumber,
            "tanggal": r.tanggal,
        }
        for fid, r in asli.iterrows()
    }
    for intent, grup in tambahan.groupby("intent"):
        jawaban[intent] = {
            "kategori": "percakapan",
            "pertanyaan_asli": grup.pertanyaan.iloc[0],
            "jawaban": grup.jawaban.iloc[0],
            "status": "terkonfirmasi",
            "sumber": "tim AI",
            "tanggal": None,
        }

    OUT_DIR.mkdir(exist_ok=True)
    joblib.dump(model, OUT_DIR / "intent_model.joblib")
    (OUT_DIR / "intent_config.json").write_text(
        json.dumps(
            {
                "konfigurasi": "D_SVM_word+char",
                "data_latih": "FAQ+variasi",
                "stem": False,
                "threshold": THRESHOLD,
            },
            indent=2,
        ),
        encoding="utf-8",
    )
    (OUT_DIR / "jawaban_intent.json").write_text(
        json.dumps(jawaban, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    print(f"Trained {len(train_df)} rows across {len(model.classes_)} intents -> {OUT_DIR}")


if __name__ == "__main__":
    main()
