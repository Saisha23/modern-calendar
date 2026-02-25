# Calendar-based Todo & Productivity Planner

## Overview
A modern, responsive productivity planner web app with a pink-themed light mode and sleek dark mode. Users manage tasks attached to specific calendar dates, with features like priority levels, drag-and-drop reordering, productivity scoring, and confetti celebrations.

## Architecture
- **Frontend**: React + Tailwind CSS + shadcn/ui components
- **Backend**: Express.js API server
- **Database**: PostgreSQL with Drizzle ORM
- **Build**: Vite dev server

## Key Features
- Monthly calendar view with date indicators (important, 80%+, 100% complete)
- Day view with task management (add, complete, delete, reorder)
- Priority system (High/red, Medium/yellow, Low/green)
- Productivity score per day with animated progress bar
- Confetti animation at 100% completion
- Dark/Light theme toggle persisted in localStorage
- Drag-and-drop task reordering via @dnd-kit
- Export data as JSON
- Monthly statistics view

## Project Structure
```
client/src/
  App.tsx              - Router and providers
  pages/home.tsx       - Calendar view (main page)
  components/
    day-view.tsx       - Day task management view
    task-item.tsx      - Individual task with drag handle
    stats-view.tsx     - Monthly statistics
  hooks/
    use-theme.tsx      - Dark/light theme context
server/
  db.ts               - Database connection
  storage.ts          - Data access layer
  routes.ts           - API endpoints
shared/
  schema.ts           - Drizzle table definitions
  routes.ts           - API contract with Zod schemas
```

## Recent Changes
- 2026-02-24: Initial build - calendar, day view, tasks, stats, theme system

## User Preferences
- Pink primary theme in light mode
- Charcoal/black dark mode
- Modern, clean, premium aesthetic
