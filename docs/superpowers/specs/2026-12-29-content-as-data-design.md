# Built-in content as data: design

2026-12-29. Status: approved in chat.

## Why
Ready-made courses, coding problems, React tasks and languages are written in TypeScript. The owner
wants them as data that a seeder loads, so they move to any new server by running it.

## Approaches
- **JSON files + seeder into the database (chosen).** Matches "just a seeder run"; one format for all courses.
- JSON files read at start, no tables. Less code, but no seeder and nothing in the database.

## Design
- `Backend/content/`: `courses/<id>.json`, `problems.json`, `react-tasks.json`, `languages.json`.
- One table `Content(kind, id, position, data)`, shared by everyone (not per workspace).
- The seeder makes the table match the files. It never touches anyone's courses or progress.
- The server seeds, then loads, when it starts (standalone and in Hina). `npm run seed` does it by hand.
- Code keeps what is behaviour: quiz options are still mixed, and DSA problems are still linked to
  Sensei's own editor by their LeetCode name.
- What learners see is the same before and after.
