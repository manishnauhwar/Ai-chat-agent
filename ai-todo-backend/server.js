import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import OpenAI from "openai";
import fs from "fs";
import path from "path";

const PORT = process.env.PORT || 5000;
const TODOS_FILE = path.join(process.cwd(), "todos.json");

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const loadTodos = () => {
  try {
    if (fs.existsSync(TODOS_FILE)) {
      const data = fs.readFileSync(TODOS_FILE, "utf8");
      return JSON.parse(data);
    }
  } catch (error) {
    console.error("Error loading todos:", error);
  }
  return [];
};

const saveTodos = (todos) => {
  try {
    fs.writeFileSync(TODOS_FILE, JSON.stringify(todos, null, 2));
  } catch (error) {
    console.error("Error saving todos:", error);
  }
};

let todos = loadTodos();

const generateId = () => Date.now().toString(36) + Math.random().toString(36).substr(2);

const createTodo = (text) => ({
  id: generateId(),
  text: text.trim(),
  completed: false,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
});

const formatTodosDisplay = (todos) => {
  if (todos.length === 0) return "Your task list is empty.";
  return "Your tasks:\n" + todos.map(todo => 
    `- ${todo.text}`
  ).join("\n");
};

const parseAIResponse = async (message, currentTodos) => {
  const systemPrompt = `You are a helpful todo assistant that understands natural language. People talk to you casually about their tasks.

IMPORTANT RULES:
1. When someone says "I need to buy milk" - extract just "buy milk" as the task
2. When someone says "also eggs" after adding something - extract just "buy eggs" as a new task
3. When someone says "buy groceries and pick up dry cleaning" - create TWO separate tasks
4. Always clean up task text: remove "I need to", "I have to", "I want to", "also", etc.
5. Make task text concise but clear

Current tasks (numbered for reference):
${currentTodos.map((todo, index) => `${index + 1}. ${todo.text}`).join("\n") || "None"}

Examples of what to extract:
- "I need to buy milk" → "buy milk"
- "also eggs" → "buy eggs" 
- "I have to call mom" → "call mom"
- "pick up dry cleaning and buy groceries" → TWO tasks: "pick up dry cleaning" and "buy groceries"
- "remove eggs" → find task containing "eggs"
- "delete the first one" → find task #1
- "mark milk as done" → find task containing "milk" and toggle it

Respond with JSON only:
{
  "action": "ADD|DELETE|TOGGLE|CLEAR|SHOW|HELP|MULTIPLE_ADD",
  "text": "clean task text for single ADD",
  "tasks": ["task1", "task2"] for MULTIPLE_ADD,
  "identifier": "task text or number for DELETE/TOGGLE"
}`;

  try {
    const completion = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: message }
      ],
      temperature: 0.1
    });

    return JSON.parse(completion.choices[0].message.content);
  } catch (error) {
    console.error("AI parsing error:", error);
    return { action: "UNKNOWN" };
  }
};

const findTodoByIdentifier = (todos, identifier) => {
  const num = parseInt(identifier);
  if (!isNaN(num) && num > 0 && num <= todos.length) {
    return todos[num - 1];
  }
  
  return todos.find(todo => 
    todo.text.toLowerCase().includes(identifier.toLowerCase())
  );
};

app.post("/agent", async (req, res) => {
  try {
    const { message } = req.body;

    if (!message || typeof message !== "string") {
      return res.status(400).json({ 
        error: "Message is required and must be a string",
        todos 
      });
    }
    if (message.toLowerCase().includes("hello") || message.toLowerCase().includes("hi")) {
      const reply = todos.length === 0 
        ? "Hello! I can help you keep track of your todo list. It's currently empty. Would you like to add anything?"
        : "Hello! How can I help you with your tasks today?";
      return res.json({ reply, todos });
    }

    const aiResponse = await parseAIResponse(message, todos);
    let reply;

    switch (aiResponse.action) {
      case "ADD":
        if (aiResponse.text && aiResponse.text.length > 0) {
          const newTodo = createTodo(aiResponse.text);
          todos.push(newTodo);
          saveTodos(todos);
          reply = `Task '${newTodo.text}' added.`;
        } else {
          reply = "What would you like to add to your task list?";
        }
        break;

      case "MULTIPLE_ADD":
        if (aiResponse.tasks && aiResponse.tasks.length > 0) {
          const addedTasks = [];
          aiResponse.tasks.forEach(taskText => {
            if (taskText && taskText.trim().length > 0) {
              const newTodo = createTodo(taskText.trim());
              todos.push(newTodo);
              addedTasks.push(taskText.trim());
            }
          });
          saveTodos(todos);
          reply = addedTasks.length === 1 
            ? `Task '${addedTasks[0]}' added.`
            : `Tasks added: ${addedTasks.map(t => `'${t}'`).join(', ')}.`;
        } else {
          reply = "What would you like to add to your task list?";
        }
        break;

      case "DELETE":
        if (aiResponse.identifier) {
          const todoToDelete = findTodoByIdentifier(todos, aiResponse.identifier);
          if (todoToDelete) {
            todos = todos.filter(t => t.id !== todoToDelete.id);
            saveTodos(todos);
            reply = `Task '${todoToDelete.text}' deleted.`;
          } else {
            reply = "I couldn't find that task to delete.";
          }
        } else {
          reply = "Which task would you like me to remove?";
        }
        break;

      case "TOGGLE":
        if (aiResponse.identifier) {
          const todoToToggle = findTodoByIdentifier(todos, aiResponse.identifier);
          if (todoToToggle) {
            todoToToggle.completed = !todoToToggle.completed;
            todoToToggle.updatedAt = new Date().toISOString();
            saveTodos(todos);
            reply = `Task '${todoToToggle.text}' marked as ${todoToToggle.completed ? "completed" : "incomplete"}.`;
          } else {
            reply = "I couldn't find that task to update.";
          }
        } else {
          reply = "Which task would you like me to mark as done?";
        }
        break;

      case "CLEAR":
        todos = [];
        saveTodos(todos);
        reply = "All tasks cleared.";
        break;

      case "SHOW":
        reply = formatTodosDisplay(todos);
        break;

      case "HELP":
        reply = `I can help you manage your tasks naturally! Just say things like:
- "I need to buy milk"
- "Also add eggs" 
- "Show my tasks"
- "Remove milk"
- "Clear everything"`;
        break;

      default:
        if (message.toLowerCase().includes("buy") || message.toLowerCase().includes("get") || 
            message.toLowerCase().includes("pick up") || message.toLowerCase().includes("call") ||
            message.toLowerCase().includes("need")) {
          const cleanedText = message
            .replace(/^(i need to|i have to|i want to|i should|also)\s*/i, "")
            .trim();
          
          if (cleanedText.length > 0) {
            const newTodo = createTodo(cleanedText);
            todos.push(newTodo);
            saveTodos(todos);
            reply = `Task '${cleanedText}' added.`;
          } else {
            reply = "What would you like to add to your task list?";
          }
        } else {
          reply = "I can help you add, remove, or show your tasks. What would you like to do?";
        }
        break;
    }

    res.json({ reply, todos });

  } catch (error) {
    console.error("Error processing request:", error);
    res.status(500).json({ 
      error: "Internal server error",
      reply: "Sorry, something went wrong. Please try again.",
      todos 
    });
  }
});

app.get("/todos", (req, res) => {
  res.json({ todos });
});

app.delete("/todos", (req, res) => {
  todos = [];
  saveTodos(todos);
  res.json({ reply: "All todos cleared.", todos });
});

app.listen(PORT, () => console.log(`Backend running on ${PORT}`));