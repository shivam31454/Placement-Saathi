<div align="center">

# Placement Saathi

**Full-stack MERN placement preparation platform featuring a 3D AI mock interviewer, timed MCQ + coding assessments, LeetCode topic analytics, and an ATS resume scanner.**

[![Live Demo](https://img.shields.io/badge/Live_Demo-Visit_Site-2ea44f?style=for-the-badge)](https://placement-saathi.vercel.app)
[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas%20%2F%20Local-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://mongodb.com)

[Features](#features) • [Tech Stack](#tech-stack) • [Folder Map](#folder-map) • [Quick Start](#quick-start) • [Scripts & Testing](#scripts--testing) • [Deployment](#deployment)

</div>

---

## Features

### Student Workspace
- **AI Mock Interview**: Voice + text interview studio with lazy-loaded 3D interviewers (**David** and **Sarah**, Microsoft Rocketbox GLB avatars with meshopt compression, `useLipSync` Oculus viseme mouth animation, blink/gaze/nod motion, and a fallback monogram mode). Uses Web Speech API (`SpeechRecognition` + `speechSynthesis`) and Groq AI.
- **Verified LeetCode Analytics**: 3-step server-verified LeetCode linking (`none` → `pending` with 30-minute expiry code → `verified`). Enforces Display Name ownership checks, duplicate-handle rejection, per-user rate limiting (`express-rate-limit`), and gates topic strength scoring + weak-area problem recommendations behind verified status.
- **Timed Mock Tests & Live Coding**: Proctored test instructions briefing, live test runner with countdown timer (`useTimer`), tab-switch tracking, question palette, confirmation dialog, Monaco Editor (`@monaco-editor/react`), and instant router-state result breakdowns.
- **Resume ATS Scanner**: PDF resume upload (`multer` + `pdf-parse`) scored against job descriptions or core tech keywords, with immediate temporary file cleanup.
- **Learning Hub, Practice Arena & Study Roadmap**: Subject/topic markdown notes (`NoteViewer`), practice problem sets, interactive personalized study roadmap, interview experiences feed, and an always-available AI chat assistant (`AIChatWidget`).
- **IDE Theme System**: Semantic light/dark IDE workspace theme (`ide-tokens.css`, `ThemeToggle`), accessible focus states, and `/licenses` attribution page.

### Admin Portal
- **Dashboard & Analytics**: Overview of students, tests, and assessment activity.
- **Test & Question Builder**: Create and manage mock tests with MCQ and coding questions.
- **Student Management**: Directory search/sorting and individual student performance views.
- **Experience Moderation**: Review and moderate student-submitted interview experiences.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend (`client/`)** | React 19, Vite 7, React Router 7, Tailwind CSS 3, Zustand 5, Axios, Framer Motion, Chart.js (`react-chartjs-2`), Monaco Editor (`@monaco-editor/react`), Three.js + `@react-three/fiber` + `@react-three/drei`, `react-markdown`, `lucide-react` |
| **Backend (`server/`)** | Node.js (CommonJS), Express 4, Mongoose 8, MongoDB, JWT (`jsonwebtoken`), `bcrypt`, `groq-sdk`, `multer`, `pdf-parse`, `axios`, `helmet`, `cors`, `express-rate-limit`, `dotenv` |

---

## Folder Map

```text
Placement Saathi/
├── client/                         # React 19 + Vite SPA
│   ├── public/
│   │   ├── models/                 # male.glb, female.glb + MIT LICENSE files
│   │   └── vite.svg
│   └── src/
│       ├── components/             # chat/, guide/, interview/, landing/, layout/, learning/, ui/, AdminLayout.jsx
│       ├── hooks/                  # useLipSync.js, useTimer.js
│       ├── pages/                  # LandingPage, Licenses, NotFound, auth/, student/, learning/, admin/
│       ├── services/               # api.js, adminService.js, learningService.js, practiceService.js
│       ├── store/                  # useAuthStore.js, useTestStore.js
│       └── styles/                 # ide-tokens.css, landing-ide.css
└── server/                         # Express + Mongoose API
    ├── config/db.js
    ├── controllers/                # admin, ai, analytics, auth, experiences, learning, leetcode, practice, questions, resume, tests
    ├── middleware/                 # auth.js, error.js
    ├── models/                     # User, Test, Question, Result, TestAttempt, Subject, Topic, Progress, PracticeQuestion, Experience
    ├── routes/                     # /api/v1/{auth,tests,questions,analytics,resume,ai,experiences,leetcode,learning,practice,admin}
    ├── scripts/                    # countLeetcodeStates.js, testLeetcodeVerification.js
    ├── uploads/                    # Runtime temp folder for PDF uploads (gitignored except .gitkeep)
    ├── utils/                      # errorResponse.js, serializeUser.js
    ├── index.js                    # API entrypoint
    └── seeder.js                   # Seeds starter Subjects and Topics
```

---

## Quick Start

### Prerequisites
- Node.js `>= 18`
- MongoDB (local `mongod` or MongoDB Atlas)
- Groq API key ([console.groq.com](https://console.groq.com))

### Installation

```bash
git clone https://github.com/shivam31454/Placement-Saathi.git
cd Placement-Saathi

npm --prefix server install
npm --prefix client install
```

### Environment Variables

**Server (`server/.env`):**

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No | API server port (defaults to `5000`) |
| `MONGO_URI` | Yes | MongoDB connection string (local or Atlas) |
| `JWT_SECRET` | Yes | Secret used to sign and verify JWT tokens |
| `GROQ_API_KEY` | Yes | Groq API key for interview, chat, insights, and practice AI endpoints |
| `NODE_ENV` | No | Set to `production` in deployed environments (enables `secure` auth cookies) |

**Client (`client/.env`):**

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_API_URL` | No | Backend base URL (defaults to `http://localhost:5000/api/v1`) |

### Run Development Servers

```bash
# Terminal 1 — Backend API (http://localhost:5000)
npm --prefix server run dev

# Terminal 2 — Frontend Vite dev server (http://localhost:5173)
npm --prefix client run dev
```

*(Optional)* Seed starter Subjects and Topics:

```bash
node server/seeder.js
```

*(Note)* Admin users use `role: 'admin'` on their `users` document in MongoDB.

---

## Scripts & Testing

| Command | Purpose |
| --- | --- |
| `npm --prefix client run dev` | Start Vite dev server |
| `npm --prefix client run build` | Production build to `client/dist` (`design-system` dev route excluded) |
| `npm --prefix client run lint` | Run ESLint across `client/` |
| `npm --prefix client run preview` | Preview production bundle locally |
| `npm --prefix server run dev` | Start Express API with `nodemon` |
| `npm --prefix server start` | Start Express API with `node index.js` |
| `node server/scripts/testLeetcodeVerification.js` | Run LeetCode linking, serialization, uniqueness, concurrency, and rate-limit tests |
| `node server/scripts/countLeetcodeStates.js` | Read-only aggregate count of user LeetCode verification states (prints counts only) |

---

## Deployment

- **Frontend (Vercel)**: Deploy `client/` as a Vite project. [client/vercel.json](client/vercel.json) configures SPA fallback rewrites (`/(.*)` → `/index.html`). Set `VITE_API_URL` to your deployed backend `/api/v1` URL.
- **Backend (Render / Railway / Node host)**: Deploy `server/` with start command `npm start` (`node index.js`) and set `PORT`, `MONGO_URI`, `JWT_SECRET`, `GROQ_API_KEY`, and `NODE_ENV=production`. Set `app.set('trust proxy', 1)` if placing the Express server behind a single reverse proxy.
- **Database**: MongoDB Atlas or self-hosted MongoDB.

---

## Third-Party Asset Credits

The 3D interviewer models (`client/public/models/male.glb` and `female.glb`) originate from the [Microsoft Rocketbox Avatar Library](https://github.com/microsoft/Microsoft-Rocketbox) via [@interviewflowai/talking-avatar](https://github.com/interviewflowai/talking-avatar), both MIT-licensed. Full license texts are included in `client/public/models/` and viewable in the app at `/licenses`.
