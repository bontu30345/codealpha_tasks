# TaskNest — Project Management Tool

*Plan together. Ship together.*

A collaborative tool for group projects, in the style of Trello and Asana. Built as **Task 3** of the CodeAlpha Full Stack Development Internship.

## Features

- Register, log in and log out. Passwords are stored as salted hashes, never as plain text.
- Create group projects and add teammates by email (they need an account first).
- Owner and member roles.
- Kanban boards with drag and drop. Add, rename and archive lists.
- Task cards with a description, due date, assignee and done state.
- Comments inside each card.
- Notifications with a bell menu and a full page.
- Live board updates and notifications with WebSockets (Socket.IO).

## Screenshots

| Home | Sign in |
| --- | --- |
| ![Home page](docs/screenshots/home.png) | ![Sign in page](docs/screenshots/login.png) |

| Projects | Board |
| --- | --- |
| ![Projects page](docs/screenshots/projects.png) | ![Project board](docs/screenshots/board.png) |

| Card and comments | Notifications |
| --- | --- |
| ![Card details with comments](docs/screenshots/card.png) | ![Notifications page](docs/screenshots/notifications.png) |

## Built with

Next.js, React, TypeScript, Tailwind CSS, Prisma, PostgreSQL and Socket.IO.

## Run it on your computer

You need **Node.js 20 or newer** and **PostgreSQL**.

1. Install the packages:

   ```bash
   npm install
   ```

2. Copy `.env.example` to a new file named `.env`, then fill it in:

   | Setting | What it is |
   | --- | --- |
   | `DATABASE_URL` | Address of your PostgreSQL database |
   | `SESSION_SECRET` | A long random text, at least 32 characters |
   | `SOCKET_PORT`, `NEXT_PUBLIC_SOCKET_URL` | Where the live-update server runs |
   | `APP_ORIGIN` | Address of the website |
   | `EMIT_SHARED_SECRET` | Another random text, shared by the two servers |
   | `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | Optional, only for email notifications |

   Never upload `.env` to GitHub.

3. Create the tables in a **new, empty** database:

   ```bash
   npx prisma db push
   ```

4. Start the website:

   ```bash
   npm run dev
   ```

5. In a second terminal, start the live-update server:

   ```bash
   npm run socket:dev
   ```

6. Open <http://localhost:3000>.

## Tests

```bash
npm test
```

Database tests are skipped unless `TEST_DATABASE_URL` is set. Use a separate test database for it, never your real one.

## Project layout

| Folder | What is inside |
| --- | --- |
| `src/app` | Pages and API routes |
| `src/components` | Screen parts such as the board, cards and header |
| `src/lib` | Login, permissions, database and live updates |
| `prisma` | Database design |
| `tests` | Automated tests |

## Known limits

- An archived list can only be restored with the **Undo** button shown right after archiving.
- A database created from the migration files alone is incomplete, so use `npx prisma db push`.

## Author

Bontu, CodeAlpha Full Stack Development Intern.
