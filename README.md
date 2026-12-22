# Rolecall

Send a notice to the roles that need it, and see who has read it.

**Live demo: https://himelpaul.github.io/Rolecall/**

The demo is the interface on GitHub Pages, which can't run a server. A small stand-in for the API ([`demo.js`](frontend/src/lib/demo.js)) keeps the notices in your own browser and passes them live between its tabs. The full version in this repo runs on FastAPI, PostgreSQL and WebSockets, and works across devices.

An admin writes a notice and picks who gets a copy: everyone, or only some roles. It appears on those people's screens straight away. When someone marks it as read, their name is signed next to it on the admin's screen, also live.

![Himel, an admin, writing a notice for managers and editors](docs/admin.png)

Everyone else sees only their own inbox.

![The inbox of Mahi, a manager](docs/manager.png)

## What it does

- Sends to everyone or to any mix of roles
- Delivers over WebSockets, to every tab a person has open
- Reconnects when the connection drops, and loads whatever was missed
- Keeps a read time per person, and shows admins who has and hasn't read each notice
- Lets people search their inbox, show only unread notices, and mark them read or unread
- Checks roles on the server: only admins can send or see who has read a notice, and people can only change their own copies

## Built with

| Part | Tools |
| :-- | :-- |
| Interface | React 19, Vite, Tailwind CSS 3 |
| API | FastAPI, SQLAlchemy 2, WebSockets |
| Database | PostgreSQL |

## Run it

You need Python 3.10 or newer, Node 20.19 or newer, and PostgreSQL.

**1. Make a database**

```bash
psql -U postgres -c "CREATE DATABASE rolecall;"
```

**2. Start the API**

```bash
cd backend
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env          # Windows: copy .env.example .env
```

Put your PostgreSQL password in `.env`, then:

```bash
uvicorn main:app --reload
```

The first start creates the tables, six people and three sample notices. The API runs on http://localhost:8000, with its docs at http://localhost:8000/docs.

**3. Start the interface**, in a second terminal

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

To run everything from one server instead, use `npm run build` in `frontend`, then restart the API. It serves the built interface at http://localhost:8000.

## Try it

1. Open the app. You start as Himel, the admin.
2. Open Mahi's name, at the top, in a second window (Ctrl or Cmd and click), and put the two side by side.
3. As Himel, send a notice to managers. It shows up for Mahi, and for Nayeem, the other manager, but not for Arun.
4. As Mahi, mark it as read, and watch the signature appear for Himel.

| Person | Role |
| :-- | :-- |
| Himel | Admin |
| Mahi, Nayeem | Manager |
| Arun | Editor |
| Borun | Viewer |
| Dip | Support |

## Tests

```bash
cd backend
pip install -r requirements-dev.txt
pytest
```

They use a temporary SQLite file. To run them on PostgreSQL, set `TEST_DATABASE_URL` to an empty database. Its tables are dropped on every run.

## How it works

- **One notice, many copies.** A notice is stored once, and each person it reaches gets a row in `notification_recipients` with their own read time. Reading yours never changes anyone else's.
- **Who gets it is fixed when it is sent.** Someone who joins a role later does not receive its old notices.
- **Saved first, then pushed.** The WebSocket only speeds things up. If a push is lost, the notice is still in the inbox.
- **Several tabs per person.** Open sockets are kept in a set per person, so closing one tab doesn't cut off the others.

## Update the live demo

The demo is the `gh-pages` branch, which holds only the built files.

```bash
cd frontend
npm run build:demo
```

This builds the interface with `demo.js` in place of the server, into `frontend/dist-demo`. Put those files on the `gh-pages` branch to publish them.

## Limits

- **There is no login.** The names at the top switch between sample people, and the browser tells the API who it is acting as. The role checks are real, but anyone can claim to be anyone. A real deployment needs sign-in first.
- **One API process.** Open sockets live in memory. Running several processes would need something like Redis to pass events between them.
