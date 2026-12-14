import json
import logging
import re
from pathlib import Path
from typing import Optional

import joblib
from scipy.special import softmax

from preprocessing import bersihkan

logger = logging.getLogger(__name__)

MODEL_DIR = Path(__file__).resolve().parent / "model"
INTENT_PERCAKAPAN = {"sapaan", "terima_kasih"}
INTENT_FALLBACK = "fallback"


def ambil_kontak(jawaban: dict) -> Optional[str]:
    """Nomor WhatsApp pengelola diambil dari fakta berkategori 'kontak' di dataset FAQ (F27),
    supaya nomor cukup diperbarui di kos_faq_dataset.csv."""
    for info in jawaban.values():
        if info.get("kategori") == "kontak":
            cocok = re.search(r"\+?\d[\d\s-]{7,}\d", info["jawaban"])
            if cocok:
                return cocok.group(0)
    return None


class IntentChatbot:
    """Chatbot hibrida: intent yang yakin dijawab langsung dari dataset FAQ,
    sisanya diteruskan ke RAG (KosRAGEngine) bila tersedia."""

    def __init__(self, model_dir: Path = MODEL_DIR, rag_engine=None):
        self.model = joblib.load(model_dir / "intent_model.joblib")
        cfg = json.loads((model_dir / "intent_config.json").read_text())
        self.stem = cfg["stem"]
        self.threshold = cfg["threshold"]
        self.jawaban = json.loads((model_dir / "jawaban_intent.json").read_text(encoding="utf-8"))
        self.rag = rag_engine

        self.kontak = ambil_kontak(self.jawaban)
        if self.kontak:
            self.pesan_fallback = ("Maaf, saya belum punya informasi pasti soal itu. "
                                   f"Silakan tanyakan langsung ke pengelola lewat WhatsApp di {self.kontak}.")
            self.catatan_perlu_konfirmasi = (" (Info ini masih menunggu konfirmasi pemilik, "
                                             f"mohon cek ulang ke pengelola di {self.kontak}.)")
        else:
            logger.warning("Fakta berkategori 'kontak' tidak ditemukan; pesan fallback tanpa nomor pengelola.")
            self.pesan_fallback = ("Maaf, saya belum punya informasi pasti soal itu. "
                                   "Silakan tanyakan langsung ke pengelola.")
            self.catatan_perlu_konfirmasi = " (Info ini masih menunggu konfirmasi pemilik, mohon cek ulang ke pengelola.)"

    def klasifikasi(self, teks: str, top_k: int = 3):
        X = [bersihkan(teks, self.stem)]
        clf = self.model.named_steps["clf"]
        if hasattr(clf, "predict_proba"):
            proba = self.model.predict_proba(X)[0]
        else:
            # Skala 5 harus sama dengan yang dipakai saat menentukan threshold di pipeline_intent.ipynb
            proba = softmax(self.model.decision_function(X)[0] * 5)
        urut = proba.argsort()[::-1][:top_k]
        return [{"intent": self.model.classes_[i], "confidence": round(float(proba[i]), 4)} for i in urut]

    def _jawab_rag(self, teks: str, kandidat: list, available_rooms: Optional[int]) -> dict:
        if self.rag is None:
            return {"intent": "fallback", "sumber_jawaban": "default", "jawaban": self.pesan_fallback,
                    "perlu_konfirmasi": True, "kandidat": kandidat}
        try:
            r = self.rag.answer(teks, available_rooms=available_rooms)
        except Exception:
            # Gangguan API Gemini (kuota, jaringan) tidak boleh membuat endpoint error.
            logger.exception("RAG gagal menjawab, memakai pesan fallback default")
            return {"intent": "fallback", "sumber_jawaban": "default", "jawaban": self.pesan_fallback,
                    "perlu_konfirmasi": True, "kandidat": kandidat}
        return {"intent": "fallback", "sumber_jawaban": "rag", "jawaban": r["jawaban"],
                "perlu_konfirmasi": r["perlu_konfirmasi"], "sumber_rag": r["sumber"],
                "kandidat": kandidat}

    def jawab(self, teks: str, available_rooms: Optional[int] = None) -> dict:
        kandidat = self.klasifikasi(teks)
        teratas = kandidat[0]

        # Intent "fallback" dilatih dari contoh pertanyaan di luar data; threshold menangkap
        # pertanyaan yang tetap tidak dikenali dengan yakin oleh model.
        if teratas["intent"] == INTENT_FALLBACK or teratas["confidence"] < self.threshold:
            return self._jawab_rag(teks, kandidat, available_rooms)

        info = self.jawaban[teratas["intent"]]
        perlu_konfirmasi = info["status"] != "terkonfirmasi"
        teks_jawaban = info["jawaban"]
        if perlu_konfirmasi and not (self.kontak and self.kontak in teks_jawaban):
            teks_jawaban += self.catatan_perlu_konfirmasi
        return {
            "intent": teratas["intent"],
            "kategori": info["kategori"],
            "sumber_jawaban": "intent",
            "jawaban": teks_jawaban,
            "perlu_konfirmasi": perlu_konfirmasi,
            "kandidat": kandidat,
        }


def buat_rag_engine(csv_path: Path):
    """Inisialisasi RAG bila dependensi dan GEMINI_API_KEY tersedia; jika tidak, chatbot tetap jalan tanpa RAG."""
    try:
        from rag_engine import KosRAGEngine
        return KosRAGEngine(csv_path=str(csv_path), cache_dir=str(csv_path.parent.parent / ".rag_cache"))
    except Exception as ex:
        logger.warning("RAG tidak aktif (%s). Pertanyaan di luar intent diarahkan ke pengelola.", ex)
        return None


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    rag = buat_rag_engine(MODEL_DIR.parent / "data" / "kos_faq_dataset.csv")
    bot = IntentChatbot(rag_engine=rag)
    print("Chatbot Kost Krisna Aji (ketik 'keluar' untuk berhenti)")
    while True:
        q = input("\nAnda: ").strip()
        if q.lower() in {"keluar", "exit", "quit"}:
            break
        r = bot.jawab(q)
        print(f"Bot : {r['jawaban']}")
        print(f"      [sumber={r['sumber_jawaban']}, intent={r['intent']}, conf={r['kandidat'][0]['confidence']}]")
