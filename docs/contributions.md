# Contribuții individuale și istoric Git · UniMeet beta

Proiectul este împărțit pe două componente, fiecare cu un responsabil. Fixul end-to-end (autentificare → eveniment → înscriere → feedback → persistență) a fost integrat și verificat împreună.

## 1. Responsabilități pe membru

| Student | Componentă | Fișiere / zone principale |
| :--- | :--- | :--- |
| **Bogdan Alessio** | **Backend** | `backend/app/*` (modele SQLAlchemy, scheme Pydantic, rute FastAPI, autentificare, validare), `backend/tests/test_api.py`, `docs/data-model.md` |
| **Gorcea Razvan-Alin** | **Frontend** | `frontend/src/*` (pagini React, context de autentificare, client API, stiluri responsive), `frontend/package.json`, `docs/architecture.md` |

## 2. Ce poate prezenta fiecare membru

**Bogdan Alessio (backend):**
- modelul de date `users`, `events`, `registrations`, `feedbacks` și constrângerile;
- autentificarea (PBKDF2 + token Bearer semnat HMAC-SHA256) și verificarea rolurilor;
- endpoint-urile REST, validarea cu Pydantic și codurile de eroare `400/401/403/404/409/422`;
- persistența prin SQLAlchemy (SQLite implicit, PostgreSQL opțional) și seed-ul;
- testele automate din `backend/tests/test_api.py`.

**Gorcea Razvan-Alin (frontend):**
- structura SPA și rutele (React Router);
- paginile Evenimente, Detaliu eveniment, Autentificare, Activitatea mea, Panou organizator;
- starea de autentificare și protejarea rutelor;
- clientul `api.ts` (fetch, token, tratarea erorilor) și integrarea cu backend-ul;
- interfața responsive și badge-ul de versiune beta.

## 3. Istoricul commiturilor

Istoricul real este disponibil în repository-ul GitHub și local:

```bash
git log --pretty=format:'%h | %an | %ad | %s' --date=short
```

Commiturile existente la acest stadiu:

```text
3c8f791 | AlessioBog     | 2026-11-11 | requirements+file move
4f81f2d | GorceaRazvan   | 2026-11-11 | Add files via upload
2c87213 | GorceaRazvan   | 2026-11-11 | Add files via upload
d285f5b | Alessio Bogdan | 2026-11-10 | requirements
68daaa1 | AlessioBog     | 2026-11-09 | first commit
```

Numele din istoric corespund conturilor GitHub ale echipei: `AlessioBog` / `Alessio Bogdan` (Bogdan Alessio) și `GorceaRazvan` (Gorcea Razvan-Alin).

Pentru a evidenția contribuțiile pe componente, commiturile se pot filtra pe autor:

```bash
git log --author="Alessio" --oneline
git log --author="Gorcea" --oneline
```

Recomandare pentru predare: fiecare membru face commituri separate pentru partea lui (backend respectiv frontend) și documentația aferentă, astfel încât istoricul să reflecte clar progresul și contribuția individuală.
