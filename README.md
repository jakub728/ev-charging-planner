# EV Charging Planner

Aplikacja do planowania ładowania samochodu elektrycznego w Wielkiej Brytanii:

- **Miks energetyczny UK** na dziś, jutro i pojutrze (dane z [Carbon Intensity API](https://carbonintensity.org.uk/))
- **Najlepszy czas ładowania**: okno z największym udziałem czystej energii (1–6 godzin)
- **Rezerwacja ładowarek**: kalendarz zajętości, rezerwacje do 7 dni do przodu, w czasie Londynu (UK)
- **Konta użytkowników**: rejestracja, logowanie (JWT w cookie `httpOnly`), wylogowanie

## Struktura repozytorium

```
ev-charging-planner/
├── FE/   # frontend: React + Vite + TypeScript
└── BE/   # backend: Node.js + Express + Prisma + PostgreSQL
```

## Wymagania

- Node.js 20+
- npm
- Baza PostgreSQL (lokalna albo w chmurze, np. [Neon](https://neon.tech/))

---

## Backend (`BE/`)

### Technologie

- Express 5, TypeScript, `tsx`
- Prisma 7 z adapterem `@prisma/adapter-pg` (PostgreSQL)
- `jsonwebtoken` + `cookie-parser` (autoryzacja przez cookie `token`)
- `bcryptjs` (hashowanie haseł), `dayjs`
- Vitest + Supertest (testy)

### Instalacja

```bash
cd BE
npm install
```

### Zmienne środowiskowe

Utwórz plik `BE/.env`:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/ev_charging?sslmode=verify-full"
JWT_SECRET="dlugi-losowy-sekret"
PORT=3000
```

### Baza danych

Zastosuj migracje i wygeneruj klienta Prismy:

```bash
npx prisma migrate deploy
npx prisma generate
```

Ładowarki zostały dodane za pomocą POST https://ev.sulisz.pl/api/charger/seed

### Uruchomienie

Wersja produkcyjna backendu działa na własnym serwerze pod domeną **https://ev.sulisz.pl** (API: `https://ev.sulisz.pl/api`).

```bash
npm run dev     # tryb deweloperski (tsx watch) – http://localhost:3000
npm run build   # kompilacja TypeScript do dist/
npm start       # uruchomienie zbudowanej wersji
```

CORS jest skonfigurowany dla frontendu pod `http://localhost:5173` oraz `https://ev-charging-planner-one.vercel.app`.

### API

| Metoda | Endpoint                                 | Auth | Opis                                                    |
| ------ | ---------------------------------------- | :--: | ------------------------------------------------------- |
| GET    | `/api/health`                            |      | Status serwera                                          |
| POST   | `/api/auth/register`                     |      | Rejestracja (`username`, `password`)                    |
| POST   | `/api/auth/login`                        |      | Logowanie, ustawia cookie `token` (ważne 1 h)           |
| POST   | `/api/auth/logout`                       |      | Wylogowanie, czyści cookie                              |
| GET    | `/api/auth/me`                           |  ✅  | Dane zalogowanego użytkownika                           |
| GET    | `/api/energy/mix`                        |      | Miks energetyczny UK na 3 dni                           |
| GET    | `/api/energy/window/:hour`               |      | Najlepsze okno ładowania (`hour`: 1–6)                  |
| GET    | `/api/charger`                           |      | Lista ładowarek                                         |
| GET    | `/api/charger/:chargerId`                |      | Ładowarka z rezerwacjami                                |
| GET    | `/api/reservation/my`                    |  ✅  | Rezerwacje zalogowanego użytkownika                     |
| POST   | `/api/reservation/add`                   |  ✅  | Nowa rezerwacja (`chargerId`, `start`, `end` w ISO/UTC) |
| DELETE | `/api/reservation/delete/:reservationId` |  ✅  | Anulowanie własnej rezerwacji                           |

Kody odpowiedzi przy rezerwacji: `201` utworzono, `400` błędne dane, `401` brak logowania, `403` cudza rezerwacja, `404` brak ładowarki lub rezerwacji, `409` termin zajęty.

### Testy

Testy integracyjne (Vitest + Supertest) wysyłają prawdziwe zapytania do aplikacji Express i działają na **osobnej bazie testowej**.

1. Utwórz pustą bazę PostgreSQL, której **nazwa zawiera `test`** (np. `ev_test`). Testy czyszczą wszystkie tabele przed każdym testem, a zabezpieczenie w `tests/globalSetup.ts` nie pozwoli ich uruchomić na bazie bez `test` w nazwie.
   - W Neonie najlepiej utworzyć osobny branch i w nim nową bazę.
2. Skopiuj szablon i uzupełnij swoim connection stringiem:
   ```bash
   cp .env.test.example .env.test
   ```
   ```env
   DATABASE_URL="postgresql://USER:PASSWORD@HOST/ev_test?sslmode=verify-full"
   JWT_SECRET="test-secret"
   ```
3. Uruchom testy:
   ```bash
   npm test
   ```
   Przy pierwszym uruchomieniu migracje zastosują się automatycznie.

Struktura testów:

```
BE/
├── vitest.config.ts       # ładuje .env.test, globalSetup, setup
└── tests/
    ├── globalSetup.ts     # sprawdza nazwę bazy i robi prisma migrate deploy
    ├── setup.ts           # TRUNCATE tabel przed każdym testem
    ├── helpers.ts         # rejestracja/logowanie, tworzenie ładowarek i rezerwacji
    ├── auth.test.ts       # rejestracja, logowanie, /me, wylogowanie
    ├── reservation.test.ts# tworzenie, konflikty terminów, lista, usuwanie
    ├── charger.test.ts    # lista ładowarek, ładowarka po ID
    └── energy.test.ts     # walidacja parametru godzin
```

Testy `energy` sprawdzają tylko walidację, bo poprawne zapytania odpytują zewnętrzne Carbon Intensity API.

---

## Frontend (`FE/`)

### Technologie

- React + TypeScript, Vite
- React Router
- TanStack Query (pobieranie danych i mutacje)
- FullCalendar (kalendarz zajętości ładowarek)
- dayjs z pluginami `utc` i `timezone` (czas Londynu)
- lucide-react (ikony), CSS Modules
- Vitest + Testing Library (testy)

### Instalacja i uruchomienie

```bash
cd FE
npm install
npm run dev      # http://localhost:5173
npm run build    # build produkcyjny
npm run preview  # podgląd buildu
```

### Strony

| Ścieżka               | Opis                                    |
| --------------------- | --------------------------------------- |
| `/`                   | Strona główna                           |
| `/energy-mix`         | Miks energetyczny Wielkiej Brytanii     |
| `/best-charging-time` | Najlepszy czas ładowania                |
| `/reservation`        | Rezerwacja ładowarki (wymaga logowania) |
| `/login`              | Logowanie                               |

Navbar ma przełącznik jasnego i ciemnego motywu, a poniżej 720px szerokości zwija się do menu hamburgera.

### Rezerwacje: zasady

- Wszystkie godziny są wyświetlane i wybierane w czasie Londynu (`Europe/London`), a do API wysyłane jako ISO w UTC.
- Sloty co 30 minut, od najbliższego pełnego slotu do 7 dni do przodu.
- Godzina końca musi być późniejsza niż godzina początku.
- Niezalogowany użytkownik widzi przycisk przejścia do logowania.

### Testy

```bash
npm test         # tryb watch
npx vitest run   # jednorazowe uruchomienie
```

Konfiguracja znajduje się w `vite.config.ts` (sekcja `test`, środowisko `jsdom`) oraz w `tests/setup.ts`.

Testy komponentów mockują hooki z API przez `vi.mock`, więc nie potrzebują backendu. FullCalendar jest w testach podmieniany na pusty element. Ścieżki w `vi.mock(...)` muszą być identyczne ze ścieżkami importów, inaczej mock się nie podepnie.

```
FE/
├── vite.config.ts
└── tests/
    ├── setup.ts               # jest-dom + cleanup po każdym teście
    └── Reservation.test.tsx   # logowanie, ładowanie/błąd, lista, formularz, przeliczenie czasu UK → UTC
```

### Utwórz własne konto lub używaj konta testowego

```
username: Tester
password: Hasło123
```
