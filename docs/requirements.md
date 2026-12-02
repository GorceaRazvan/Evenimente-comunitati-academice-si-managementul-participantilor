# Cerințe · UniMeet beta

Lista de cerințe pentru versiunea beta. Beta-ul acoperă fluxul de bază, iar restul este marcat ca planificat.

## 1. Cerințe funcționale

| Nr. | Cerință | Status |
| :--- | :--- | :--- |
| 1 | Autentificare și înregistrare cu roluri `user` / `organizer` | Implementat |
| 2 | Listarea și consultarea evenimentelor | Implementat |
| 3 | Crearea și editarea evenimentelor de către organizator | Implementat |
| 4 | Înscrierea și anularea înscrierii, cu verificarea capacității | Implementat |
| 5 | Pagina „Activitatea mea" cu înscrierile utilizatorului | Implementat |
| 6 | Feedback cu notă 1-5 și comentariu, vizibil organizatorului | Implementat |
| 7 | Trimitere lucrare (Call for Papers) și aprobare/respingere | Planificat |
| 8 | Construirea agendei cu sală și interval orar | Planificat |
| 9 | Generare diplomă PDF | Planificat |
| 10 | Notificări pe email și resetare parolă | Planificat |

## 2. Cerințe nefuncționale

1. **Securitate de bază:** parolele sunt stocate ca hash PBKDF2, nu în clar; rutele de organizator verifică rolul și proprietarul evenimentului.
2. **Validarea datelor:** câmpurile obligatorii sunt validate, iar înscrierile duble sunt respinse.
3. **Interfață responsive:** paginile funcționează pe laptop și pe telefon.
4. **Persistență simplă:** SQLite implicit, PostgreSQL opțional prin `DATABASE_URL`.
5. **Tratarea erorilor:** răspunsuri clare `400/401/403/404/409/422`.
