# Patchboard

A personal MERN board for tracking open-source contributions. Save a GitHub issue, record the next step and move the card through review without losing track of it across repositories.

![Patchboard showing the four stages with illustrative data](docs/board.png)

## Try it locally

Use Node.js 22.13+ with npm and MongoDB 8. Docker Compose can start the local database. From the repository root run

```sh
npm install
docker compose up -d --wait
npm run build
npm start
```

Open [Patchboard](http://127.0.0.1:4310). The first run starts empty. Skip Docker if you have MongoDB running already. For a different database copy `.env.example` to `.env` and set `MONGODB_URI` with the database name included. Keep credentials out of Git. Rebuild after changing the frontend. Stop Node with Ctrl+C and the local database with `docker compose down`. Its named volume retains the cards.

For a quick walkthrough without MongoDB, run `npm install` followed by `npm run demo` instead. The same Express routes use sample cards in memory. Changes disappear when this process exits. Sample titles and issue numbers are illustrative and may differ from the linked GitHub pages.

## Walkthrough

1. Choose **New contribution** and paste a GitHub issue or pull request URL. Add a title, type, priority and notes.
2. Drag a card from Saved to In progress or use its stage menu. Replace the issue URL with the PR link when ready for review.
3. Search by repository, number, title or notes. Switch to List or filter by priority or type.
4. Select the title to edit notes or delete the card. The repository link opens GitHub. Updates affect only Patchboard.

![Contribution editor](docs/editor.png)

## How it works

React renders the board and editor. Vite builds static assets that Express serves alongside the JSON API. The browser sends only editable fields and the last revision it saw. Express validates each request with Zod. The official MongoDB driver stores one document per contribution.

| Request | Result |
| --- | --- |
| GET /api/contributions | 200 with items ordered by last update and a demo flag |
| POST /api/contributions | 201 with the created card at revision 1 |
| PATCH /api/contributions/:id | 200 with the updated card and incremented revision |
| DELETE /api/contributions/:id | 204 after matching the supplied revision |

Create requests include `url`, `title`, `stage`, `type`, `priority` and `notes` (which can be empty). PATCH requires a revision and at least one editable field. DELETE takes a JSON body such as `{"revision":2}`.

- `shared/fields.js` normalizes GitHub URLs. Issues and PRs share one numbering sequence per repository. A unique index on the lowercase repository and number rejects duplicates even under simultaneous inserts.
- `server/store.js` matches the ID and revision together. A second write based on old data returns 409. Refresh before reapplying the change.
- `server/app.js` rejects malformed input with 400, oversized bodies with 413 and duplicate links with 409. Storage failures return 503 without exposing connection details.

## Verification

```sh
npm test
npm run test:mongo
```

The first suite sends HTTP requests through Express with an in-memory store. The second repeats the lifecycle against MongoDB using a temporary database with a random name. It drops only that test database. It uses localhost by default or a separate `MONGODB_TEST_URI` with permission to create and remove test databases. The GitHub Actions workflow starts MongoDB and runs both suites and the frontend build.

The local Chromium walkthrough covered create, move, reload, search, list, edit, delete and mobile width. The screenshots use demo mode.

## Limitations

Designed for one person on localhost. No authentication, background GitHub sync or pagination. Link validation checks the URL format only. Keep the service private. The demo is explicit and a failed MongoDB connection stops normal startup.

## AI development experience

Codex assisted with implementation and browser testing. [CodeZero (Code0)](https://marketplace.visualstudio.com/items?itemName=frigga.code0) ran a read-only review of this checkout in VS Code using the Codex provider. The review covered three development tasks. The checks below were run separately from CodeZero against the Express API and memory store.

| Task | CodeZero feedback | Independent check and outcome |
| --- | --- | --- |
| Prevent duplicate links | Traced URL cleanup from shared/fields.js through POST and PATCH to the unique key in server/store.js. | Posted a mixed-case issue URL with a query and fragment, then submitted the same number as a pull request. The canonical URL was clean and the second request returned 409. |
| Review concurrent edits | Identified where the ID and revision are matched together and where Express maps a failed match to 409. | Sent two updates with revision 1 at the same time. One succeeded, the other conflicted, and the stored revision was 2. A stale delete also failed. |
| Extend regression tests | Suggested testing an edit from a tab left open after another tab deletes the card. | Added a late PATCH to tests/contract.js. The rerun confirmed 409 with the stale flag and an empty board. The same assertions run in the MongoDB integration job. |
