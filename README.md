# Intuitive GenAI

**Open the app: https://ai-santhosh.github.io/intuitive-genai/**

29 lessons in five classes, from "how does an LLM pick the next word" to building an agent with a full harness. Each lesson is a working copy of an app students already know, with a live panel beside it that shows what the model can see.

| Class | Lessons |
|---|---|
| 1. How an LLM works | GenAI and LLM, tokens and window, temperature, training, transformer, MoE |
| 2. Model types and prompting | LLM and SLM, VLM, MMLM, choosing a model, prompting, better prompting |
| 3. RAG and fine-tuning | Document RAG, SQL RAG, browser RAG, more RAG types, fine-tuning, which one |
| 4. Agents | AI agent, tools and MCP, memory, skills, agentic AI, when not to |
| 5. Guardrails and harness | Guardrails, evals and tracing, harness, weak or strong, final project |

The transformer lesson redraws the original 2017 architecture from "Attention Is All You Need", with every block open to press. In the chat apps a student can edit a sent message, start new chats and go back to old ones.

## Run it on your computer

```bash
python3 -m http.server 4204 --directory .
```

Then open http://localhost:4204. There is no build step and nothing to install.

## Where the answers come from

Every model answer on screen says which kind it is:

- **Recorded:** saved from a real run of a model.
- **Worked out now:** token counts, search scores, SQL, attention, costs and tests run in the browser.
- **Written for the lesson:** text made for teaching.

A few lessons can also send a student's own message to Gemini with the student's own key. The key stays in that browser tab and is never part of this project.

## How it is put together

- `js/course.js`: the list of classes and lessons
- `js/ui.js`, `js/device.js`: shared parts (devices, chat apps, tokenizer, the "what the model can see" panel, quizzes)
- `js/l/<id>.js`, `css/l/<id>.css`: one file per lesson, loaded only when that lesson opens
- `data/`: recorded answers, the tokenizer's word list and the made-up shop data

Not made by, connected to or endorsed by the apps and companies shown in the lessons. See `credits.html`.
