# Modelul de date și persistența · UniMeet beta

Modelul de date corespunde codului din `backend/app/models.py`. Beta-ul folosește patru tabele: `users`, `events`, `registrations` și `feedbacks`. Toate sunt definite ca modele SQLAlchemy și create automat la pornirea aplicației.

## 1. Diagrama entităților și relațiilor

```mermaid
erDiagram
    USERS ||--o{ EVENTS : "organizeaza"
    USERS ||--o{ REGISTRATIONS : "face"
    USERS ||--o{ FEEDBACKS : "scrie"
    EVENTS ||--o{ REGISTRATIONS : "primeste"
    EVENTS ||--o{ FEEDBACKS : "colecteaza"

    USERS {
        int id PK
        string name
        string email UK
        string password_hash
        string role
        datetime created_at
    }

    EVENTS {
        int id PK
        int organizer_id FK
        string title
        text description
        string location
        datetime event_date
        int capacity
        datetime created_at
    }

    REGISTRATIONS {
        int id PK
        int user_id FK
        int event_id FK
        string status
        datetime created_at
    }

    FEEDBACKS {
        int id PK
        int event_id FK
        int user_id FK
        int rating
        text comment
        datetime created_at
    }
```

## 2. Descrierea tabelelor

### `users`

| Câmp | Tip | Constrângeri | Observații |
| :--- | :--- | :--- | :--- |
| `id` | Integer | PK, indexat | Cheie primară |
| `name` | String(80) | obligatoriu | Numele afișat |
| `email` | String(255) | unic, indexat, obligatoriu | Folosit la autentificare |
| `password_hash` | String(255) | obligatoriu | Hash PBKDF2, niciodată parola în clar |
| `role` | String(20) | obligatoriu, implicit `user` | `user` sau `organizer` |
| `created_at` | DateTime | obligatoriu | Momentul înregistrării (UTC) |

### `events`

| Câmp | Tip | Constrângeri | Observații |
| :--- | :--- | :--- | :--- |
| `id` | Integer | PK, indexat | Cheie primară |
| `organizer_id` | Integer | FK → `users.id`, indexat, obligatoriu | Proprietarul evenimentului |
| `title` | String(150) | obligatoriu | Validat minim 3 caractere |
| `description` | Text | obligatoriu | Validat minim 10 caractere |
| `location` | String(150) | obligatoriu | Validat minim 3 caractere |
| `event_date` | DateTime | indexat, obligatoriu | Data și ora evenimentului |
| `capacity` | Integer | opțional | Dacă e `NULL`, nu există limită |
| `created_at` | DateTime | obligatoriu | Momentul creării |

### `registrations`

| Câmp | Tip | Constrângeri | Observații |
| :--- | :--- | :--- | :--- |
| `id` | Integer | PK, indexat | Cheie primară |
| `user_id` | Integer | FK → `users.id`, obligatoriu | Participantul |
| `event_id` | Integer | FK → `events.id`, obligatoriu | Evenimentul |
| `status` | String(20) | obligatoriu, implicit `confirmed` | `confirmed` sau `cancelled` |
| `created_at` | DateTime | obligatoriu | Momentul primei înscrieri |

Constrângere: `UNIQUE(user_id, event_id)` (`uq_user_event`) — un utilizator nu poate avea două rânduri pentru același eveniment.

### `feedbacks`

| Câmp | Tip | Constrângeri | Observații |
| :--- | :--- | :--- | :--- |
| `id` | Integer | PK, indexat | Cheie primară |
| `event_id` | Integer | FK → `events.id`, obligatoriu | Evenimentul evaluat |
| `user_id` | Integer | FK → `users.id`, obligatoriu | Participantul care a scris |
| `rating` | Integer | obligatoriu, `1 ≤ rating ≤ 5` | Nota acordată |
| `comment` | Text | opțional, max. 500 caractere | Validat în Pydantic |
| `created_at` | DateTime | obligatoriu | Momentul trimiterii |

Constrângeri: `UNIQUE(user_id, event_id)` (`uq_user_event_feedback`) și `CHECK(rating BETWEEN 1 AND 5)` (`ck_feedback_rating`).

## 3. Relații și reguli de business

- Un `User` cu rol `organizer` poate avea mai multe `Event`-uri (`User.organized_events`).
- Un `User` poate avea mai multe `Registration`-uri și `Feedback`-uri.
- Un `Event` are un singur organizator, mai multe înscrieri și mai multe feedback-uri.
- Înscrierea se face prin `POST /api/events/{id}/register`; dacă există deja o înscriere `cancelled`, aceasta este reactivată (`status = confirmed`), nu duplicată.
- Anularea (`DELETE /api/events/{id}/register`) setează `status = cancelled` și păstrează rândul pentru istoric.
- Capacitatea se calculează numărând **doar** înscrierile cu `status = confirmed`.
- Feedback-ul poate fi creat doar de un participant cu înscriere `confirmed` și o singură dată per eveniment.

## 4. Mecanismul de persistență

- **ORM:** SQLAlchemy 2 (stil declarativ, `DeclarativeBase`).
- **Sesiune:** `SessionLocal` în `backend/app/database.py`; dependența `get_db` deschide și închide sesiunea pentru fiecare request.
- **Configurare:** `DATABASE_URL` din `backend/app/config.py`:
  - implicit: SQLite în fișierul `backend/app/data/unimeet.db`;
  - opțional: PostgreSQL, prin `export DATABASE_URL="postgresql+psycopg://user:password@host:5432/unimeet"` și `pip install -r requirements-postgres.txt`.
- **Creare schemă:** `Base.metadata.create_all(bind=engine)` rulează în `lifespan` (`main.py`) la pornirea API-ului și în `seed.py`.
- **Date de probă:** `python -m app.seed` creează utilizatorii, evenimentele, înscrierile și un feedback demo. Seed-ul este idempotent: dacă există deja utilizatori, nu modifică baza de date.
- **Indexuri:** `users.email`, `events.organizer_id`, `events.event_date`.

## 5. Limitări

- Nu există încă un tool de migrări (ex. Alembic); schema este creată cu `create_all`, potrivită pentru un prototip beta.
- Ștergerea unui utilizator sau eveniment nu este expusă prin API; legăturile rămân în baza de date.
- Timpii sunt stocați în UTC fără fus orar (naive datetime).
