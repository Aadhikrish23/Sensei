# Sensei

**A teacher that adjusts to you.** Courses, coding practice, mock interviews and language learning in one place.

![Sensei's ready-made courses](images/courses.png)

## What it does

- **Courses.** Six ready-made ones: data structures and algorithms, JavaScript, Python, React, system design and SQL. Each is split into groups with lessons, quizzes and checkpoints. You can also draft a roadmap with AI, or import your own from JSON, CSV or Excel.
- **Mock interviews.** General rounds, or questions based on your resume and a job description. They get harder or easier depending on your answers, and end with a scored report you can download as a PDF.
- **Coding practice.** Solve problems in JavaScript or Python in a browser sandbox, with hints and an AI check of your code's complexity. React tasks have a live preview.
- **Languages.** Japanese and French, with vocabulary and grammar cards.
- **Reviews and backlog.** Weak answers go on a list, and cards come back when it's time to repeat them.
- **Voice.** Questions can be read aloud, and you can answer by speaking.

| A lesson, step by step | Mock interviews |
|---|---|
| ![A lesson on arrays and hashing](images/lesson.png) | ![Setting up a mock interview](images/mock-interviews.png) |

| Coding problems |
|---|
| ![The list of coding problems](images/coding.png) |

## Status

The first version is done. There is no public demo at the moment, so you need to run it yourself.

## Built with

| Part | Tech |
|---|---|
| `Frontend/` | React 19, TypeScript, Vite, Tailwind CSS |
| `Backend/` | Node.js, Express 5, TypeScript, Prisma (PostgreSQL), Mongoose (MongoDB) |
| `AI-Service/` | Python, FastAPI, OpenAI API |
| `Desktop/` | Electron app for Windows ([README](Desktop/README.md)) |
| `Mobile/` | Capacitor app for Android ([README](Mobile/README.md)) |

PostgreSQL holds accounts, courses and progress. MongoDB holds the interview logs.

## Run it locally

You need Node.js 22, Python 3.10 or newer, PostgreSQL and MongoDB. AI features also need an OpenAI API key.

**1. Backend**

Create `Backend/.env`:

```bash
PORT=5000
DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/sensei
LOCAL_URL_Mongo=mongodb://localhost:27017/sensei
ACCESS_TOKEN_SECRET=a-long-random-string
REFRESH_TOKEN_SECRET=another-long-random-string
ACCESS_TOKEN_EXPIRY=15m
REFRESH_TOKEN_EXPIRY=7d
AI_SERVICES_URL=http://localhost:8000
AI_SERVICE_SECRET=the-same-secret-as-the-ai-service
FRONTEND_URL=http://localhost:5173
CORS_ALLOWED_ORIGIN=http://localhost:5173
RESEND_API_KEY=your-resend-key
```

Sign-up and forgotten passwords send an email through [Resend](https://resend.com), so a new account needs a working key.

```bash
cd Backend
npm install
npx prisma migrate deploy
npx prisma generate
npm run dev
```

The API docs are at `http://localhost:5000/api-docs` (not served in production).

**2. AI service**

Create `AI-Service/.env` with `OPENAI_API_KEY` and the same `AI_SERVICE_SECRET`. To work without a key, set `MOCK_FLAG=true`: every AI feature then answers with a sample and nothing is sent out. Then:

```bash
cd AI-Service
python -m venv venv
venv\Scripts\activate        # macOS or Linux: source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

**3. Website**

```bash
cd Frontend
npm install
npm run dev                  # http://localhost:5173
```

On Windows, `start-dev.bat` starts all three once they are set up.

## Deploying

See [docs/DEPLOY.md](docs/DEPLOY.md).

## License

GNU General Public License v3.0. See [LICENSE](LICENSE).
