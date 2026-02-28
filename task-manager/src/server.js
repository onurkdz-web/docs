const express = require("express");
const path = require("path");
const Anthropic = require("@anthropic-ai/sdk");
const { v4: uuidv4 } = require("uuid");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "../public")));

// In-memory task store (replace with a DB for production)
const tasks = [];

// Initialize Anthropic client
function getClient(apiKey) {
  return new Anthropic({ apiKey: apiKey || process.env.ANTHROPIC_API_KEY });
}

// Generate AI prompt and SOP for a task
async function generateTaskContent(task, apiKey) {
  const client = getClient(apiKey);

  const systemPrompt = `You are an expert productivity coach and technical writer.
When given a task with its scope and goal, you produce two things:
1. A clear, actionable AI PROMPT the user can use to get help executing this specific task.
2. A concise SOP (Standard Operating Procedure) with numbered steps to complete the task.

Respond ONLY with valid JSON in this exact format:
{
  "ai_prompt": "...",
  "sop": {
    "overview": "...",
    "steps": ["step 1", "step 2", "..."],
    "success_criteria": "..."
  }
}`;

  const userMessage = `Task: ${task.title}
Scope: ${task.scope}
Goal: ${task.goal}`;

  const message = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 1024,
    system: systemPrompt,
    messages: [{ role: "user", content: userMessage }],
  });

  const content = message.content[0].text.trim();
  // Strip markdown code fences if present
  const jsonText = content.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim();
  return JSON.parse(jsonText);
}

// --- API Routes ---

// Get all tasks
app.get("/api/tasks", (req, res) => {
  res.json(tasks);
});

// Create a task and generate its prompt + SOP
app.post("/api/tasks", async (req, res) => {
  const { title, scope, goal, apiKey } = req.body;

  if (!title || !scope || !goal) {
    return res.status(400).json({ error: "title, scope, and goal are required." });
  }

  const task = {
    id: uuidv4(),
    title,
    scope,
    goal,
    status: "pending",
    createdAt: new Date().toISOString(),
    ai_prompt: null,
    sop: null,
    generating: true,
  };

  tasks.unshift(task);

  // Respond immediately with the task (generation happens async)
  res.status(201).json(task);

  // Generate content in background
  try {
    const generated = await generateTaskContent(task, apiKey);
    task.ai_prompt = generated.ai_prompt;
    task.sop = generated.sop;
    task.generating = false;
  } catch (err) {
    console.error("Generation error:", err.message);
    task.generating = false;
    task.error = "Failed to generate content. Check your API key.";
  }
});

// Update task status
app.patch("/api/tasks/:id", (req, res) => {
  const task = tasks.find((t) => t.id === req.params.id);
  if (!task) return res.status(404).json({ error: "Task not found." });

  const { status } = req.body;
  if (status) task.status = status;

  res.json(task);
});

// Delete a task
app.delete("/api/tasks/:id", (req, res) => {
  const idx = tasks.findIndex((t) => t.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Task not found." });
  tasks.splice(idx, 1);
  res.json({ success: true });
});

// Poll a single task (for real-time updates while generating)
app.get("/api/tasks/:id", (req, res) => {
  const task = tasks.find((t) => t.id === req.params.id);
  if (!task) return res.status(404).json({ error: "Task not found." });
  res.json(task);
});

app.listen(PORT, () => {
  console.log(`Task Manager running at http://localhost:${PORT}`);
  if (!process.env.ANTHROPIC_API_KEY) {
    console.log("Tip: Set ANTHROPIC_API_KEY env var, or enter it in the app UI.");
  }
});
