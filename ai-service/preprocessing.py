import re

from Sastrawi.Stemmer.StemmerFactory import StemmerFactory

# Kata tidak baku / singkatan yang sering muncul di chat calon penyewa,
# dipetakan ke bentuk baku supaya varian penulisan dianggap kata yang sama.
NORMALISASI = {
    "kost": "kos", "kosan": "kos", "kostan": "kos",
    "gak": "tidak", "ga": "tidak", "nggak": "tidak", "ngga": "tidak", "enggak": "tidak", "tdk": "tidak",
    "brp": "berapa", "brapa": "berapa", "berapaan": "berapa",
    "bln": "bulan", "sebulan": "satu bulan", "perbulan": "per bulan",
    "gimana": "bagaimana", "gmn": "bagaimana",
    "udah": "sudah", "udh": "sudah", "sdh": "sudah",
    "yg": "yang", "dgn": "dengan", "utk": "untuk", "sy": "saya", "aku": "saya", "gw": "saya", "gue": "saya",
    "bisa2": "bisa", "aja": "saja", "doang": "saja", "kalo": "kalau", "klo": "kalau",
    "cowok": "putra", "cowo": "putra", "laki": "putra", "pria": "putra",
    "cewek": "perempuan", "cewe": "perempuan", "wanita": "perempuan", "putri": "perempuan",
    "wa": "whatsapp", "wasap": "whatsapp", "whatsap": "whatsapp", "no": "nomor", "hp": "nomor",
    "wifi": "wifi", "wi-fi": "wifi", "internet": "wifi",
    "dp": "dp", "uang muka": "dp", "panjar": "dp",
    "tf": "transfer", "trf": "transfer", "cash": "tunai",
    "harganya": "harga", "biayanya": "biaya", "tarifnya": "tarif",
    "parkiran": "parkir", "motor": "motor", "mobil": "mobil",
    "nginep": "menginap", "nginap": "menginap",
    "km": "kamar mandi", "kmr": "kamar",
}

_stemmer = StemmerFactory().create_stemmer()


def normalisasi(teks: str) -> str:
    teks = teks.lower()
    teks = re.sub(r"uang muka", "dp", teks)
    teks = re.sub(r"[^a-z0-9\s]", " ", teks)
    token = [NORMALISASI.get(t, t) for t in teks.split()]
    return " ".join(token)


def bersihkan(teks: str, stem: bool = False) -> str:
    teks = normalisasi(teks)
    if stem:
        teks = _stemmer.stem(teks)
    return teks
