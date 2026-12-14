import logging
from pathlib import Path
from typing import Optional

from fastapi import FastAPI
from pydantic import BaseModel, Field

from chatbot import IntentChatbot, buat_rag_engine

logging.basicConfig(level=logging.INFO)

DATA_FAQ = Path(__file__).resolve().parent / "data" / "kos_faq_dataset.csv"

# Tanpa CORS: sesuai PRD, hanya backend Express yang memanggil API ini (server ke server), bukan browser.
app = FastAPI(title="Chatbot Kost Krisna Aji API", version="1.2")

rag = buat_rag_engine(DATA_FAQ)
bot = IntentChatbot(rag_engine=rag)


class ChatRequest(BaseModel):
    # Mengikuti kontrak PRD Full-stack bagian 8.1 (backend Express → layanan AI).
    message: str = Field(..., min_length=1, max_length=500, examples=["harga kos sebulan berapa?"])
    session_id: Optional[str] = Field(None, max_length=64, examples=["sess_98a7bc"])
    # Opsional: jumlah kamar kosong dari database, diteruskan ke RAG sebagai konteks.
    available_rooms: Optional[int] = Field(None, ge=0, le=1000)


@app.get("/health")
def health():
    return {"status": "ok", "rag_aktif": rag is not None,
            "threshold_intent": bot.threshold, "jumlah_intent": len(bot.model.classes_)}


@app.post("/predict")
def predict(req: ChatRequest):
    return {"message": req.message, "kandidat": bot.klasifikasi(req.message)}


# /api/v1/chat adalah endpoint default yang dipanggil backend Express (AI_CHAT_ENDPOINT).
@app.post("/api/v1/chat")
@app.post("/chat")
def chat(req: ChatRequest):
    r = bot.jawab(req.message, available_rooms=req.available_rooms)
    tidak_ada_konteks = r["sumber_jawaban"] == "default" or (
        r["sumber_jawaban"] == "rag" and not r.get("sumber_rag"))
    return {
        "status": "success",
        "session_id": req.session_id,
        "intent": r["intent"],
        "confidence": r["kandidat"][0]["confidence"],
        "reply": r["jawaban"],
        "is_out_of_context": tidak_ada_konteks,
        # Field tambahan di luar kontrak, untuk log dan debugging.
        "sumber_jawaban": r["sumber_jawaban"],
        "perlu_konfirmasi": r["perlu_konfirmasi"],
        "kandidat": r["kandidat"],
    }
