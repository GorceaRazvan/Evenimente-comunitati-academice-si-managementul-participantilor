# UniMeet · beta

Platformă pentru evenimente academice și managementul participanților, realizată ca **prototip beta** pentru disciplina **Tehnologii Web (2026)**, Universitatea de Vest din Timișoara.

**Tema:** P6 - Evenimente, comunități academice și managementul participanților  
**Versiune:** `0.1.0-beta`  
**Repository:** [Evenimente-comunitati-academice-si-managementul-participantilor](https://github.com/GorceaRazvan/Evenimente-comunitati-academice-si-managementul-participantilor)

> Acesta este un beta: fluxul de bază funcționează, iar funcționalitățile avansate sunt planificate.

## Ce include beta-ul

- Autentificare și înregistrare cu roluri: `user` (participant) și `organizer`.
- Parole stocate doar ca hash PBKDF2-HMAC-SHA256; token Bearer semnat HMAC-SHA256.
- Listarea, căutarea și consultarea evenimentelor.
- Crearea și editarea evenimentelor de către organizator.
- Înscrierea și anularea înscrierii, cu verificarea capacității.
- Pagina „Activitatea mea" cu înscrierile utilizatorului.
- Feedback cu notă 1-5 și comentariu, vizibil organizatorului.
- Persistență în SQLite prin SQLAlchemy.

## Tehnologii

| Strat | Tehnologie |
| :--- | :--- |
| Frontend | React 18, TypeScript, Vite, React Router, CSS responsive |
| Backend | Python, FastAPI, Pydantic, SQLAlchemy, Uvicorn |
| Persistență | SQLite (fișier local) / PostgreSQL prin `DATABASE_URL` |
| Testare | pytest, FastAPI TestClient |

## Structura proiectului

```text
backend/   # API REST FastAPI, modele SQLAlchemy, teste
frontend/  # aplicația React + TypeScript
docs/      # cerințe, arhitectură, testare
```

## Instalare și rulare

### 1. Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python -m app.seed
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

API: <http://localhost:8000/docs> · Health-check: <http://localhost:8000/api/health>

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Aplicația: <http://localhost:5173>. Vite proxy-uiește `/api` către backend pe portul 8000.

### 3. Windows (PowerShell sau CMD)

Comenzile de mai sus sunt pentru Linux/macOS. Pe Windows, pașii echivalenți sunt următorii.

**Cerințe preliminare**

- [Python 3.11+](https://www.python.org/downloads/windows/) instalat cu opțiunea **„Add python.exe to PATH"** bifată.
- [Node.js 18+](https://nodejs.org/) (include `npm`).

Verifică instalarea:

```powershell
py --version
node --version
npm --version
```

#### 3.1. Backend

Deschide **PowerShell** în folderul proiectului și rulează:

```powershell
cd backend
py -3 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
python -m app.seed
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

În **CMD** (Command Prompt), aceiași pași sunt:

```bat
cd backend
py -3 -m venv .venv
.venv\Scripts\activate.bat
python -m pip install --upgrade pip
pip install -r requirements.txt
python -m app.seed
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

**Explicații:**

- `py -3 -m venv .venv` creează mediul virtual în folderul `backend\.venv`.
- `.venv\Scripts\activate.bat` activează mediul virtual în CMD; în PowerShell echivalentul este `.\.venv\Scripts\Activate.ps1`. După activare, promptul începe cu `(.venv)`.
- `python -m pip install --upgrade pip` actualizează `pip`, iar `pip install -r requirements.txt` instalează dependențele din `backend\requirements.txt`.
- `python -m app.seed` creează tabelele și conturile demo. Se rulează o singură dată sau după ștergerea bazei de date.
- `uvicorn app.main:app --reload ...` pornește API-ul pe portul 8000; `--reload` repornește serverul automat la modificarea codului.

> Dacă PowerShell blochează activarea cu eroarea *„running scripts is disabled"*, rulează o dată `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`. În CMD această setare nu este necesară.

#### 3.2. Frontend

Deschide un **al doilea** terminal PowerShell (backend-ul trebuie să rămână pornit) și rulează:

```powershell
cd frontend
npm install
npm run dev
```

În **CMD**:

```bat
cd frontend
npm install
npm run dev
```

`npm install` descarcă dependențele în `frontend\node_modules`, iar `npm run dev` pornește serverul Vite pe portul 5173.

Aplicația: <http://localhost:5173>. Vite proxy-uiește `/api` către backend pe portul 8000.

#### 3.3. Variabile de mediu pe Windows

Variabilele sunt opționale; valorile implicite funcționează fără configurare suplimentară.

```powershell
# PowerShell — valabile doar în sesiunea curentă
$env:DATABASE_URL = "sqlite:///./app/data/unimeet.db"
$env:SECRET_KEY = "o-cheie-lunga-si-aleatoare"
$env:TOKEN_TTL_MINUTES = "480"
uvicorn app.main:app --reload --port 8000
```

```bat
:: CMD — valabile doar în sesiunea curentă
set DATABASE_URL=sqlite:///./app/data/unimeet.db
set SECRET_KEY=o-cheie-lunga-si-aleatoare
set TOKEN_TTL_MINUTES=480
uvicorn app.main:app --reload --port 8000
```

### 4. Conturi demo

Create de `python -m app.seed`:

| Email | Rol | Parolă |
| :--- | :--- | :--- |
| `organizer@unimeet.ro` | organizer | `Demo1234!` |
| `student@unimeet.ro` | user | `Demo1234!` |
| `speaker@unimeet.ro` | user | `Demo1234!` |

Seed-ul nu modifică baza de date dacă există deja utilizatori. Pentru resetare șterge `backend/app/data/unimeet.db` și rulează din nou seed-ul.

## Flux demonstrativ

1. Autentificare ca `organizer@unimeet.ro` → **Panou organizator** → creează un eveniment.
2. Autentificare ca `student@unimeet.ro` → deschide evenimentul → **Înscrie-mă**.
3. Participantul lasă **feedback** (notă + comentariu).
4. Revenire ca organizator → **Panou organizator** → vezi feedback-ul și nota medie.

## Verificare

```bash
cd backend && python -m pytest -q
cd ../frontend && npm run typecheck && npm run build
```

## Documentație

- [Cerințe funcționale și nefuncționale](./docs/requirements.md)
- [Arhitectura aplicației și componente](./docs/architecture.md)
- [Modelul de date și persistența](./docs/data-model.md)
- [Testare, date de probă și rezultate](./docs/testing.md)
- [Contribuții individuale și istoric Git](./docs/contributions.md)

## Echipă

Proiectul este împărțit pe două componente, fiecare cu un responsabil:

| Student | Email | Componentă |
| :--- | :--- | :--- |
| **Gorcea Razvan-Alin** | `razvan.gorcea06@e-uvt.ro` | **Backend** — API FastAPI, model de date, autentificare, validare, teste |
| **Bogdan Alessio** | `alessio.bogdan06@e-uvt.ro` | **Frontend** — React/TypeScript, UI/UX, integrare API |

Frontend-ul consumă exclusiv API-ul REST expus de backend; nicio operație nu accesează direct baza de date.
