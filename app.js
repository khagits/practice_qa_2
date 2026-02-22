/* =========================================================
   Local Website — 5 modules (functional) + Help Bot
   Storage: localStorage
   Routing: hash-based (#/tasks etc.) for GitHub Pages compatibility
========================================================= */

const $ = (sel) => document.querySelector(sel);

const store = {
    get(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : fallback;
        } catch {
            return fallback;
        }
    },
    set(key, value) {
        localStorage.setItem(key, JSON.stringify(value));
    }
};

const keys = {
    tasks: "lw_tasks_v1",
    notes: "lw_notes_v1",
    expenses: "lw_expenses_v1",
    pomodoro: "lw_pomodoro_v1"
};

// ---------- Utilities ----------
function uid() {
    return Math.random().toString(16).slice(2) + "-" + Date.now().toString(16);
}
function escapeHtml(str) {
    return String(str)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}
function fmtMoney(n) {
    const x = Number(n || 0);
    return x.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function todayISO() {
    const d = new Date();
    const pad = (x) => String(x).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
}

// ---------- Routing ----------
const routes = {
    "/": renderHome,
    "/tasks": renderTasks,
    "/notes": renderNotes,
    "/expenses": renderExpenses,
    "/pomodoro": renderPomodoro,
    "/prompt-lab": renderPromptLab
};

function currentRoute() {
    const hash = location.hash || "#/";
    const path = hash.replace("#", "");
    return routes[path] ? path : "/";
}

function navigate(path) {
    location.hash = `#${path}`;
}

function render() {
    const path = currentRoute();
    routes[path]();
    highlightNav(path);
}

function highlightNav(path) {
    document.querySelectorAll(".navlink").forEach(a => {
        const active = a.getAttribute("href") === `#${path}`;
        a.style.background = active ? "rgba(110,168,255,.10)" : "";
        a.style.borderColor = active ? "rgba(110,168,255,.25)" : "transparent";
    });
}

window.addEventListener("hashchange", render);
window.addEventListener("load", () => {
    initBot();
    render();
});

// ---------- Module 0: Home ----------
function renderHome() {
    const tasks = store.get(keys.tasks, []);
    const notes = store.get(keys.notes, []);
    const expenses = store.get(keys.expenses, []);
    const pom = store.get(keys.pomodoro, { workMin: 25, breakMin: 5 });

    const openTasks = tasks.filter(t => !t.done).length;
    const totalNotes = notes.length;

    const totals = expenses.reduce((acc, e) => {
        const amt = Number(e.amount || 0);
        if (e.type === "income") acc.income += amt;
        else acc.expense += amt;
        return acc;
    }, { income: 0, expense: 0 });

    $("#app").innerHTML = `
    <div class="h1">Home</div>
    <div class="muted">This site works fully offline and can be published as a link (GitHub Pages / Netlify).</div>

    <div class="h2">Quick KPIs</div>
    <div class="grid2">
      <div class="kpi">
        <div class="muted">Open tasks</div>
        <div class="big">${openTasks}</div>
        <div class="small muted">Go to <a href="#/tasks"><u>Task Manager</u></a></div>
      </div>
      <div class="kpi">
        <div class="muted">Notes</div>
        <div class="big">${totalNotes}</div>
        <div class="small muted">Go to <a href="#/notes"><u>Notes</u></a></div>
      </div>
      <div class="kpi">
        <div class="muted">Income / Expense</div>
        <div class="big">${fmtMoney(totals.income)} / ${fmtMoney(totals.expense)}</div>
        <div class="small muted">Go to <a href="#/expenses"><u>Expense Tracker</u></a></div>
      </div>
      <div class="kpi">
        <div class="muted">Pomodoro settings</div>
        <div class="big">${pom.workMin} / ${pom.breakMin} min</div>
        <div class="small muted">Go to <a href="#/pomodoro"><u>Pomodoro Timer</u></a></div>
      </div>
    </div>

    <div class="h2">Mentor checklist</div>
    <ul>
      <li>Each left menu link opens a module and functions work.</li>
      <li>Data is saved in LocalStorage (refresh the page to prove persistence).</li>
      <li>Prompt Lab contains: AI chat link, prompt improvement, good prompt features, AI answer mistakes.</li>
      <li>Help Bot can be enabled and answers commands.</li>
    </ul>

    <div class="row">
      <button class="btn primary" onclick="navigate('/tasks')">Start with Tasks</button>
      <button class="btn secondary" onclick="navigate('/prompt-lab')">Open Prompt Lab</button>
    </div>
  `;
}

// ---------- Module 1: Task Manager ----------
function renderTasks() {
    const tasks = store.get(keys.tasks, []);

    $("#app").innerHTML = `
    <div class="h1">1) Task Manager</div>
    <div class="muted">Add tasks, set priority and due date, mark done, filter. Data persists after refresh.</div>

    <div class="h2">Add a task</div>
    <div class="grid2">
      <div>
        <label class="small muted">Title</label>
        <input id="taskTitle" class="input" placeholder="e.g., Finish website deployment" />
      </div>
      <div>
        <label class="small muted">Due date</label>
        <input id="taskDue" type="date" class="input" value="${todayISO()}" />
      </div>
      <div>
        <label class="small muted">Priority</label>
        <select id="taskPriority" class="input">
          <option value="low">Low</option>
          <option value="medium" selected>Medium</option>
          <option value="high">High</option>
        </select>
      </div>
      <div class="row" style="align-items:flex-end;">
        <button id="addTaskBtn" class="btn primary" type="button">Add</button>
        <button id="clearDoneBtn" class="btn danger" type="button">Clear Done</button>
      </div>
    </div>

    <div class="h2">Tasks</div>
    <div class="row">
      <select id="taskFilter" class="input" style="max-width:220px;">
        <option value="all" selected>All</option>
        <option value="open">Open only</option>
        <option value="done">Done only</option>
      </select>
      <button class="btn" id="exportTasksBtn" type="button">Export JSON</button>
    </div>

    <div style="margin-top:12px; overflow:auto;">
      <table class="table">
        <thead>
          <tr>
            <th>Done</th>
            <th>Title</th>
            <th>Due</th>
            <th>Priority</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody id="taskRows"></tbody>
      </table>
    </div>
  `;

    const titleEl = $("#taskTitle");
    const dueEl = $("#taskDue");
    const prioEl = $("#taskPriority");
    const filterEl = $("#taskFilter");
    const rowsEl = $("#taskRows");

    function prioBadge(p) {
        if (p === "high") return `<span class="badge danger">High</span>`;
        if (p === "medium") return `<span class="badge warn">Medium</span>`;
        return `<span class="badge ok">Low</span>`;
    }

    function draw() {
        const filter = filterEl.value;
        const list = tasks.filter(t => {
            if (filter === "open") return !t.done;
            if (filter === "done") return t.done;
            return true;
        });

        rowsEl.innerHTML = list.map(t => `
      <tr>
        <td><input type="checkbox" ${t.done ? "checked" : ""} data-id="${t.id}" class="taskDone" /></td>
        <td>${escapeHtml(t.title)}</td>
        <td>${escapeHtml(t.due || "")}</td>
        <td>${prioBadge(t.priority)}</td>
        <td class="row">
          <button class="btn danger deleteTaskBtn" data-id="${t.id}" type="button">Delete</button>
        </td>
      </tr>
    `).join("") || `<tr><td colspan="5" class="muted">No tasks yet.</td></tr>`;

        store.set(keys.tasks, tasks);
    }

    $("#addTaskBtn").addEventListener("click", () => {
        const title = titleEl.value.trim();
        if (!title) return alert("Please enter a task title.");
        tasks.unshift({
            id: uid(),
            title,
            due: dueEl.value || "",
            priority: prioEl.value,
            done: false,
            createdAt: Date.now()
        });
        titleEl.value = "";
        draw();
    });

    $("#clearDoneBtn").addEventListener("click", () => {
        const kept = tasks.filter(t => !t.done);
        tasks.length = 0;
        tasks.push(...kept);
        draw();
    });

    filterEl.addEventListener("change", draw);

    rowsEl.addEventListener("click", (e) => {
        const btn = e.target.closest(".deleteTaskBtn");
        if (!btn) return;
        const id = btn.dataset.id;
        const idx = tasks.findIndex(t => t.id === id);
        if (idx >= 0) tasks.splice(idx, 1);
        draw();
    });

    rowsEl.addEventListener("change", (e) => {
        const cb = e.target.closest(".taskDone");
        if (!cb) return;
        const t = tasks.find(x => x.id === cb.dataset.id);
        if (t) t.done = cb.checked;
        draw();
    });

    $("#exportTasksBtn").addEventListener("click", () => {
        const data = JSON.stringify(tasks, null, 2);
        downloadText("tasks-export.json", data);
    });

    draw();
}

// ---------- Module 2: Notes ----------
function renderNotes() {
    const notes = store.get(keys.notes, []);

    $("#app").innerHTML = `
    <div class="h1">2) Notes</div>
    <div class="muted">Create, edit, search notes. Supports a tiny markdown preview (**bold**, *italic*, \`code\`).</div>

    <div class="h2">Create note</div>
    <div class="grid2">
      <div>
        <label class="small muted">Title</label>
        <input id="noteTitle" class="input" placeholder="e.g., Mentor submission steps" />
      </div>
      <div>
        <label class="small muted">Search</label>
        <input id="noteSearch" class="input" placeholder="Search notes..." />
      </div>
      <div style="grid-column: 1 / -1;">
        <label class="small muted">Content</label>
        <textarea id="noteBody" class="input" placeholder="Write your note..."></textarea>
      </div>
      <div class="row">
        <button id="addNoteBtn" class="btn primary" type="button">Save Note</button>
        <button id="exportNotesBtn" class="btn" type="button">Export JSON</button>
      </div>
    </div>

    <div class="h2">Your notes</div>
    <div class="grid2">
      <div>
        <div id="noteList"></div>
      </div>
      <div>
        <div class="muted small">Preview</div>
        <div id="notePreview" class="card" style="padding:12px; border-radius:14px;"></div>
      </div>
    </div>
  `;

    const titleEl = $("#noteTitle");
    const bodyEl = $("#noteBody");
    const searchEl = $("#noteSearch");
    const listEl = $("#noteList");
    const previewEl = $("#notePreview");

    function miniMarkdown(s) {
        // safe-ish minimal markdown
        let out = escapeHtml(s);
        out = out.replaceAll(/`([^`]+)`/g, "<code>$1</code>");
        out = out.replaceAll(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
        out = out.replaceAll(/\*([^*]+)\*/g, "<i>$1</i>");
        out = out.replaceAll(/\n/g, "<br/>");
        return out;
    }

    function draw(selectedId = null) {
        const q = searchEl.value.trim().toLowerCase();
        const filtered = notes.filter(n =>
            !q ||
            n.title.toLowerCase().includes(q) ||
            n.body.toLowerCase().includes(q)
        );

        listEl.innerHTML = filtered.map(n => `
      <div class="card" style="padding:12px; border-radius:14px; margin-bottom:10px;">
        <div class="row" style="justify-content:space-between;">
          <div>
            <b>${escapeHtml(n.title)}</b>
            <div class="small muted">${new Date(n.updatedAt).toLocaleString()}</div>
          </div>
          <div class="row">
            <button class="btn secondary openNoteBtn" data-id="${n.id}" type="button">Open</button>
            <button class="btn danger delNoteBtn" data-id="${n.id}" type="button">Delete</button>
          </div>
        </div>
      </div>
    `).join("") || `<div class="muted">No notes yet.</div>`;

        const shown = selectedId ? notes.find(n => n.id === selectedId) : filtered[0];
        if (shown) previewEl.innerHTML = `
      <div class="h2" style="margin:0 0 6px;">${escapeHtml(shown.title)}</div>
      <div class="small muted" style="margin-bottom:10px;">Last updated: ${new Date(shown.updatedAt).toLocaleString()}</div>
      <div>${miniMarkdown(shown.body)}</div>
      <div class="divider"></div>
      <div class="row">
        <button class="btn" id="loadToEditorBtn" type="button">Load into editor</button>
      </div>
    `;
        else previewEl.innerHTML = `<div class="muted">Nothing to preview.</div>`;

        store.set(keys.notes, notes);

        const loadBtn = $("#loadToEditorBtn");
        if (loadBtn && shown) {
            loadBtn.addEventListener("click", () => {
                titleEl.value = shown.title;
                bodyEl.value = shown.body;
                // update existing note rather than create new
                titleEl.dataset.editId = shown.id;
            });
        }
    }

    $("#addNoteBtn").addEventListener("click", () => {
        const title = titleEl.value.trim();
        const body = bodyEl.value.trim();
        if (!title || !body) return alert("Please enter both title and content.");

        const editId = titleEl.dataset.editId;
        if (editId) {
            const n = notes.find(x => x.id === editId);
            if (n) {
                n.title = title;
                n.body = body;
                n.updatedAt = Date.now();
            }
            titleEl.dataset.editId = "";
        } else {
            notes.unshift({ id: uid(), title, body, updatedAt: Date.now() });
        }

        titleEl.value = "";
        bodyEl.value = "";
        draw();
    });

    $("#exportNotesBtn").addEventListener("click", () => {
        downloadText("notes-export.json", JSON.stringify(notes, null, 2));
    });

    searchEl.addEventListener("input", () => draw());

    listEl.addEventListener("click", (e) => {
        const openBtn = e.target.closest(".openNoteBtn");
        const delBtn = e.target.closest(".delNoteBtn");
        if (openBtn) {
            draw(openBtn.dataset.id);
        }
        if (delBtn) {
            const id = delBtn.dataset.id;
            const idx = notes.findIndex(n => n.id === id);
            if (idx >= 0) notes.splice(idx, 1);
            draw();
        }
    });

    draw();
}

// ---------- Module 3: Expense Tracker ----------
function renderExpenses() {
    const expenses = store.get(keys.expenses, []);

    $("#app").innerHTML = `
    <div class="h1">3) Expense Tracker</div>
    <div class="muted">Track income/expenses, categories, totals. Export as JSON.</div>

    <div class="h2">Add transaction</div>
    <div class="grid2">
      <div>
        <label class="small muted">Type</label>
        <select id="expType" class="input">
          <option value="expense" selected>Expense</option>
          <option value="income">Income</option>
        </select>
      </div>
      <div>
        <label class="small muted">Amount</label>
        <input id="expAmount" type="number" step="0.01" class="input" placeholder="e.g., 12.50" />
      </div>
      <div>
        <label class="small muted">Category</label>
        <input id="expCategory" class="input" placeholder="e.g., Food, Transport, Salary" />
      </div>
      <div>
        <label class="small muted">Date</label>
        <input id="expDate" type="date" class="input" value="${todayISO()}" />
      </div>
      <div style="grid-column: 1 / -1;">
        <label class="small muted">Note</label>
        <input id="expNote" class="input" placeholder="Optional note" />
      </div>
      <div class="row">
        <button id="addExpBtn" class="btn primary" type="button">Add</button>
        <button id="exportExpBtn" class="btn" type="button">Export JSON</button>
        <button id="clearExpBtn" class="btn danger" type="button">Clear All</button>
      </div>
    </div>

    <div class="h2">Summary</div>
    <div id="expSummary" class="grid2"></div>

    <div class="h2">Transactions</div>
    <div style="overflow:auto;">
      <table class="table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Type</th>
            <th>Category</th>
            <th>Amount</th>
            <th>Note</th>
            <th></th>
          </tr>
        </thead>
        <tbody id="expRows"></tbody>
      </table>
    </div>
  `;

    const typeEl = $("#expType");
    const amountEl = $("#expAmount");
    const catEl = $("#expCategory");
    const dateEl = $("#expDate");
    const noteEl = $("#expNote");
    const rowsEl = $("#expRows");
    const summaryEl = $("#expSummary");

    function calc() {
        const totals = expenses.reduce((acc, e) => {
            const amt = Number(e.amount || 0);
            if (e.type === "income") acc.income += amt;
            else acc.expense += amt;
            return acc;
        }, { income: 0, expense: 0 });
        totals.balance = totals.income - totals.expense;
        return totals;
    }

    function draw() {
        const t = calc();
        summaryEl.innerHTML = `
      <div class="kpi"><div class="muted">Income</div><div class="big">${fmtMoney(t.income)}</div></div>
      <div class="kpi"><div class="muted">Expense</div><div class="big">${fmtMoney(t.expense)}</div></div>
      <div class="kpi"><div class="muted">Balance</div><div class="big">${fmtMoney(t.balance)}</div></div>
      <div class="kpi"><div class="muted">Transactions</div><div class="big">${expenses.length}</div></div>
    `;

        rowsEl.innerHTML = expenses.map(e => `
      <tr>
        <td>${escapeHtml(e.date)}</td>
        <td>${e.type === "income" ? `<span class="badge ok">Income</span>` : `<span class="badge danger">Expense</span>`}</td>
        <td>${escapeHtml(e.category)}</td>
        <td>${fmtMoney(e.amount)}</td>
        <td>${escapeHtml(e.note || "")}</td>
        <td><button class="btn danger delExpBtn" data-id="${e.id}" type="button">Delete</button></td>
      </tr>
    `).join("") || `<tr><td colspan="6" class="muted">No transactions yet.</td></tr>`;

        store.set(keys.expenses, expenses);
    }

    $("#addExpBtn").addEventListener("click", () => {
        const amount = Number(amountEl.value);
        if (!amount || amount <= 0) return alert("Enter a valid amount > 0.");
        const category = catEl.value.trim() || "Uncategorized";

        expenses.unshift({
            id: uid(),
            type: typeEl.value,
            amount,
            category,
            date: dateEl.value || todayISO(),
            note: noteEl.value.trim(),
            createdAt: Date.now()
        });

        amountEl.value = "";
        catEl.value = "";
        noteEl.value = "";
        draw();
    });

    rowsEl.addEventListener("click", (e) => {
        const btn = e.target.closest(".delExpBtn");
        if (!btn) return;
        const idx = expenses.findIndex(x => x.id === btn.dataset.id);
        if (idx >= 0) expenses.splice(idx, 1);
        draw();
    });

    $("#exportExpBtn").addEventListener("click", () => {
        downloadText("expenses-export.json", JSON.stringify(expenses, null, 2));
    });

    $("#clearExpBtn").addEventListener("click", () => {
        if (!confirm("Clear all transactions?")) return;
        expenses.length = 0;
        draw();
    });

    draw();
}

// ---------- Module 4: Pomodoro Timer ----------
let pomInterval = null;

function renderPomodoro() {
    const state = store.get(keys.pomodoro, {
        workMin: 25,
        breakMin: 5,
        mode: "work",
        remainingSec: 25 * 60,
        running: false
    });

    $("#app").innerHTML = `
    <div class="h1">4) Pomodoro Timer</div>
    <div class="muted">Start/stop timer, switch work/break automatically, settings saved.</div>

    <div class="grid2">
      <div class="kpi">
        <div class="muted">Mode</div>
        <div class="big" id="pomMode">${state.mode.toUpperCase()}</div>
        <div class="small muted">Work: ${state.workMin} min • Break: ${state.breakMin} min</div>
      </div>
      <div class="kpi">
        <div class="muted">Remaining</div>
        <div class="big" id="pomTime"></div>
        <div class="small muted" id="pomHint"></div>
      </div>
    </div>

    <div class="h2">Controls</div>
    <div class="row">
      <button id="pomStartBtn" class="btn primary" type="button">Start</button>
      <button id="pomStopBtn" class="btn" type="button">Stop</button>
      <button id="pomResetBtn" class="btn secondary" type="button">Reset</button>
      <button id="pomSwitchBtn" class="btn" type="button">Switch Mode</button>
    </div>

    <div class="h2">Settings</div>
    <div class="grid2">
      <div>
        <label class="small muted">Work minutes</label>
        <input id="workMin" type="number" min="1" class="input" value="${state.workMin}" />
      </div>
      <div>
        <label class="small muted">Break minutes</label>
        <input id="breakMin" type="number" min="1" class="input" value="${state.breakMin}" />
      </div>
      <div class="row" style="grid-column: 1 / -1;">
        <button id="savePomBtn" class="btn primary" type="button">Save Settings</button>
      </div>
    </div>
  `;

    const modeEl = $("#pomMode");
    const timeEl = $("#pomTime");
    const hintEl = $("#pomHint");

    function format(sec) {
        const m = Math.floor(sec / 60);
        const s = sec % 60;
        return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }

    function applyUI() {
        modeEl.textContent = state.mode.toUpperCase();
        timeEl.textContent = format(state.remainingSec);
        hintEl.textContent = state.running ? "Timer is running…" : "Timer is stopped.";
    }

    function tick() {
        if (!state.running) return;
        state.remainingSec -= 1;

        if (state.remainingSec <= 0) {
            // switch modes
            state.mode = state.mode === "work" ? "break" : "work";
            state.remainingSec = (state.mode === "work" ? state.workMin : state.breakMin) * 60;

            // simple notification
            pushBotMessage("bot", `Pomodoro switched to ${state.mode.toUpperCase()} mode.`);
        }

        store.set(keys.pomodoro, state);
        applyUI();
    }

    function start() {
        if (state.running) return;
        state.running = true;
        store.set(keys.pomodoro, state);
        if (pomInterval) clearInterval(pomInterval);
        pomInterval = setInterval(tick, 1000);
        applyUI();
    }

    function stop() {
        state.running = false;
        store.set(keys.pomodoro, state);
        if (pomInterval) clearInterval(pomInterval);
        pomInterval = null;
        applyUI();
    }

    function reset() {
        stop();
        state.remainingSec = (state.mode === "work" ? state.workMin : state.breakMin) * 60;
        store.set(keys.pomodoro, state);
        applyUI();
    }

    function switchMode() {
        stop();
        state.mode = state.mode === "work" ? "break" : "work";
        state.remainingSec = (state.mode === "work" ? state.workMin : state.breakMin) * 60;
        store.set(keys.pomodoro, state);
        applyUI();
    }

    $("#pomStartBtn").addEventListener("click", start);
    $("#pomStopBtn").addEventListener("click", stop);
    $("#pomResetBtn").addEventListener("click", reset);
    $("#pomSwitchBtn").addEventListener("click", switchMode);

    $("#savePomBtn").addEventListener("click", () => {
        const w = Math.max(1, Number($("#workMin").value || 25));
        const b = Math.max(1, Number($("#breakMin").value || 5));
        state.workMin = w;
        state.breakMin = b;
        state.remainingSec = (state.mode === "work" ? w : b) * 60;
        store.set(keys.pomodoro, state);
        applyUI();
        alert("Saved!");
    });

    // resume running timer if needed
    applyUI();
    if (state.running) start();
    else stop();
}

// ---------- Module 5: Prompt Lab ----------
function renderPromptLab() {
    // Default content satisfies the requirement. You can edit it on the page and it will persist.
    const defaultLab = {
        aiLink: "https://chat.openai.com/",
        initialPrompt: "Make me a website with 5 modules.",
        improvedPrompt: `You are a senior front-end developer. Build a single-page website (HTML/CSS/Vanilla JS) with 5 functional modules:
1) Task Manager (CRUD tasks with priority + due date, localStorage)
2) Notes (CRUD notes + search, localStorage)
3) Expense Tracker (income/expense + totals, localStorage)
4) Pomodoro Timer (start/stop/reset + work/break, localStorage)
5) Prompt Lab page: include link to an AI chat tool and explain prompt improvements + prompt principles + mistakes found in AI answers.

Constraints:
- Must run on GitHub Pages without a backend (hash routing).
- All links clickable and functions working.
- Provide code split into index.html, styles.css, app.js.
- Include a short test checklist and deployment steps.`,
        whyBetter: `The improved prompt is better because it:
- Specifies the exact modules and required features (CRUD, search, totals, timer behavior).
- Adds constraints (no backend, GitHub Pages, hash routing) so the solution actually works when shared.
- Defines outputs (file structure) so it’s easy to submit and review.
- Adds a test checklist + deployment steps, reducing ambiguity and missing requirements.`,
        goodPrompt: `Features of a good prompt:
1) Clear goal: what you want to build or get.
2) Context/role: who the AI should act as (e.g., “senior front-end developer”).
3) Constraints: platform, tools, limits (no backend, run on Pages).
4) Acceptance criteria: what “done” means (links work, data saved, 5 modules).
5) Inputs/outputs format: file names, code blocks, structure.
6) Edge cases: persistence, errors, validation.
7) Step-by-step instructions (if needed) without being vague.`,
        aiMistakes: `Common mistakes found in AI answers (and how to catch them):
- Only static HTML (no real functions) → require CRUD + localStorage and test clicks.
- Missing deployment instructions → mentor can’t open it.
- Uses backend/API keys → breaks on mentor’s machine.
- No persistence → refresh loses data.
- No navigation routing → links don’t work on GitHub Pages.
- Overcomplicated frameworks without setup steps → fails to run locally.`
    };

    const lab = store.get("lw_prompt_lab_v1", defaultLab);

    $("#app").innerHTML = `
    <div class="h1">5) Prompt Lab (Requirement #1)</div>
    <div class="muted">This page documents prompt improvement and links to an AI chat tool.</div>

    <div class="h2">AI chat link</div>
    <div class="row">
      <input id="aiLink" class="input" value="${escapeHtml(lab.aiLink)}" />
      <a class="btn primary" id="aiLinkBtn" target="_blank" rel="noreferrer">Open AI Chat</a>
    </div>
    <div class="small muted">Tip: Use ChatGPT, Gemini, Claude, Copilot, etc. Paste the improved prompt there.</div>

    <div class="h2">Initial vs Improved Prompt</div>
    <div class="grid2">
      <div>
        <div class="small muted">Initial prompt</div>
        <textarea id="initialPrompt" class="input">${escapeHtml(lab.initialPrompt)}</textarea>
      </div>
      <div>
        <div class="small muted">Improved prompt</div>
        <textarea id="improvedPrompt" class="input">${escapeHtml(lab.improvedPrompt)}</textarea>
      </div>
    </div>

    <div class="h2">Why the improved prompt is better</div>
    <textarea id="whyBetter" class="input">${escapeHtml(lab.whyBetter)}</textarea>

    <div class="h2">Features of a good prompt</div>
    <textarea id="goodPrompt" class="input">${escapeHtml(lab.goodPrompt)}</textarea>

    <div class="h2">Mistakes found in AI answers</div>
    <textarea id="aiMistakes" class="input">${escapeHtml(lab.aiMistakes)}</textarea>

    <div class="row" style="margin-top:12px;">
      <button id="savePromptLabBtn" class="btn primary" type="button">Save</button>
      <button id="resetPromptLabBtn" class="btn danger" type="button">Reset to default</button>
    </div>

    <div class="h2">Bot install + test checklist (Requirement)</div>
    <ol>
      <li>Click <b>Help Bot</b> (top right) to enable it.</li>
      <li>Type: <code>help</code>, <code>modules</code>, <code>prompt tips</code>.</li>
      <li>Type: <code>add task</code> → it should tell you where to go.</li>
      <li>Export JSON in Tasks/Notes/Expenses and confirm files download.</li>
      <li>Refresh page → data should still be there.</li>
    </ol>
  `;

    const aiLinkEl = $("#aiLink");
    const aiLinkBtn = $("#aiLinkBtn");
    const fields = ["initialPrompt","improvedPrompt","whyBetter","goodPrompt","aiMistakes"];

    function syncLinkBtn() {
        const url = aiLinkEl.value.trim();
        aiLinkBtn.href = url || "https://chat.openai.com/";
    }

    syncLinkBtn();
    aiLinkEl.addEventListener("input", syncLinkBtn);

    $("#savePromptLabBtn").addEventListener("click", () => {
        const updated = {
            aiLink: aiLinkEl.value.trim(),
            initialPrompt: $("#initialPrompt").value,
            improvedPrompt: $("#improvedPrompt").value,
            whyBetter: $("#whyBetter").value,
            goodPrompt: $("#goodPrompt").value,
            aiMistakes: $("#aiMistakes").value
        };
        store.set("lw_prompt_lab_v1", updated);
        alert("Saved!");
    });

    $("#resetPromptLabBtn").addEventListener("click", () => {
        if (!confirm("Reset Prompt Lab to default text?")) return;
        store.set("lw_prompt_lab_v1", defaultLab);
        renderPromptLab();
    });
}

// ---------- Download helper ----------
function downloadText(filename, text) {
    const blob = new Blob([text], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
}

// =========================================================
// Help Bot (simple, local, “installable” by enabling)
// =========================================================
let botEnabled = false;

function initBot() {
    const toggleBtn = $("#toggleBotBtn");
    const closeBtn = $("#closeBotBtn");
    const bot = $("#bot");
    const form = $("#botForm");
    const input = $("#botInput");

    toggleBtn.addEventListener("click", () => {
        botEnabled = !botEnabled;
        bot.classList.toggle("hidden", !botEnabled);
        if (botEnabled) {
            if (!$("#botMessages").children.length) {
                pushBotMessage("bot", "Hi! I’m Help Bot. Type “help” to see what I can do.");
            }
            input.focus();
        }
    });

    closeBtn.addEventListener("click", () => {
        botEnabled = false;
        bot.classList.add("hidden");
    });

    form.addEventListener("submit", (e) => {
        e.preventDefault();
        const text = input.value.trim();
        if (!text) return;
        input.value = "";
        pushBotMessage("me", text);
        const reply = botReply(text);
        pushBotMessage("bot", reply);
    });
}

function pushBotMessage(who, text) {
    const box = $("#botMessages");
    if (!box) return;
    const div = document.createElement("div");
    div.className = `msg ${who}`;
    div.innerHTML = escapeHtml(text).replaceAll("\n","<br/>");
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
}

function botReply(text) {
    const t = text.toLowerCase();

    if (t === "help") {
        return [
            "Commands:",
            "- modules (list modules)",
            "- prompt tips (good prompt features)",
            "- add task (where to add)",
            "- export (how to export data)",
            "- deploy (how to publish link)",
            "- reset storage (clears all saved data)"
        ].join("\n");
    }

    if (t.includes("modules")) {
        return "Modules: Tasks, Notes, Expenses, Pomodoro, Prompt Lab. Use the left menu to open them.";
    }

    if (t.includes("prompt")) {
        return "Prompt tips: be specific about goal, constraints, acceptance criteria, and required output format. See Prompt Lab for examples.";
    }

    if (t.includes("add task")) {
        return "Go to Task Manager → fill Title/Due/Priority → click Add.";
    }

    if (t.includes("export")) {
        return "Tasks/Notes/Expenses each have an “Export JSON” button. Click it to download data.";
    }

    if (t.includes("deploy") || t.includes("publish") || t.includes("link")) {
        return "Publish via GitHub Pages: create repo → upload files → Settings → Pages → Deploy from branch → share your Pages URL.";
    }

    if (t.includes("reset storage")) {
        localStorage.removeItem(keys.tasks);
        localStorage.removeItem(keys.notes);
        localStorage.removeItem(keys.expenses);
        localStorage.removeItem(keys.pomodoro);
        localStorage.removeItem("lw_prompt_lab_v1");
        return "Done. Storage cleared. Refresh the page.";
    }

    // Fallback
    return "I didn’t recognize that. Type “help” for commands.";
}