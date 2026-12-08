# TalentMind V4
Local interview practice application, upgraded from V3 CTC edition. Python 3.11–3.13 recommended for core; Python 3.11/3.12 recommended for optional neural dependencies.

## Windows PowerShell
From the extracted TalentMind-V4 directory, activate your existing virtual environment or create one with `python -m venv .venv` and `.\.venv\Scripts\Activate.ps1`.

```
python -m pip install -r requirements.txt
python -m uvicorn app:app --reload
```
Open http://127.0.0.1:8000 and create an account. Database is created locally. To use previous accounts, stop both servers and copy your old TalentMind.db into this folder (back up first).

## Optional neural semantic scoring
```
python -m pip install -r requirements-semantic.txt
$env:TM_SEMANTIC="1"
python -m uvicorn app:app --reload
```
First use downloads all-MiniLM-L6-v2. CPU only. If unavailable, scoring falls back to TF-IDF and labels the method. Optional Ollama coaching uses local gemma3:4b; start Ollama separately. Neither neural model nor Ollama was exercised in the test environment.

## Features and boundaries
10 roles, 250 seed questions, 1–25 total questions, resume PDF extraction, CTC difficulty, company-themed prompts (not verified employer question banks), experience prompts, JD lexical ranking, skill coverage estimate (not actual employer ATS), missing-keyword follow-ups within the question limit, four simulated rounds (screening, technical, scenario, HR; short sessions may omit rounds), transcript filler counts and approximate speaking rate, role-wise dashboard, learning tasks, downloadable PDF. Browser voice service may process audio remotely. No acoustic clarity or hiring prediction. Scores are heuristic and not factual correctness guarantees. PDF uses standard fonts; non-Latin text may not render correctly. Local development app, not production hardened.

## Tests
`python -m unittest discover -s tests -v` and `node --check frontend/app.js`. Browser/microphone and optional models require local testing.
