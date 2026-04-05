# Workflow Engineering Learning Kit

This repository turns your shared plan into an executable study system.

## What is included

- `course/roadmap.md`: 6-week roadmap with weekly objectives and hands-on exercises.
- `course/projects.md`: 10 interview-level projects with evaluation criteria.
- `course/workflow_reviewer_prompt.md`: v1 reviewer prompt for checking workflow quality.
- `course/workflow_os.md`: reusable framework (naming, template, checklist, testing, observability).
- `interactive/quiz_data.json`: quiz question bank by module.
- `interactive/quiz_cli.py`: interactive terminal quiz app with scoring and feedback.
- `syllabus/index.html`: browser-based interactive syllabus with Mermaid diagrams.
- `syllabus/data.js`: module content, exercises, quizzes, and projects.
- `syllabus/app.js`: progress tracking, quiz engine, and dynamic rendering.
- `syllabus/styles.css`: responsive UI styling.

## Quick Start

1. Make sure Python 3.9+ is installed.
2. Run:

```bash
python3 interactive/quiz_cli.py
```

3. Pick a module quiz (`M1` to `M6`) or run `FINAL`.

## Interactive Web Syllabus

Run a local static server from repository root:

```bash
python3 -m http.server 8000
```

Open:

```text
http://localhost:8000/syllabus/
```

What you get:
- Weekly module navigation (`M1` to `M6`)
- Lesson + exercise acceptance criteria per module
- Embedded module quiz with scoring and feedback
- Mermaid diagrams for architecture and flow patterns
- Local progress persistence in browser storage
- Portfolio project board for interview preparation

## Git Setup

This repository is initialized with git and includes a project-level ignore file:
- `.gitignore`

To create your first commit:

```bash
git add .
git commit -m "Initial workflow learning kit"
```

## Docker Compose

You can run the syllabus UI with Nginx via Docker Compose.

Start:

```bash
docker compose up -d
```

Open:

```text
http://localhost:8080/
```

Stop:

```bash
docker compose down
```

## Suggested learning loop

1. Read one module from `course/roadmap.md`.
2. Build the exercise in n8n (or your low-code tool).
3. Run the matching quiz in `interactive/quiz_cli.py`.
4. Record mistakes and improve workflow design.

## Recommended path

- Week 1: `M1`
- Week 2: `M2`
- Week 3: `M3`
- Week 4: `M4`
- Week 5: `M5`
- Week 6: `M6`
- End of week 6: `FINAL`
