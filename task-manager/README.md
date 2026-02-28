# AI Task Manager

A daily task manager that generates a tailored **AI prompt** and **Standard Operating Procedure (SOP)** for every task you create using Claude.

## Features

- **Task creation** with title, scope, and goal
- **Auto-generated AI Prompt** — ready to paste into any AI tool to get targeted help
- **Auto-generated SOP** — numbered steps, overview, and success criteria
- **Task status** — mark tasks as done/pending
- **Copy-to-clipboard** for both prompt and SOP
- Sidebar task list with live generation status

## Quick Start

```bash
cd task-manager
npm install
ANTHROPIC_API_KEY=sk-ant-... npm start
```

Then open **http://localhost:3000**

You can also enter your API key directly in the app UI — it's saved in `localStorage`.

## How It Works

1. Click **New Task**
2. Fill in the **title**, **scope** (boundaries), and **goal** (success criteria)
3. Click **Generate Prompt & SOP**
4. Claude generates:
   - A focused **AI Prompt** you can use with any AI assistant
   - A **SOP** with step-by-step instructions + success criteria
5. Copy either output and get to work

## Configuration

| Env var | Description |
|---|---|
| `ANTHROPIC_API_KEY` | Your Anthropic API key (can also be set in the UI) |
| `PORT` | HTTP port (default: 3000) |
