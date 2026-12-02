# Testare · UniMeet beta

Documentul descrie scenariile de testare, datele de probă, rezultatele obținute și limitările identificate.

## 1. Rulare automată

```bash
cd backend
python -m pytest -q
```

Testele folosesc un client FastAPI cu o bază SQLite în memorie, deci nu afectează datele locale.

### Scenarii acoperite

| Test | Ce verifică |
| :--- | :--- |
| `test_health_and_validation` | Health-check, validare date de intrare, email duplicat, acces interzis pentru rol greșit |
| `test_complete_end_to_end_flow` | Creare eveniment, înscriere, înscriere duplicată, limită de capacitate, feedback, „Activitatea mea", anulare |
| `test_organizer_can_update_only_own_event` | Un organizator nu poate edita evenimentul altuia (`403`) |

### Rezultate obținute

```text
3 passed, 1 warning
```

Avertismentul provine din `TestClient` (Starlette/httpx), nu afectează funcționalitatea.

## 2. Date de probă (seed)

Create cu `python -m app.seed` din folderul `backend/`:

| Email | Rol | Parolă |
| :--- | :--- | :--- |
| `organizer@unimeet.ro` | organizer | `Demo1234!` |
| `student@unimeet.ro` | user | `Demo1234!` |
| `speaker@unimeet.ro` | user | `Demo1234!` |

Evenimente demo: „Zilele Cercetarii Studentesti 2026", „Workshop de Dezvoltare Web" și un eveniment trecut „Sarbatoarea Comunitatii Academice". Sunt create și câteva înscrieri, plus un feedback demo pentru evenimentul trecut. Seed-ul nu modifică baza de date dacă există deja utilizatori.

## 3. Verificare frontend

```bash
cd frontend
npm run typecheck
npm run build
```

Verifică tipurile TypeScript și build-ul de producție.

## 4. Verificare manuală (demonstrație)

1. Pornește backend-ul și frontend-ul conform [README](../README.md).
2. Autentifică-te ca `organizer@unimeet.ro` și creează un eveniment.
3. Autentifică-te ca `student@unimeet.ro`, înscrie-te la eveniment și lasă feedback.
4. Revino ca organizator și confirmă că feedback-ul și nota medie apar în panou.
5. Verifică pagina **„Activitatea mea"**.

## 5. Erori și limitări identificate

- Funcționalitățile Call for Papers, agenda și diploma PDF sunt planificate, nu implementate.
- Nu există teste automate pentru interfață (doar `typecheck` și `build`).
- Nu există migrări de schemă; baza de date se creează cu `create_all`.
- Datele sunt locale (SQLite) și nu există încă un mediu de producție securizat.
- CORS este deschis pentru dezvoltare locală.
