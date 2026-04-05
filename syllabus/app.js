import { syllabus } from "./data.js";

const storageKey = "workflow-syllabus-progress-v1";

const state = {
    selectedModule: syllabus.modules[0].id,
    selectedMenu: syllabus.modules[0].id,
    selectedProjectIndex: 0,
    progress: loadProgress(),
    diagramZoom: 1,
    diagramPanX: 0,
    diagramPanY: 0,
    isPanning: false,
    panStartX: 0,
    panStartY: 0
};

const els = {
    moduleNav: document.getElementById("moduleNav"),
    modulePanel: document.getElementById("modulePanel"),
    quizPanel: document.getElementById("quizPanel"),
    diagramHost: document.getElementById("diagramHost"),
    diagramsCard: document.querySelector(".diagrams-card"),
    projectsCard: document.querySelector(".projects-card"),
    projectGrid: document.getElementById("projectGrid"),
    projectDetails: document.getElementById("projectDetails"),
    overallProgress: document.getElementById("overallProgress"),
    progressText: document.getElementById("progressText"),
    completedModules: document.getElementById("completedModules"),
    averageScore: document.getElementById("averageScore"),
    quizQuestionTemplate: document.getElementById("quizQuestionTemplate"),
    zoomInBtn: document.getElementById("zoomInBtn"),
    zoomOutBtn: document.getElementById("zoomOutBtn"),
    zoomResetBtn: document.getElementById("zoomResetBtn"),
    zoomLabel: document.getElementById("zoomLabel")
};

init();

function init() {
    bindDiagramZoomControls();
    bindDiagramPanAndWheel();
    renderModuleNav();
    renderProjects();
    renderProjectDetails();
    renderSelectedModule();
    renderSummary();
}

function bindDiagramZoomControls() {
    els.zoomInBtn.addEventListener("click", () => setDiagramZoom(state.diagramZoom + 0.1));
    els.zoomOutBtn.addEventListener("click", () => setDiagramZoom(state.diagramZoom - 0.1));
    els.zoomResetBtn.addEventListener("click", resetDiagramView);
    applyDiagramZoom();
}

function bindDiagramPanAndWheel() {
    els.diagramHost.addEventListener("pointerdown", (event) => {
        if (event.button !== 0) return;
        state.isPanning = true;
        state.panStartX = event.clientX;
        state.panStartY = event.clientY;
        els.diagramHost.classList.add("is-panning");
    });

    els.diagramHost.addEventListener("pointermove", (event) => {
        if (!state.isPanning) return;
        const dx = event.clientX - state.panStartX;
        const dy = event.clientY - state.panStartY;
        state.panStartX = event.clientX;
        state.panStartY = event.clientY;
        state.diagramPanX += dx;
        state.diagramPanY += dy;
        applyDiagramZoom();
    });

    const stopPan = () => {
        state.isPanning = false;
        els.diagramHost.classList.remove("is-panning");
    };

    els.diagramHost.addEventListener("pointerup", stopPan);
    els.diagramHost.addEventListener("pointercancel", stopPan);
    els.diagramHost.addEventListener("mouseleave", stopPan);

    els.diagramHost.addEventListener(
        "wheel",
        (event) => {
            event.preventDefault();
            const oldZoom = state.diagramZoom;
            const delta = event.deltaY < 0 ? 0.1 : -0.1;
            const newZoom = clampZoom(oldZoom + delta);
            if (newZoom === oldZoom) return;

            const rect = els.diagramHost.getBoundingClientRect();
            const cursorX = event.clientX - rect.left;
            const cursorY = event.clientY - rect.top;

            const worldX = (cursorX - state.diagramPanX) / oldZoom;
            const worldY = (cursorY - state.diagramPanY) / oldZoom;

            state.diagramZoom = newZoom;
            state.diagramPanX = cursorX - worldX * newZoom;
            state.diagramPanY = cursorY - worldY * newZoom;
            applyDiagramZoom();
        },
        { passive: false }
    );
}

function resetDiagramView() {
    state.diagramZoom = 1;
    state.diagramPanX = 0;
    state.diagramPanY = 0;
    applyDiagramZoom();
}

function clampZoom(value) {
    return Math.min(5, Math.max(0.5, Number(value.toFixed(2))));
}

function setDiagramZoom(value) {
    const clamped = clampZoom(value);
    state.diagramZoom = clamped;
    applyDiagramZoom();
}

function applyDiagramZoom() {
    if (!els.diagramHost) return;
    const canvas = els.diagramHost.querySelector(".diagram-canvas");
    if (canvas) {
        canvas.style.transform = `translate(${state.diagramPanX}px, ${state.diagramPanY}px) scale(${state.diagramZoom})`;
    }
    els.zoomLabel.textContent = `${Math.round(state.diagramZoom * 100)}%`;
}

function loadProgress() {
    try {
        const raw = localStorage.getItem(storageKey);
        if (!raw) return {};
        return JSON.parse(raw);
    } catch {
        return {};
    }
}

function saveProgress() {
    localStorage.setItem(storageKey, JSON.stringify(state.progress));
}

function getModuleById(id) {
    return syllabus.modules.find((m) => m.id === id);
}

function ensureModuleProgress(moduleId) {
    if (!state.progress[moduleId]) {
        state.progress[moduleId] = {
            lessonDone: false,
            exerciseDone: false,
            quizScore: null
        };
    }
    return state.progress[moduleId];
}

function renderModuleNav() {
    els.moduleNav.innerHTML = "";
    syllabus.modules.forEach((module) => {
        const progress = ensureModuleProgress(module.id);
        const btn = document.createElement("button");
        btn.className = `module-btn ${module.id === state.selectedMenu ? "active" : ""} ${isModuleComplete(module.id) ? "done" : ""
            }`;
        btn.innerHTML = `<strong>${module.id}</strong> - Week ${module.week}<br><span>${module.name}</span>`;
        btn.addEventListener("click", () => {
            state.selectedMenu = module.id;
            state.selectedModule = module.id;
            renderModuleNav();
            renderSelectedModule();
        });
        if (progress.quizScore !== null) {
            const scoreTag = document.createElement("small");
            scoreTag.textContent = `Quiz: ${progress.quizScore}%`;
            btn.appendChild(document.createElement("br"));
            btn.appendChild(scoreTag);
        }
        els.moduleNav.appendChild(btn);
    });

    const finalBtn = document.createElement("button");
    finalBtn.className = `module-btn ${state.selectedMenu === "FINAL" ? "active" : ""}`;
    finalBtn.innerHTML = "<strong>FINAL</strong><br><span>Course Assessment</span>";
    finalBtn.addEventListener("click", () => {
        state.selectedMenu = "FINAL";
        renderModuleNav();
        renderFinalQuiz();
    });
    els.moduleNav.appendChild(finalBtn);

    const projectsBtn = document.createElement("button");
    projectsBtn.className = `module-btn ${state.selectedMenu === "PROJECTS" ? "active" : ""}`;
    projectsBtn.innerHTML = "<strong>PROJECTS</strong><br><span>Portfolio Projects</span>";
    projectsBtn.addEventListener("click", () => {
        state.selectedMenu = "PROJECTS";
        renderModuleNav();
        renderProjectsMenu();
    });
    els.moduleNav.appendChild(projectsBtn);
}

function isModuleComplete(moduleId) {
    const p = ensureModuleProgress(moduleId);
    return p.lessonDone && p.exerciseDone && p.quizScore !== null && p.quizScore >= 70;
}

function renderSelectedModule() {
    const module = getModuleById(state.selectedModule);
    const progress = ensureModuleProgress(module.id);
    const deepDiveHtml = renderTopicDeepDive(module.topicDeepDive || []);
    showProjectsCard(false);
    showDiagramsCard(true);
    showQuizCard(true);

    els.modulePanel.innerHTML = `
    <div class="module-head">
      <div>
        <p class="eyebrow">Week ${module.week}</p>
        <h2>${module.id} - ${module.name}</h2>
      </div>
      <span class="module-badge">${progress.lessonDone ? "Lesson done" : "Lesson pending"}</span>
    </div>
    <p style="margin-top: 0.6rem">${module.objective}</p>
    <div class="two-col">
      <div class="list-box">
        <h3>Topics</h3>
        <ul>${module.topics.map((t) => `<li>${t}</li>`).join("")}</ul>
      </div>
      <div class="list-box">
        <h3>Lesson Core</h3>
        <ul>${module.lesson.map((t) => `<li>${t}</li>`).join("")}</ul>
      </div>
      <div class="list-box">
        <h3>Exercise: ${module.exercise.title}</h3>
        <ul>${module.exercise.tasks.map((t) => `<li>${t}</li>`).join("")}</ul>
      </div>
      <div class="list-box">
        <h3>Acceptance Criteria</h3>
        <ul>${module.exercise.acceptance.map((t) => `<li>${t}</li>`).join("")}</ul>
      </div>
    </div>
    ${deepDiveHtml}
    <div class="actions">
      <button class="action" id="markLessonBtn">${progress.lessonDone ? "Unmark Lesson" : "Mark Lesson Done"
        }</button>
      <button class="action" id="markExerciseBtn">${progress.exerciseDone ? "Unmark Exercise" : "Mark Exercise Done"
        }</button>
      <button class="action primary" id="startQuizBtn">Start Quiz (${module.id})</button>
      <button class="action warn" id="resetModuleBtn">Reset Module Progress</button>
    </div>
  `;

    document.getElementById("markLessonBtn").addEventListener("click", () => {
        progress.lessonDone = !progress.lessonDone;
        saveProgress();
        rerenderAll();
    });

    document.getElementById("markExerciseBtn").addEventListener("click", () => {
        progress.exerciseDone = !progress.exerciseDone;
        saveProgress();
        rerenderAll();
    });

    document.getElementById("startQuizBtn").addEventListener("click", () => renderQuiz(module));

    document.getElementById("resetModuleBtn").addEventListener("click", () => {
        state.progress[module.id] = { lessonDone: false, exerciseDone: false, quizScore: null };
        saveProgress();
        rerenderAll();
    });

    renderDiagram(module.mermaid);
    renderQuizIntro(module.id);
}

function renderTopicDeepDive(items) {
    if (!items.length) return "";

    return `
    <div class="deep-dive-wrap">
      <h3>In-Depth Topic Breakdown</h3>
      <div class="deep-dive-grid">
        ${items
            .map(
                (item) => `
          <article class="deep-dive-card">
            <h4>${item.topic}</h4>
            <p><strong>Definition:</strong> ${item.definition}</p>
            <p><strong>Why it matters:</strong> ${item.whyItMatters}</p>
            <p><strong>Common failure pattern:</strong> ${item.failurePattern}</p>
            <p><strong>Implementation checklist:</strong></p>
            <ul>${item.checklist.map((row) => `<li>${row}</li>`).join("")}</ul>
            <p><strong>Concrete example:</strong> ${item.example}</p>
          </article>
        `
            )
            .join("")}
      </div>
    </div>
  `;
}

function renderQuizIntro(moduleId) {
    els.quizPanel.innerHTML = `
    <h2>Quiz</h2>
    <p class="muted">Ready to validate ${moduleId}? Click Start Quiz from module actions.</p>
  `;
}

function renderQuiz(module) {
    els.quizPanel.innerHTML = "<h2>Quiz</h2>";

    const form = document.createElement("form");
    form.id = "quizForm";

    module.quiz.forEach((item, idx) => {
        const questionNode = els.quizQuestionTemplate.content.firstElementChild.cloneNode(true);
        questionNode.querySelector("h4").textContent = `Q${idx + 1}. ${item.q}`;

        const optionsNode = questionNode.querySelector(".options");
        item.options.forEach((opt, optionIdx) => {
            const id = `${module.id}-${idx}-${optionIdx}`;
            const label = document.createElement("label");
            label.className = "option-label";
            label.innerHTML = `
        <input type="radio" name="q-${idx}" value="${optionIdx}" id="${id}" required />
        <span>${opt}</span>
      `;
            optionsNode.appendChild(label);
        });

        form.appendChild(questionNode);
    });

    const submit = document.createElement("button");
    submit.className = "action primary";
    submit.type = "submit";
    submit.textContent = "Submit Quiz";
    submit.style.marginTop = "0.8rem";
    form.appendChild(submit);

    form.addEventListener("submit", (e) => {
        e.preventDefault();
        let score = 0;
        const feedback = [];

        module.quiz.forEach((item, idx) => {
            const value = form.elements[`q-${idx}`].value;
            const numeric = Number(value);
            if (numeric === item.answer) {
                score += 1;
            } else {
                feedback.push(`Q${idx + 1}: ${item.explain}`);
            }
        });

        const pct = Math.round((score / module.quiz.length) * 100);
        ensureModuleProgress(module.id).quizScore = pct;
        saveProgress();
        renderSummary();
        renderModuleNav();

        const result = document.createElement("div");
        result.className = "quiz-result";
        result.innerHTML = `
      <strong>Score: ${pct}%</strong>
      <p>${score}/${module.quiz.length} correct</p>
      <p>${getScoreLabel(pct)}</p>
      ${feedback.length ? `<hr><p><strong>Review notes:</strong></p><ul>${feedback.map((f) => `<li>${f}</li>`).join("")}</ul>` : "<p>Excellent. Keep going.</p>"}
    `;

        const existing = els.quizPanel.querySelector(".quiz-result");
        if (existing) existing.remove();
        els.quizPanel.appendChild(result);
    });

    els.quizPanel.appendChild(form);
}

function getScoreLabel(pct) {
    if (pct >= 90) return "Level: Expert-ready";
    if (pct >= 75) return "Level: Advanced";
    if (pct >= 60) return "Level: Intermediate";
    return "Level: Foundation needed - review module and rerun quiz.";
}

function renderFinalQuiz() {
    showProjectsCard(false);
    showDiagramsCard(true);
    showQuizCard(true);
    els.quizPanel.innerHTML = "<h2>Final Assessment</h2>";
    const module = { id: "FINAL", quiz: syllabus.finalQuiz };
    renderQuiz(module);
    els.modulePanel.innerHTML = `
    <div class="module-head">
      <div>
        <p class="eyebrow">Course Completion</p>
        <h2>Final Assessment</h2>
      </div>
      <span class="module-badge">Comprehensive Check</span>
    </div>
    <p style="margin-top:0.6rem">This final quiz checks all six modules: determinism, idempotency, state logic, resilience, observability, and architecture.</p>
    <div class="list-box" style="margin-top:0.9rem">
      <h3>Completion Rule</h3>
      <ul>
        <li>Target at least 75% in each module quiz.</li>
        <li>Mark all module lessons and exercises complete.</li>
        <li>Build one portfolio project and run reviewer prompt.</li>
      </ul>
    </div>
  `;

    renderDiagram(`flowchart LR
  M1[Week 1: Systems] --> M2[Week 2: Control]
  M2 --> M3[Week 3: State Machines]
  M3 --> M4[Week 4: Resilience]
  M4 --> M5[Week 5: Observability]
  M5 --> M6[Week 6: Architecture]
  M6 --> F[Final Assessment]\n  `);
}

function renderProjectsMenu() {
        showProjectsCard(true);
        showDiagramsCard(false);
        showQuizCard(false);
    renderProjects();
    renderProjectDetails();
        els.modulePanel.innerHTML = `
        <div class="module-head">
            <div>
                <p class="eyebrow">Portfolio Track</p>
                <h2>Portfolio Projects</h2>
            </div>
            <span class="module-badge">Interview Level</span>
        </div>
        <p style="margin-top:0.6rem">This section lists the 10 portfolio projects. Select one and implement it with your Workflow OS template, then validate it with the reviewer prompt.</p>
    `;
}

function showProjectsCard(visible) {
        if (!els.projectsCard) return;
        els.projectsCard.style.display = visible ? "block" : "none";
}

function showDiagramsCard(visible) {
        if (!els.diagramsCard) return;
        els.diagramsCard.style.display = visible ? "block" : "none";
}

function showQuizCard(visible) {
        if (!els.quizPanel) return;
        els.quizPanel.style.display = visible ? "block" : "none";
}

async function renderDiagram(diagramText) {
    resetDiagramView();
    els.diagramHost.innerHTML = "";
    const canvas = document.createElement("div");
    canvas.className = "diagram-canvas";
    const pre = document.createElement("pre");
    pre.className = "mermaid";
    pre.textContent = diagramText;
    canvas.appendChild(pre);
    els.diagramHost.appendChild(canvas);

    const mermaid = await waitForMermaid();
    if (!mermaid) {
        els.diagramHost.innerHTML =
            '<p class="muted">Mermaid failed to load. Check internet access or reload the page.</p>';
        applyDiagramZoom();
        return;
    }

    try {
        await mermaid.run({ nodes: [pre] });
    } catch {
        els.diagramHost.innerHTML =
            '<p class="muted">Diagram rendering failed. Verify Mermaid syntax in module data.</p>';
    }

    applyDiagramZoom();
}

async function waitForMermaid(maxAttempts = 30, delayMs = 100) {
    for (let i = 0; i < maxAttempts; i += 1) {
        if (window.__mermaid) return window.__mermaid;
        await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
    return null;
}

function renderProjects() {
    els.projectGrid.innerHTML = "";
    syllabus.projects.forEach((project, idx) => {
                const card = document.createElement("button");
                card.type = "button";
                card.className = `project-card ${idx === state.selectedProjectIndex ? "active" : ""}`;
        card.innerHTML = `
      <small>Project ${idx + 1}</small>
      <h3>${project.name}</h3>
      <p><strong>Focus:</strong> ${project.focus}</p>
      <p><strong>Expected Output:</strong> ${project.output}</p>
    `;
                card.addEventListener("click", () => {
                        state.selectedProjectIndex = idx;
                        renderProjects();
                        renderProjectDetails();
                });
        els.projectGrid.appendChild(card);
    });
}

function renderProjectDetails() {
        if (!els.projectDetails) return;
        const project = syllabus.projects[state.selectedProjectIndex];
        if (!project) {
                els.projectDetails.innerHTML = "";
                return;
        }

        const buildSteps = (project.buildSteps || []).map((step) => `<li>${step}</li>`).join("");
        const testCases = (project.testCases || []).map((row) => `<li>${row}</li>`).join("");
        const deliverables = (project.deliverables || []).map((row) => `<li>${row}</li>`).join("");
        const pitfalls = (project.pitfalls || []).map((row) => `<li>${row}</li>`).join("");

        els.projectDetails.innerHTML = `
            <div class="project-details-head">
                <p class="eyebrow">Selected Build Brief</p>
                <h3>${project.name}</h3>
            </div>
            <p><strong>Problem:</strong> ${project.problem || "No problem statement provided."}</p>
            <p><strong>Architecture target:</strong> ${project.architecture || "Define trigger, core processing, and recovery path."}</p>
            <div class="project-details-grid">
                <div class="list-box">
                    <h3>Build Steps</h3>
                    <ul>${buildSteps}</ul>
                </div>
                <div class="list-box">
                    <h3>Test Cases</h3>
                    <ul>${testCases}</ul>
                </div>
                <div class="list-box">
                    <h3>Deliverables</h3>
                    <ul>${deliverables}</ul>
                </div>
                <div class="list-box">
                    <h3>Pitfalls to Avoid</h3>
                    <ul>${pitfalls}</ul>
                </div>
            </div>
        `;
}

function renderSummary() {
    const moduleIds = syllabus.modules.map((m) => m.id);
    const completed = moduleIds.filter((id) => isModuleComplete(id)).length;
    const quizScores = moduleIds
        .map((id) => ensureModuleProgress(id).quizScore)
        .filter((score) => score !== null);
    const average = quizScores.length
        ? Math.round(quizScores.reduce((acc, x) => acc + x, 0) / quizScores.length)
        : 0;

    const checks = moduleIds.flatMap((id) => {
        const p = ensureModuleProgress(id);
        return [p.lessonDone, p.exerciseDone, p.quizScore !== null];
    });
    const doneCount = checks.filter(Boolean).length;
    const progress = Math.round((doneCount / checks.length) * 100);

    els.completedModules.textContent = `${completed}/${moduleIds.length}`;
    els.averageScore.textContent = `${average}%`;
    els.overallProgress.value = progress;
    els.progressText.textContent = `${progress}%`;
}

function rerenderAll() {
    renderModuleNav();
    renderSelectedModule();
    renderSummary();
}
