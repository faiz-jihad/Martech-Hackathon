# TEMAN DAFTAR — ML Risk Service (Python + XGBoost)

Microservice ringan opsional untuk menghitung probabilitas risiko *drop-off* calon investor.

> **Penting:** Model dilatih pada **dataset sintetis** hanya untuk validasi pipeline dan demonstrasi hackathon. **Jangan** mengklaim akurasi produksi sebelum dilatih ulang dengan data historis ter-anonimisasi.

## Setup & Training

```powershell
cd ml-service
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python generate_and_train.py
uvicorn app:app --host 127.0.0.1 --port 8001
```

## Endpoints

- `GET /health` — status model
- `GET /metrics` — Precision, Recall, F1-Score, ROC-AUC, PR-AUC, & feature importance dari data sintetis
- `POST /predict` — menghitung `drop_off_probability`, `risk_tier`, & `top_factors`

Jika service ini tidak dijalankan, backend Laravel Rust otomatis menggunakan **`rule_fallback`** yang deterministik dan transparan.

