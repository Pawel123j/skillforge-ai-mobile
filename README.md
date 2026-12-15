> **Status (2026-12-14):** the React hydration error #418 that blocked the
> browser suite is fixed and covered by regression tests (direct links to every
> screen, task creation and editing, no nested buttons). Native Android/iOS
> execution is still unverified; see [RECOVERY_STATUS.md](RECOVERY_STATUS.md).

# ⚡ SkillForge AI — Mobile Learning Roadmap Assistant

> Mobile app that helps aspiring developers follow structured learning
> roadmaps, complete tasks, build portfolio projects and track progress,
> with a built-in mentor engine.

> **Czym jest „AI" w nazwie.** Silnik mentora jest **oparty na regułach**,
> nie na modelu językowym. Analizuje aktywność użytkownika (dni bez lekcji,
> długość serii, stosunek lekcji do projektów, liczba zaległych zadań, progi
> XP) i wybiera podpowiedź z drabinki warunków. Nie ma tu żadnego wywołania
> API modelu i nie ma na to klucza w konfiguracji.
>
> Warstwa serwisów jest napisana tak, żeby dało się ją podmienić na
> wywołanie modelu bez zmiany reszty aplikacji — sygnatura funkcji i typ
> zwracany zostają te same. To jest jednak plan, a nie stan obecny, i nazwa
> projektu tego nie zmienia.

---

## 📱 App Preview

SkillForge AI guides you from zero to job-ready developer through:
- **Structured roadmaps** for 6 developer career paths
- **Lesson-by-lesson learning** with progress tracking
- **Module quizzes** with XP rewards
- **Task management** to stay organized
- **Portfolio project suggestions** to impress recruiters
- **Podpowiedzi mentora** wyliczane z reguł na podstawie aktywności (nie z modelu językowego)

| Onboarding | Dashboard | Roadmap |
|:---:|:---:|:---:|
| <img src="docs/screenshots/onboarding.png" width="220" alt="Onboarding: wybór celu nauki"> | <img src="docs/screenshots/dashboard.png" width="220" alt="Dashboard: XP, seria, bieżący moduł"> | <img src="docs/screenshots/roadmap.png" width="220" alt="Roadmap: oś modułów z postępem"> |
| **Quiz** | **Mentor** | |
| <img src="docs/screenshots/quiz.png" width="220" alt="Quiz modułu"> | <img src="docs/screenshots/mentor.png" width="220" alt="Mentor: podpowiedzi z reguł"> | |

> Zrzuty z **wersji webowej** (Expo web / react-native-web) w widoku telefonu
> 390×844, w trybie demo. To ten sam kod co w aplikacji natywnej, tylko
> renderowany przez przeglądarkę, więc na iOS i Androidzie czcionki i cienie
> mogą wyglądać nieco inaczej. Szczegóły:
> [docs/screenshots/README.md](docs/screenshots/README.md).

---

## ✨ Features

| Feature | Description |
|--------|-------------|
| 🔐 **Authentication** | Register, login, persistent sessions via Supabase Auth |
| 🎯 **Onboarding** | Select goal, skill level, and daily time commitment |
| 🏠 **Dashboard** | Progress overview, streak, XP, current module, today's task |
| 🗺️ **Roadmap** | Module-based learning paths with progress tracking |
| 📖 **Lessons** | Detailed lesson content with completion tracking |
| 📝 **Quizzes** | Multiple-choice quizzes per module with scoring |
| ✅ **Tasks** | Full CRUD task manager with status and due dates |
| 🚀 **Projects** | Suggested + custom portfolio projects with GitHub links |
| 🧠 **Mentor** | Silnik regułowy; architektura przygotowana pod podmianę na model |
| 👤 **Profile** | Edit name, change goal/time, toggle dark/light theme |

---

## 🎓 Learning Paths

| Path | Description | Modules |
|------|-------------|---------|
| 🎨 **Frontend Developer** | HTML, CSS, JavaScript, React, TypeScript | 8 |
| ⚙️ **Backend Developer** | Node.js, REST APIs, Databases, Auth, Cloud | 8 |
| 📱 **Mobile Developer** | React Native, Expo, Navigation, Publishing | 7 |
| 🔒 **Cybersecurity** | Networking, Linux, Ethical Hacking, OWASP | 9 |
| 📊 **Data Analyst** | Python, SQL, Visualization, Machine Learning | 7 |
| 🐍 **Python Developer** | Python, OOP, APIs, Django/FastAPI, Automation | 8 |

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | Expo 51 + React Native 0.74 |
| **Language** | TypeScript 5.3 |
| **Navigation** | Expo Router 3 (file-based) |
| **Backend / DB** | Supabase (Auth + PostgreSQL) |
| **State Management** | Zustand 4 |
| **Forms** | React Hook Form + Zod validation |
| **UI** | Custom component library (dark/light) |
| **Storage** | AsyncStorage (session persistence) |

---

## 📂 Project Structure

```
skillforge-ai-mobile/
├── app/                          # Expo Router screens
│   ├── _layout.tsx               # Root layout (auth, theme init)
│   ├── index.tsx                 # Route guard
│   ├── auth/
│   │   ├── login.tsx             # Login screen
│   │   └── register.tsx          # Register screen
│   ├── onboarding/
│   │   └── index.tsx             # 3-step onboarding flow
│   ├── (tabs)/
│   │   ├── _layout.tsx           # Tab bar
│   │   ├── dashboard.tsx         # Dashboard
│   │   ├── roadmap.tsx           # Learning roadmap
│   │   ├── tasks.tsx             # Task manager
│   │   ├── projects.tsx          # Portfolio projects
│   │   ├── mentor.tsx            # AI Mentor screen
│   │   └── profile.tsx           # User profile
│   ├── module/[id].tsx           # Module detail + lessons
│   ├── lesson/[id].tsx           # Lesson reader
│   └── quiz/[moduleId].tsx       # Module quiz
├── src/
│   ├── components/
│   │   ├── common/               # Button, Input, Card, Badge, etc.
│   │   ├── cards/                # ModuleCard, TaskCard, ProjectCard, etc.
│   │   └── forms/                # TaskForm, ProjectForm
│   ├── constants/                # Colors, labels, XP values
│   ├── lib/
│   │   ├── supabase.ts           # Supabase client (mock fallback)
│   │   └── mockData.ts           # Full mock dataset (demo mode)
│   ├── services/                 # Business logic layer
│   │   ├── authService.ts
│   │   ├── profileService.ts
│   │   ├── roadmapService.ts
│   │   ├── taskService.ts
│   │   ├── projectService.ts
│   │   ├── quizService.ts
│   │   ├── progressService.ts
│   │   └── mentorService.ts      # Rule-based AI engine
│   ├── stores/                   # Zustand global state
│   │   ├── authStore.ts
│   │   ├── taskStore.ts
│   │   ├── projectStore.ts
│   │   └── themeStore.ts
│   ├── types/                    # TypeScript interfaces
│   └── utils/                    # Formatting, color helpers
├── supabase/
│   ├── schema.sql                # Full database schema + RLS policies
│   └── seed.sql                  # Seed data for learning paths
├── .env.example                  # Environment variable template
├── app.json                      # Expo configuration
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js 22.13+ or 24.3+ (`engines` in `package.json`; CI uses Node 22 and 24)
- npm 11.19.1, the version pinned in `packageManager`. The npm bundled with
  Node 22 (10.x) rejects this lockfile in `npm ci` (`EUSAGE ... Missing: glob@13.0.7`),
  so use `npx npm@11.19.1 ci` or install it with `npm install --global npm@11.19.1`
  as CI does.
- No global Expo CLI: the project's own CLI runs through `npx expo`.
- Expo Go app on your phone (for testing)

### 1. Clone and Install

```bash
git clone https://github.com/pawel123j/skillforge-ai-mobile.git
cd skillforge-ai-mobile
npx npm@11.19.1 ci   # installs the lockfile and applies patches/ via postinstall
```

### 2. Environment Variables (Optional)

The app runs in **Demo Mode** if no Supabase credentials are provided.

```bash
cp .env.example .env
```

Edit `.env`:
```
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### 3. Run the App

```bash
npx expo start
```

- Press `i` to open iOS simulator
- Press `a` to open Android emulator
- Scan QR code with Expo Go for physical device

---

## 🗄️ Supabase Setup

### 1. Create a Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Note your **Project URL** and **Anon Key** from Settings → API

### 2. Run the Schema

```bash
# In Supabase SQL Editor, paste and run:
supabase/schema.sql
```

### 3. Run Seed Data

```bash
# In Supabase SQL Editor, paste and run:
supabase/seed.sql
```

### 4. Configure Environment

Add your Supabase URL and Anon Key to `.env`

### Database Schema

```sql
profiles         -- User profiles, goals, preferences
learning_paths   -- 6 career paths
modules          -- Learning modules per path
lessons          -- Lessons per module
tasks            -- User tasks (CRUD)
projects         -- Portfolio projects
quiz_questions   -- Multiple choice questions per module
quiz_results     -- User quiz scores
user_progress    -- XP, streak, completed lessons/modules
```

### Security (RLS)

- ✅ Users can only read/write their own `profiles`, `tasks`, `projects`, `quiz_results`, `user_progress`
- ✅ `learning_paths`, `modules`, `lessons`, `quiz_questions` are readable by all authenticated users
- ✅ Service role key is never exposed in the frontend
- ✅ Automatic profile + progress creation on signup via database trigger

### Session handling

- When Supabase rejects the refresh token of an expired stored session while
  the app is open (`SIGNED_OUT`), the account data is cleared and the app
  returns to the login screen. A successful refresh, or a network failure that
  leaves the session stored, keeps the user where they are.
- A sign-up that needs email confirmation leaves nobody signed in on this
  device: a session stored for a previously signed-in account is ended locally
  (`signOut({ scope: 'local' })`; other devices are not affected), so a reload
  opens the login screen instead of restoring that account.
- After signing in, the `/` route guard chooses the next screen, as on app
  start: an unfinished onboarding is resumed (from its first step, because
  choices are only saved by the final step), otherwise the dashboard opens.

---

## 🌐 Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `EXPO_PUBLIC_SUPABASE_URL` | Your Supabase project URL | No (uses mock mode) |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anon/public key | No (uses mock mode) |

> ⚠️ **Never commit `.env` files.** The `.gitignore` already excludes them.

---

## 🎨 Demo Mode

If Supabase credentials are not configured, the app automatically runs in **Demo Mode**:
- Uses a full mock dataset with realistic data
- All features work — roadmap, tasks, projects, mentor, quiz
- No network calls are made
- Perfect for running and evaluating locally

Przełącznik jest jeden i jest jawny: `IS_MOCK_MODE` w `src/lib/supabase.ts`.
Ustawia się sam na `true`, gdy w konfiguracji nie ma adresu i klucza
Supabase — nie ma osobnej flagi do zapomnienia. Serwisy sprawdzają go
u siebie i zwracają dane z `src/lib/mockData.ts`.

**Do oceny projektu nie trzeba niczego konfigurować.** `npm install`
i `npx expo start` wystarczą; Supabase jest potrzebny dopiero, gdy chcesz
trwałych danych i logowania między urządzeniami.

Zrzuty ekranu: patrz [docs/screenshots/README.md](docs/screenshots/README.md).

---

## ✅ Testy, lint i CI

```bash
npm run lint -- --max-warnings 0
npm run type-check
npm test
```

`npm test` (Jest, 89 testów na 2026-11-29) obejmuje ekrany, sesję i zmianę
konta (prawdziwy klient supabase-js z lokalnym adapterem HTTP), sklepy, serwisy
i silnik mentora. Lint działa bez dopuszczalnych ostrzeżeń.

CI (`.github/workflows/ci.yml`) ma trzy zadania: `quality` (bramka
bezpieczeństwa, toolchain, lint, typy, Jest, eksport web z konfiguracją Supabase
i w trybie demo, testy przeglądarkowe), `auth-postgrest` (prawdziwe Auth i
PostgREST w jednorazowych kontenerach) oraz `database-policies` (polityki RLS
na PostgreSQL 16). Szczegóły i wymagania lokalne: sekcja
„Verified development checks” poniżej.

---

## ⚠️ Znane podatności zależności

Projekt działa na Expo SDK 58 / React Native 0.88. Na 2026-11-29 `npm audit`
nie zgłasza żadnych podatności. `npm run security:check` blokuje CI przy
każdym nieoczekiwanym zgłoszeniu; stan lokalnych poprawek (braces, sprintf-js)
i ich termin przeglądu opisuje [SECURITY_PATCH.md](SECURITY_PATCH.md).

---

## 🧠 Silnik mentora

The mentor screen uses a **rule-based engine** that analyzes:
- Days since last activity → inactivity warnings
- Streak days → streak milestone celebrations
- Completed lessons vs. projects → actionable suggestions
- Pending task count → focus reminders
- XP milestones → achievement messages

If the tasks or projects the rules read cannot be loaded (an error, or no
answer within 15 seconds), the mentor shows an error with **Try Again** instead
of insights computed from missing data.

The service layer is designed to be **drop-in replaced** with OpenAI API:

```typescript
// src/services/mentorService.ts
// Replace generateMentorInsight() with an OpenAI chat completion call
// The function signature and return types stay the same
```

---

## 📊 XP System

| Action | XP Reward |
|--------|-----------|
| Complete a lesson | +50 XP |
| Complete a task | +25 XP |
| Complete a project | +200 XP |
| Pass a quiz | +100 XP |
| Streak day bonus | +10 XP |

Levels: Newcomer → Apprentice → Learner → Developer → Practitioner → Engineer → Senior Dev → Expert

---

## 📱 Building for Production

### Install EAS CLI

```bash
npm install -g eas-cli
eas login
eas build:configure
```

### Build for iOS / Android

```bash
eas build --platform ios
eas build --platform android
```

### Submit to App Store / Play Store

```bash
eas submit --platform ios
eas submit --platform android
```

---

## 🔮 Future Improvements

- [ ] **OpenAI GPT-4 Mentor** — Replace rule engine with conversational AI
- [ ] **Push Notifications** — Daily learning reminders and streak alerts
- [ ] **Social Features** — Follow other learners, compare streaks
- [ ] **Video Lessons** — Embedded video player with timestamps
- [ ] **Code Sandbox** — In-app code editor with live preview
- [ ] **Certificates** — Shareable completion certificates per path
- [ ] **Community** — Q&A forum and study groups
- [ ] **Analytics Dashboard** — Weekly/monthly learning reports
- [ ] **Offline Mode** — Cache lessons for offline reading
- [ ] **Apple/Google Login** — OAuth social login

---

## 🏆 Portfolio Description

**SkillForge AI** is a mobile demo with an optional Supabase backend, demonstrating:

- **Full-stack mobile architecture** — Expo + React Native + TypeScript + Supabase
- **Authentication flows** — Registration, login, session persistence, route guards
- **Complex state management** — Multiple Zustand stores with async actions
- **Form validation** — React Hook Form + Zod schemas
- **Clean service layer** — Separation of concerns between UI and business logic
- **Database design** — Relational schema with RLS security policies
- **Mock/real data strategy** — Demo mode when Supabase configuration is absent; configured backend failures are not silently replaced with mock data
- **Rule-based AI system** — Extensible mentor engine with OpenAI-ready architecture
- **Dark/light theming** — System-level theme with persistent user preference
- **Mobile UX patterns** — Pull-to-refresh, modals, tab navigation, loading states

This project is ready to present in technical interviews and demonstrates real-world patterns used in production mobile applications.

---

## 📄 License

Wszelkie prawa zastrzeżone. © 2026 Paweł Jankowicz. Bez pisemnej zgody autora nie wolno używać, kopiować, modyfikować ani rozpowszechniać kodu. Szczegóły: [LICENSE](LICENSE).

---

Built with ⚡ by [SkillForge AI](https://github.com/pawel123j/skillforge-ai-mobile)

## Verified development checks

Use Node 22 and npm 11.19.1 (`npx npm@11.19.1 ci`, see Prerequisites), then
run the same steps as the `quality` job in `.github/workflows/ci.yml`. None of
them needs a backend, an account or network access beyond the install:

```bash
npm run security:check
npm run test:toolchain
npm run lint -- --max-warnings 0
npm run type-check
npm test
CI=1 EXPO_OFFLINE=1 npx expo export --platform web
```

ESLint 9 uses the Expo flat configuration in `eslint.config.js`.

Checks that need more than Node:

| Check | Needs | Command |
|---|---|---|
| Database policies (RLS) | Python 3.12+, an isolated PostgreSQL 16 | `SKILLFORGE_TEST_ADMIN_URL=... python -m pytest -q supabase/tests` |
| Auth/PostgREST stack | Docker daemon | `python supabase/tests/run_local_stack.py` |
| Browser regressions | Chrome/Chromium with a working sandbox; run as a non-root user (Chromium refuses its sandbox as root) | `python -m pytest -q e2e` (after the web export) |
| Android/iOS | EAS account, devices or emulators | see "Building for Production" |

The Jest/Expo screen regressions exercise missing lessons (a link to an
unknown lesson shows an error with a "Choose another lesson" action: back when
there is history, otherwise the roadmap), empty and
failed quizzes, progress changes without remounting, backend module metadata,
and failed onboarding. They use controlled service responses, not a live
Supabase deployment. The browser suite (`e2e/`) opens every screen by a direct
link and fails on any page error, creates and edits tasks after a direct link to
`/tasks`, checks that a task's status button does not open the edit form, and
shows the missing-lesson screen at a mobile viewport.

### Serving the web export (hydration #418)

`expo export --platform web` pre-renders one HTML file per route (`tasks.html`,
`lesson/[id].html`, `+not-found.html`). The host must serve that file for the
route, as `npx expo serve` does. A single-page-app fallback that answers every
unknown path with `index.html` gives React the markup of `/` while the router
renders another screen, and the page throws React error #418. The browser tests
use the same resolution as `expo serve` (`e2e/browser_support.py`).

On web every `TouchableOpacity` is a `<button>`, so the task and project cards
keep their edit, status and delete buttons side by side: a `<button>` nested in
another is invalid HTML and breaks hydration of pre-rendered markup.

Without Supabase settings, task/project/progress data is a session-only demo
and resets on reload. Theme preferences are persisted. Supabase authentication,
RLS, offline behavior and Android/iOS release builds still require validation
against a configured backend and devices. These checks do not establish
production readiness. The mentor uses rules, not a deployed language model.


### Testy przeglądarkowe

Po zainstalowaniu zależności aplikacji i zbudowaniu frontendu zgodnie z README / workflow `browser.yml` (lub jobem browser w `ci.yml`):

```bash
python -m venv .venv-e2e
# Aktywuj ten venv przed dalszymi poleceniami.
python -m pip install -r e2e/requirements.txt
python -m playwright install chromium
python -m pytest -q e2e
```

Na Linux może być potrzebne `python -m playwright install --with-deps chromium` z uprawnieniami administratora. Alternatywnie `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` wskazuje istniejący Chromium. Testy uruchamiają i zatrzymują własny serwer, używają nowego kontekstu przeglądarki i zapisują logi w ignorowanym `e2e/artifacts/`. Pełny backend musi mieć zainstalowane swoje zależności; `E2E_API_PYTHON` jest opcjonalnym wyborem jego interpretera w AutoDesk/BankGuard. Testy nie uruchamiają wdrożenia.


## Zależności i ograniczenia bezpieczeństwa (2026-10-17)

Po aktualizacji zależności wymuszono jedną wersję React Native/React przez `overrides` zgodne z wersjami głównymi aplikacji, a renderer testów przypięto do React 18.2.0. Zapobiega to zainstalowaniu RN 0.88 jako zagnieżdżonego peer dependency w projekcie RN 0.74.5. Czyste `npm ci`, lint bez ostrzeżeń, typy, 7 regresji ekranów, eksport i browser E2E zostały sprawdzone po tej zmianie.

## Walidacja etapu 2 — 2026-10-18

`tar` jest przypięty do 7.5.22. Wersjonowana poprawka `patches/@expo+cli+0.18.31.patch` dostosowuje oba importy CLI do API tar 7; samo podbicie wersji łamało ekstrakcję. `npm ci` stosuje patch automatycznie. `npm run test:toolchain` sprawdza 4 przypadki: ekstrakcję szablonu, fallback bez systemowego tar, gałąź win32 i odrzucenie wyjścia poza katalog. Gałąź win32 jest symulowana, nie jest testem systemu Windows.

Rejestracja respektuje profil tworzony przez trigger, nie wykonuje powtórnego INSERT i pokazuje stan wymagający potwierdzenia e-mail, jeśli Supabase nie zwróci sesji. Błędy odczytu profilu/progresu nie uruchamiają inicjalizacji danych. Trigger ma pusty `search_path`; istniejące bazy aktualizuje `supabase/migrations/20261018_function_search_path.sql`. Seed quizu jest powtarzalny bez tworzenia nowych duplikatów; nie usuwa starych danych.

Testy RLS: zainstaluj `supabase/tests/requirements.txt`, ustaw SKILLFORGE_TEST_ADMIN_URL na **izolowany** PostgreSQL z CREATEDB, uruchom `python -m pytest -q supabase/tests`. Powstaje własna baza UUID. 25 testów sprawdza faktyczne polityki PostgreSQL dla dwóch użytkowników i anonima, cudze odczyty/zapisy, triggery i seed. Lokalny kontrakt auth.uid() nie zastępuje walidacji hostowanego Supabase Auth/PostgREST.

Czyste npm ci, lint/typy, 14 Jest, 4 toolchain, 25 RLS, eksport web i 1 E2E PASS. Krytyczny tar usunięty; audyt nadal wykazuje 70 high, 29 moderate i 1 low w starym SDK (0 critical). Android/iOS i pełna integracja hostowana pozostają niezweryfikowane. Projekt pozostaje PARTIAL.

### Etap 3 — migracja SDK (2026-10-19)

Aplikacja używa Expo 58.0.14 / React Native 0.88.0 / React 19.3.0 zgodnie z
oficjalną macierzą SDK. `npm ci`, lint, typy, 16 testów aplikacji, eksport web
oraz bundlowanie JS/Hermes dla Android/iOS przeszły lokalnie. Te ostatnie nie
są buildami APK/IPA ani testami urządzeń. Testy zmiany lekcji/modułu chronią
przed pozostawieniem poprzedniego stanu po nawigacji.

[SECURITY_PATCH.md](SECURITY_PATCH.md) opisuje trzy ograniczone poprawki i bramkę
`npm run security:check`. Surowy audit na 2026-10-19: **58 high, 18 moderate, 0 critical**
(na 2026-11-29: 0 zgłoszeń, zob. SECURITY_PATCH.md);
wszystkie ówczesne advisories dotyczyły wskazanych lokalnych poprawek. Nie był
to wtedy audit zerowy. Dawna poprawka importów SDK 51 została usunięta po czterech
regresjach ekstraktora SDK 58. Pozostały patch-package stosuje nowe poprawki.

[Supabase integration](supabase/tests/README.md) opisuje rzeczywisty lokalny
Auth/PostgREST oraz RLS. Bieżące E2E web wymagają poprawnie działającego sandboxa
Chromium; uruchomienie w tej chmurze zostało zablokowane przed startem aplikacji
przez niewłaściwego właściciela pomocnika SUID. Sandbox pozostaje włączony.
Android/iOS release i urządzenia nadal pozostają do walidacji. Status: PARTIAL.
