<div align="center">

<img src="docs/assets/banner.svg" alt="Placement Saathi: 3D AI mock interviews, LeetCode topic analytics, timed tests and an ATS resume scanner" width="100%" />

<br />

### 🎯 Rehearse the interview. Practise what you're weak at.

<p>
  <a href="https://placement-saathi.vercel.app"><img src="https://img.shields.io/badge/%F0%9F%9A%80_Live_Demo-Visit_Site-2EA44F?style=for-the-badge" alt="Live demo" /></a>
  <img src="https://img.shields.io/badge/Status-Live-5FE3F0?style=for-the-badge&labelColor=0E1220" alt="Status: live" />
  <img src="https://img.shields.io/badge/MERN-Full_Stack-FF7EB6?style=for-the-badge&labelColor=0E1220" alt="MERN full stack" />
</p>

<p>
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/Vite-7-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 7" />
  <img src="https://img.shields.io/badge/Tailwind-3-38BDF8?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 3" />
  <img src="https://img.shields.io/badge/Three.js-3D-000000?style=for-the-badge&logo=threedotjs&logoColor=white" alt="Three.js" />
</p>
<p>
  <img src="https://img.shields.io/badge/Node.js-18+-339933?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js 18+" />
  <img src="https://img.shields.io/badge/Express-4-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express 4" />
  <img src="https://img.shields.io/badge/MongoDB-Atlas_%2F_Local-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB" />
  <img src="https://img.shields.io/badge/Groq-AI-F55036?style=for-the-badge" alt="Groq AI" />
</p>

<p>
  <a href="#-features"><img src="https://img.shields.io/badge/-Features-5FE3F0?style=flat-square" alt="Features" /></a>
  <a href="#-how-it-works"><img src="https://img.shields.io/badge/-How_it_works-B69CFF?style=flat-square" alt="How it works" /></a>
  <a href="#-quick-start"><img src="https://img.shields.io/badge/-Quick_start-7EE787?style=flat-square&logoColor=black" alt="Quick start" /></a>
  <a href="#-deployment"><img src="https://img.shields.io/badge/-Deployment-FFC857?style=flat-square" alt="Deployment" /></a>
  <a href="#-roadmap"><img src="https://img.shields.io/badge/-Roadmap-FF7EB6?style=flat-square" alt="Roadmap" /></a>
</p>

</div>

<!--
SCREENSHOTS: add 4 images to docs/screenshots/ and uncomment this block.

<p align="center">
  <img src="docs/screenshots/landing.png" width="49%" alt="Landing page" />
  <img src="docs/screenshots/dashboard.png" width="49%" alt="Dashboard with LeetCode topic analysis" />
</p>
<p align="center">
  <img src="docs/screenshots/mock-interview.png" width="49%" alt="3D AI mock interview" />
  <img src="docs/screenshots/live-test.png" width="49%" alt="Timed live test with code editor" />
</p>
-->

<img src="docs/assets/divider.svg" width="100%" alt="" />

## 💡 Why Placement Saathi

Students usually practise on scattered tools: one site for coding problems, another for aptitude tests, a third for resumes, and nothing for interview rehearsal. **Placement Saathi puts the whole placement process in one place and points practice at the topics where you are actually losing marks.**

| | |
| :-- | :-- |
| 🎤 **Rehearse** | Talk to an AI interviewer that answers back. |
| 🧠 **Target** | Practise the topics your own verified LeetCode history shows you are weak in. |
| ⏱️ **Simulate** | Sit realistic timed tests with a question palette, code editor and instant results. |
| 📄 **Polish** | Check your resume against a job description before a recruiter does. |

<img src="docs/assets/divider.svg" width="100%" alt="" />

## ✨ Features

<table>
  <tr>
    <td width="50%" valign="top">

### 🎤 AI Mock Interview
Voice and text studio with two **3D interviewers**: **David** (technical) and **Sarah** (senior HR).
Lip-sync, blinking, gaze and nods, live transcript with timestamps, recording with playback and download. Falls back to a simple view if WebGL is unavailable.

    </td>
    <td width="50%" valign="top">

### 📊 LeetCode Analytics
**Verified** account linking, a strength score for every topic (🟢 strong, 🟡 average, 🔴 weak) and recommended problems for your weak topics.

    </td>
  </tr>
  <tr>
    <td valign="top">

### ⏱️ Timed Mock Tests
Briefing page, countdown, MCQ and coding questions, **Monaco** editor with a run console, mark for review, question palette, tab-switch warning and a submit confirmation.

    </td>
    <td valign="top">

### 🏁 Result Breakdown
Score, accuracy, pass or fail, time taken and a per-question review straight after you submit.

    </td>
  </tr>
  <tr>
    <td valign="top">

### 📄 ATS Resume Scanner
Upload a PDF, add a job description, get a match score plus **matched** and **missing** keywords.

    </td>
    <td valign="top">

### 📚 Learning Hub
Subject notes in Markdown and ten-question AI practice sets with explanations and keyboard shortcuts (<kbd>1</kbd>-<kbd>4</kbd>, <kbd>←</kbd> <kbd>→</kbd>).

    </td>
  </tr>
  <tr>
    <td valign="top">

### 🗺️ Study Roadmap
A week-by-week plan with tasks you can tick off. Progress is saved per user.

    </td>
    <td valign="top">

### 💬 Interview Stories and AI Chat
Read, filter and share real interview experiences, and ask the always-available AI assistant for help.

    </td>
  </tr>
</table>

<details>
<summary><b>🛠️ Admin portal</b></summary>

<br />

- 📈 **Overview** of students and tests with quick actions.
- 👥 **Student management** with search, sorting, pagination and a per-student performance view.
- 📝 **Test builder** with a question builder (add, duplicate, reorder, delete).
- 🗂️ **Test management** with search and delete.

</details>

<details>
<summary><b>🎨 Design system</b></summary>

<br />

One dark-first, light-supported **IDE theme** (`client/src/styles/ide-tokens.css`): Space Grotesk and JetBrains Mono, window-style panels, and status colours that always mean the same thing.

| Colour | Meaning |
| :-- | :-- |
| 🟦 Cyan | Primary action and focus |
| 🟩 Green | Strong, correct, passed |
| 🟨 Amber | Average, warning, marked for review |
| 🟥 Pink | Weak, wrong, missing, error |
| 🟪 Violet | Information |

Accessible focus states, reduced-motion support and WCAG AA contrast checks.

</details>

<img src="docs/assets/divider.svg" width="100%" alt="" />

## ⚙️ How It Works

### 🔐 Verified LeetCode linking

Students must **prove they own** the LeetCode account before any analysis is shown.

```mermaid
stateDiagram-v2
    [*] --> none
    none --> pending: Enter username (code, 30 min expiry)
    pending --> pending: Reload page (same code, countdown continues)
    pending --> none: Cancel or code expires
    pending --> verified: Code found in LeetCode profile
    verified --> none: Unlink
```

1. 📝 Enter your LeetCode username. The server creates a one-time code and stores it as **pending**. The username is **not** saved as verified yet.
2. 📋 Paste the code into your LeetCode profile Display Name.
3. ✅ The server checks the profile. Only after it matches does the account become **verified** and analysis appear.

Duplicate handles across accounts are rejected, and the pending code survives a page reload.

### 🎤 AI mock interview loop

```mermaid
flowchart LR
    A([🎙️ You speak or type]) --> B[Speech recognition]
    B --> C[POST /ai/interview]
    C --> D[Groq LLM reply]
    D --> E[Speech synthesis]
    E --> F[🧑‍💼 3D interviewer lip-sync]
    F --> A
    style A fill:#5FE3F0,stroke:#0E1220,color:#07202A
    style D fill:#B69CFF,stroke:#0E1220,color:#0E1220
    style F fill:#FF7EB6,stroke:#0E1220,color:#0E1220
```

The microphone starts listening after the interviewer finishes and **auto-submits after 5 seconds of silence**. The whole session is recorded in your browser for playback and download.

<img src="docs/assets/divider.svg" width="100%" alt="" />

## 🧰 Tech Stack

| Layer | Technologies |
| :-- | :-- |
| 🖥️ **Frontend** (`client/`) | React 19, Vite 7, React Router 7, Tailwind CSS 3, Zustand 5, Axios, Framer Motion, Chart.js, Monaco Editor, Three.js with `@react-three/fiber` and `@react-three/drei`, `react-markdown`, `lucide-react` |
| 🗄️ **Backend** (`server/`) | Node.js (CommonJS), Express 4, Mongoose 8, MongoDB, JWT, `bcrypt`, `groq-sdk`, `multer`, `pdf-parse`, `axios`, `helmet`, `cors`, `express-rate-limit`, `dotenv` |
| 🔌 **External services** | Groq (LLM), LeetCode public GraphQL (verification and stats), Piston public API (browser code execution) |

### 🏗️ Architecture

```mermaid
flowchart TB
    subgraph Browser
        SPA[⚛️ React SPA]
        STT[🎙️ Web Speech API]
        GL[🧊 WebGL 3D interviewer]
    end
    SPA -->|REST /api/v1| API[🟢 Express API]
    API --> DB[(🍃 MongoDB)]
    API --> GROQ[🤖 Groq LLM]
    API --> LC[🧩 LeetCode GraphQL]
    SPA -->|code runs| PIS[▶️ Piston API]
    SPA --- STT
    SPA --- GL
    style SPA fill:#5FE3F0,stroke:#0E1220,color:#07202A
    style API fill:#7EE787,stroke:#0E1220,color:#0E1220
    style DB fill:#FFC857,stroke:#0E1220,color:#0E1220
    style GROQ fill:#B69CFF,stroke:#0E1220,color:#0E1220
```

- The frontend is a single-page app with lazy-loaded routes. The 3D interviewer, Monaco and Chart.js load **only on the pages that need them**.
- The API is stateless (JWT) and organised as routes, controllers, models, middleware and utils.

### 📁 Folder map

```text
Placement-Saathi/
├── 🖥️ client/                    # React 19 + Vite single-page app
│   ├── public/models/            # 3D interviewer GLB files + MIT licenses
│   └── src/
│       ├── components/           # ui/ (design system), layout/, interview/, chat/,
│       │                         # guide/, learning/, landing/
│       ├── hooks/                # useLipSync, useTimer
│       ├── pages/                # public, auth/, student/, learning/, admin/
│       ├── services/             # API clients
│       ├── store/                # Zustand stores (auth, test)
│       └── styles/               # design tokens and landing styles
├── 🗄️ server/                    # Express + Mongoose API
│   ├── config/  controllers/  middleware/  models/  routes/
│   ├── scripts/                  # maintenance and test scripts
│   ├── uploads/                  # temporary PDF uploads (git-ignored)
│   ├── utils/                    # error response, safe user serializer
│   └── index.js                  # API entrypoint
└── 📚 docs/                      # banner, screenshots, design references
```

<img src="docs/assets/divider.svg" width="100%" alt="" />

## 🚀 Quick Start

**Prerequisites:** Node.js 18+, MongoDB (local or Atlas), and a [Groq API key](https://console.groq.com).

```bash
# 1. Clone and install
git clone https://github.com/shivam31454/Placement-Saathi.git
cd Placement-Saathi
npm --prefix server install
npm --prefix client install

# 2. Create server/.env and client/.env (see below)

# 3. Run (two terminals)
npm --prefix server run dev      # API       -> http://localhost:5000
npm --prefix client run dev      # Frontend  -> http://localhost:5173
```

Optional: seed starter subjects and topics with `node server/seeder.js`. To create an admin, set `role: "admin"` on the user document in MongoDB.

<details>
<summary><b>🔑 Environment variables</b></summary>

<br />

**`server/.env`**

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/placement_saathi
JWT_SECRET=replace-with-a-long-random-string
GROQ_API_KEY=your-groq-api-key
NODE_ENV=development
```

| Variable | Required | Description |
| :-- | :-: | :-- |
| `PORT` | No | API port (default `5000`) |
| `MONGO_URI` | ✅ | MongoDB connection string |
| `JWT_SECRET` | ✅ | Secret used to sign JWTs. Use a long random value |
| `GROQ_API_KEY` | ✅ | Groq key for interview, chat, insights and practice generation |
| `NODE_ENV` | No | Set to `production` when deployed |

**`client/.env`**

```env
VITE_API_URL=http://localhost:5000/api/v1
```

> 🔒 Never commit `.env` files. Both are git-ignored.

</details>

<details>
<summary><b>🧪 Scripts and testing</b></summary>

<br />

| Command | Purpose |
| :-- | :-- |
| `npm --prefix client run dev` | Start the Vite dev server |
| `npm --prefix client run build` | Production build to `client/dist` |
| `npm --prefix client run preview` | Serve the production build locally |
| `npm --prefix client run lint` | Run ESLint |
| `npm --prefix server run dev` | Start the API with `nodemon` |
| `npm --prefix server start` | Start the API with `node index.js` |
| `node server/scripts/testLeetcodeVerification.js` | Test LeetCode linking, serializer, uniqueness, concurrency and rate limit |
| `node server/scripts/countLeetcodeStates.js` | Read-only count of users in each LeetCode state (counts only) |

Before opening a pull request, run client lint and build and the server test script.

</details>

<details>
<summary><b>🌐 API overview</b></summary>

<br />

All routes are served under `/api/v1`. Protected routes expect `Authorization: Bearer <token>`.

| Prefix | Purpose |
| :-- | :-- |
| `/auth` | Register, login, current user, password reset |
| `/tests`, `/questions` | Test catalogue, submission, question management |
| `/analytics` | Student analytics and study roadmap |
| `/leetcode` | Verification (initiate, verify, cancel, unlink) and verified-only analytics |
| `/ai` | Interview replies, chat assistant, performance insights |
| `/resume` | PDF upload and ATS analysis |
| `/learning`, `/practice` | Subjects, topics, notes and generated practice sets |
| `/experiences` | Interview experience feed |
| `/admin` | Student directory and test management (admin role only) |

</details>

<img src="docs/assets/divider.svg" width="100%" alt="" />

## 🛡️ Security

- 🔑 Passwords are hashed with `bcrypt`, and sessions use signed JWTs.
- 🙈 The API returns an explicit allow-list of user fields. Password hashes, reset tokens and verification codes are **never** sent in generic responses.
- ✅ LeetCode analytics are returned only for **verified** accounts. Verification codes are one-time and expire after 30 minutes.
- 🚦 Verification initiation is rate-limited per authenticated user.
- 🧱 `helmet` sets secure HTTP headers and `cors` restricts allowed origins.
- 🗑️ Uploaded resumes are deleted immediately after analysis and are not stored.
- 🤫 Secrets live in environment variables only.

> Found a vulnerability? Please open a **private security advisory** on GitHub instead of a public issue.

<img src="docs/assets/divider.svg" width="100%" alt="" />

## ☁️ Deployment

| Part | Where | Notes |
| :-- | :-- | :-- |
| 🖥️ Frontend | **Vercel** | Deploy `client/` as a Vite project. `client/vercel.json` rewrites all routes to `index.html`. Set `VITE_API_URL` to `https://your-api/api/v1`. |
| 🗄️ Backend | **Render, Railway or any Node host** | Deploy `server/`, start command `npm start`. Set `PORT`, `MONGO_URI`, `JWT_SECRET`, `GROQ_API_KEY`, `NODE_ENV=production`. Behind a proxy, set `app.set('trust proxy', 1)`. |
| 🍃 Database | **MongoDB Atlas** | Allow your server's IP in Network Access. |

> 🔐 **HTTPS is required.** Browsers only allow the microphone and camera on secure origins.

**Release order** for changes touching both sides: back up the database, deploy the server, run any migration, then deploy the frontend.

<details>
<summary><b>⚠️ Browser support and limits</b></summary>

<br />

- 🎙️ **Voice input** uses the Web Speech API and works best in **Chrome and Edge**. Safari support is partial and Firefox lacks speech recognition. You can always type your answers.
- 🔊 **Interviewer voice** comes from the browser, so it differs between devices. Lip movement is approximate and driven by the text and word timing.
- 🧊 **3D interviewer** needs WebGL. Without it, a simple monogram interviewer is shown.
- ▶️ **Code execution** in tests uses the public Piston API, which has no uptime guarantee and may rate-limit. The test page keeps your code if a run fails.

</details>

<details>
<summary><b>🩺 Troubleshooting</b></summary>

<br />

| Problem | Fix |
| :-- | :-- |
| Microphone or camera does not start | Allow permissions and use HTTPS (or `localhost` in development). |
| 3D interviewer does not appear | Check WebGL is enabled, that `/models/male.glb` and `/models/female.glb` load with status 200, or use the "simple" view toggle. |
| Nothing happens when linking LeetCode | Restart the API after updates and check the `initiate-verification` request in the Network tab. It is limited to 10 requests per 15 minutes per user. |
| CORS error in the browser | Allow your frontend origin in the server CORS configuration and check `VITE_API_URL`. |
| Cannot connect to MongoDB Atlas | Allow your IP in Atlas Network Access and check `MONGO_URI`. |
| Resume scan fails | Upload a text-based PDF (scanned images cannot be parsed). |

</details>

<img src="docs/assets/divider.svg" width="100%" alt="" />

## 🗺️ Roadmap

- [x] 3D AI interviewer with lip-sync
- [x] Server-verified LeetCode analytics
- [x] Timed tests with code editor and result breakdown
- [x] IDE design system with light and dark themes
- [ ] 📧 Forgot-password flow with real email delivery
- [ ] 🔊 Audio-driven lip-sync using server-side text-to-speech
- [ ] 🔒 Unique database index on verified LeetCode usernames
- [ ] 🤖 Automated API tests and CI on every push
- [ ] 🌍 More languages in the in-browser code runner
- [ ] 🕵️ Server-side tab-switch logging for tests

## 🤝 Contributing

1. 🍴 Fork the repository and create a branch (`feat/short-description`).
2. 🎯 Keep changes focused and follow the existing structure and design tokens (no raw colour values in components).
3. ✅ Run `npm --prefix client run lint`, `npm --prefix client run build` and the server test script.
4. 📬 Open a pull request describing what changed and how you tested it.

## 🙏 Third-Party Credits

- 🧑‍💼 3D interviewer models (`client/public/models/male.glb`, `female.glb`) come from the [Microsoft Rocketbox Avatar Library](https://github.com/microsoft/Microsoft-Rocketbox) via [@interviewflowai/talking-avatar](https://github.com/interviewflowai/talking-avatar). Both are MIT-licensed. Full license texts are in `client/public/models/` and at `/licenses` in the app.
- 🔤 Fonts: [Space Grotesk](https://fonts.google.com/specimen/Space+Grotesk) and [JetBrains Mono](https://www.jetbrains.com/lp/mono/).

<!--
LICENSE: add a LICENSE file to the repository root (for example MIT) and add a "License" section here.
-->

<img src="docs/assets/divider.svg" width="100%" alt="" />

<div align="center">

### ⭐ If Placement Saathi helps you, give it a star!

Built with ❤️ by [Shivam](https://github.com/shivam31454) for students preparing for placements.

</div>
