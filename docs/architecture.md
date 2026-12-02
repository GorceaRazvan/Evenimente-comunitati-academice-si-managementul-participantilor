# Arhitectura aplicației · UniMeet beta

Aplicația folosește o arhitectură **client-server** simplă, împărțită clar între frontend și backend. Frontend-ul React consumă API-ul REST FastAPI; accesul la baza de date se face exclusiv prin backend.

## 1. Diagrama generală

```mermaid
flowchart LR
    subgraph Frontend["Frontend · React + Vite"]
        UI["Pagini și formulare"]
        APIClient["api.ts\n(fetch + Bearer token)"]
        UI --> APIClient
    end

    subgraph Backend["Backend · Python + FastAPI"]
        Router["Rute REST /api/*"]
        Auth["deps.py\n(Bearer, roluri, ownership)"]
        Schemas["schemas.py\n(validare Pydantic)"]
        Logic["main.py\n(reguli de business)"]
        Security["security.py\n(PBKDF2 + HMAC)"]
        Router --> Auth
        Router --> Schemas
        Router --> Logic
        Logic --> Security
    end

    subgraph Persistence["Persistență"]
        ORM["SQLAlchemy ORM"]
        DB[("SQLite implicit\nPostgreSQL opțional")]
        ORM --> DB
    end

    APIClient -->|"HTTP JSON / Bearer"| Router
    Logic --> ORM
```

## 2. Responsabilități pe componente

### Frontend (`frontend/src/`)

| Fișier | Rol |
| :--- | :--- |
| `App.tsx`, `main.tsx` | Pornirea aplicației și rutele SPA |
| `Layout.tsx` | Header responsive, badge `beta`, navigare după rol, footer |
| `AuthContext.tsx` | Starea de autentificare, login/register/logout |
| `ProtectedRoute.tsx` | Restrânge paginile care necesită login sau rol de organizator |
| `api.ts` | Client HTTP centralizat, token din `localStorage`, mesaje de eroare |
| `pages/EventsPage.tsx` | Lista evenimentelor, căutare și filtru pentru evenimente viitoare |
| `pages/EventPage.tsx` | Detalii eveniment, înscriere și feedback |
| `pages/LoginPage.tsx` | Autentificare și înregistrare cu selectare rol |
| `pages/MyActivityPage.tsx` | Înscrierile utilizatorului |
| `pages/OrganizerPage.tsx` | Creare/editare evenimente și vizualizarea feedback-ului |

### Backend (`backend/app/`)

| Fișier | Rol |
| :--- | :--- |
| `main.py` | Aplicația FastAPI și endpoint-urile REST |
| `deps.py` | Dependențe pentru utilizator obligatoriu/opțional și organizer |
| `security.py` | Hash parole PBKDF2 și token Bearer semnat HMAC-SHA256 |
| `schemas.py` | Modele Pydantic pentru request/response și validări |
| `models.py` | Modele SQLAlchemy: `users`, `events`, `registrations`, `feedbacks` |
| `database.py` | Engine, sesiune, `Base` și dependency-ul `get_db` |
| `config.py` | `DATABASE_URL`, `SECRET_KEY`, TTL token, utilitar `utcnow` |
| `seed.py` | Date de probă pentru demonstrație |

## 3. Reguli de business

- doar organizatorul care deține evenimentul îl poate edita și poate consulta feedback-ul;
- un utilizator nu se poate înscrie de două ori la același eveniment;
- înscrierea este respinsă dacă s-a atins capacitatea evenimentului;
- feedback-ul poate fi lăsat o singură dată și numai de un participant înscris.

## 4. Securitate și erori

- Parolele sunt stocate cu PBKDF2 (200.000 de iterații și salt aleatoriu).
- Tokenul Bearer conține `sub`, `role`, `exp` și este semnat HMAC-SHA256.
- Verificarea rolurilor se face în backend, nu doar în interfață.
- Coduri uzuale: `400` regulă încălcată, `401` token lipsă/invalid, `403` drepturi insuficiente, `404` resursă inexistentă, `409` duplicat/conflict, `422` validare Pydantic.
- CORS este deschis pentru dezvoltare locală; în producție trebuie limitat la domeniul frontend-ului.
