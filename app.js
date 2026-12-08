// Matriz sequencial oficial de 121 blocos extraída da planilha (A01..A41)
const MASTER_SEQUENCE = [
    "A01", "B01", "C01", "A02", "B02", "C02", "A03", "B03", "E01", "A04", "C03",
    "B04", "A05", "B05", "C04", "A06", "E02", "B06", "A07", "C05", "B07", "A08",
    "E03", "C06", "A09", "B08", "E04", "A10", "C07", "E05", "A11", "B09", "C08",
    "A12", "B10", "E06", "A13", "C09", "B11", "A14", "B12", "C10", "A15", "B13",
    "E07", "A16", "C11", "B14", "A17", "B15", "C12", "A18", "E08", "B16", "A19",
    "C13", "B17", "A20", "E09", "C14", "A21", "B18", "E10", "A22", "C15", "E11",
    "A23", "B19", "C16", "A24", "B20", "E12", "A25", "C17", "B21", "A26", "B22",
    "C18", "A27", "B23", "E13", "A28", "C19", "B24", "A29", "B25", "C20", "A30",
    "E14", "B26", "A31", "C21", "B27", "A32", "E15", "C22", "A33", "B28", "E16",
    "A34", "C23", "E17", "A35", "B29", "C24", "A36", "B30", "E18", "A37", "C25",
    "B31", "A38", "B32", "C26", "A39", "B33", "E19", "A40", "C27", "B34", "A41"
];

const STORAGE_KEY_V2 = "concursos_revisoes_v2_profiles";
const LEGACY_STORAGE_KEY_V1 = "concursos_revisoes_v1";

// Estado raiz multiusuário
let rootState = {
    activeProfileId: "profile_1",
    profiles: []
};

let currentEditingTarget = null; // { cycleId, order }
let currentRevTarget = null;     // { cycleId, blockOrder, revIndex }
let calendarViewDate = new Date();

// --- FUNÇÕES UTILITÁRIAS DE DATA ---
function getTodayISO() {
    const now = new Date();
    const offset = now.getTimezoneOffset();
    const local = new Date(now.getTime() - offset * 60000);
    return local.toISOString().split("T")[0];
}

function parseLocalDate(isoDateStr) {
    const [year, month, day] = isoDateStr.split("-").map(Number);
    return new Date(year, month - 1, day);
}

function formatDateBR(isoDateStr) {
    if (!isoDateStr) return "";
    const [year, month, day] = isoDateStr.split("-");
    return `${day}/${month}/${year}`;
}

function addDaysISO(baseIsoDate, daysToAdd) {
    const date = parseLocalDate(baseIsoDate);
    date.setDate(date.getDate() + daysToAdd);
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

function diffDaysFromToday(targetIsoDate) {
    const today = parseLocalDate(getTodayISO());
    const target = parseLocalDate(targetIsoDate);
    const diffMs = target - today;
    return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

// --- MOTOR DA CALCULADORA COGNITIVA ---
function calculateCognitiveSchedule(C, K, L, studyDateISO) {
    const D = (C * K) + L;
    let eFactor = 2.5 - (D * 0.03) - (L * 0.1);
    eFactor = Math.max(1.3, eFactor);

    const MAX_DIAS = 60;

    let classification = "";
    let shortCode = "";
    let bgClass = "";

    if (D >= 20) {
        classification = "Muito Difícil";
        shortCode = "MD";
        bgClass = "bg-md";
    } else if (D >= 12) {
        classification = "Difícil";
        shortCode = "D";
        bgClass = "bg-d";
    } else if (D >= 6) {
        classification = "Moderado";
        shortCode = "M";
        bgClass = "bg-m";
    } else {
        classification = "Fácil";
        shortCode = "F";
        bgClass = "bg-f";
    }

    const rev1 = 1;
    const rev2 = Math.min(Math.round(rev1 * 6), MAX_DIAS);
    const rev3 = Math.min(Math.round(rev2 * eFactor), MAX_DIAS);
    const rev4 = Math.min(Math.round(rev3 * eFactor), MAX_DIAS);

    const schedule = [];
    let highMasteryOmitted = false;

    if (L === 1) {
        highMasteryOmitted = true;
        const rev5 = Math.min(Math.round(rev4 * eFactor), MAX_DIAS);

        schedule.push({ label: "R1", days: rev2, dateISO: addDaysISO(studyDateISO, rev2), completed: false, note: `Daqui a ${rev2} dias` });
        schedule.push({ label: "R2", days: rev3, dateISO: addDaysISO(studyDateISO, rev3), completed: false, note: `Daqui a ${rev3} dias` });
        schedule.push({ label: "R3", days: rev4, dateISO: addDaysISO(studyDateISO, rev4), completed: false, note: `Daqui a ${rev4} dias` });
        schedule.push({ label: "R4", days: rev5, dateISO: addDaysISO(studyDateISO, rev5), completed: false, note: `Daqui a ${rev5} dias` });

        if (D >= 12) {
            const rev6 = Math.min(Math.round(rev5 * eFactor), MAX_DIAS);
            schedule.push({ label: "R5", days: rev6, dateISO: addDaysISO(studyDateISO, rev6), completed: false, deepReinforcement: true, note: "Reforço Profundo (60 dias máx)" });
        }
    } else {
        schedule.push({ label: "R1", days: rev1, dateISO: addDaysISO(studyDateISO, rev1), completed: false, note: `Daqui a ${rev1} dia` });
        schedule.push({ label: "R2", days: rev2, dateISO: addDaysISO(studyDateISO, rev2), completed: false, note: `Daqui a ${rev2} dias` });
        schedule.push({ label: "R3", days: rev3, dateISO: addDaysISO(studyDateISO, rev3), completed: false, note: `Daqui a ${rev3} dias` });
        schedule.push({ label: "R4", days: rev4, dateISO: addDaysISO(studyDateISO, rev4), completed: false, note: `Daqui a ${rev4} dias` });

        if (D >= 12) {
            const rev5 = Math.min(Math.round(rev4 * eFactor), MAX_DIAS);
            schedule.push({ label: "R5", days: rev5, dateISO: addDaysISO(studyDateISO, rev5), completed: false, deepReinforcement: true, note: "Reforço Profundo (60 dias máx)" });
        }
    }

    return {
        C, K, L, D,
        eFactor: Number(eFactor.toFixed(2)),
        classification,
        shortCode,
        bgClass,
        highMasteryOmitted,
        schedule
    };
}

// --- GERENCIAMENTO DE PERFIS E CICLOS ---
function createCycleObject(id, disciplinesMap) {
    return {
        id: id,
        name: `Ciclo ${id}`,
        createdAt: new Date().toISOString(),
        disciplines: {
            A: disciplinesMap?.A || "Disciplina A",
            B: disciplinesMap?.B || "Disciplina B",
            C: disciplinesMap?.C || "Disciplina C",
            E: disciplinesMap?.E || "Disciplina E"
        },
        blocks: MASTER_SEQUENCE.map((code, index) => ({
            order: index + 1,
            code: code,
            letter: code.charAt(0),
            status: "PENDING",
            studyData: null,
            revisions: []
        }))
    };
}

function createProfileObject(id, name, existingData = null) {
    return {
        id: id,
        name: name,
        activeCycleId: existingData?.activeCycleId || 1,
        cycles: existingData?.cycles || [createCycleObject(1, {
            A: "Específico / Engenharia de Software",
            B: "Direito Constitucional",
            C: "Direito Administrativo",
            E: "Raciocínio Lógico"
        })]
    };
}

function loadState() {
    const savedV2 = localStorage.getItem(STORAGE_KEY_V2);
    if (savedV2) {
        try {
            const parsed = JSON.parse(savedV2);
            if (parsed && Array.isArray(parsed.profiles) && parsed.profiles.length > 0) {
                rootState = parsed;
                return;
            }
        } catch (e) {
            console.error("Erro ao ler dados v2:", e);
        }
    }

    // Migração automática caso exista dado salvo na versão anterior (v1)
    const legacyV1 = localStorage.getItem(LEGACY_STORAGE_KEY_V1);
    if (legacyV1) {
        try {
            const parsedV1 = JSON.parse(legacyV1);
            if (parsedV1 && Array.isArray(parsedV1.cycles)) {
                rootState = {
                    activeProfileId: "profile_1",
                    profiles: [
                        createProfileObject("profile_1", "Paulo", parsedV1),
                        createProfileObject("profile_2", "Esposa")
                    ]
                };
                saveState();
                return;
            }
        } catch (e) {
            console.error("Erro na migração v1 -> v2:", e);
        }
    }

    // Inicialização limpa com 2 perfis prontos para uso individualizado
    rootState = {
        activeProfileId: "profile_1",
        profiles: [
            createProfileObject("profile_1", "Paulo"),
            createProfileObject("profile_2", "Esposa")
        ]
    };
    saveState();
}

function saveState() {
    localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(rootState));
}

function getActiveProfile() {
    return rootState.profiles.find(p => p.id === rootState.activeProfileId) || rootState.profiles[0];
}

function getActiveCycle() {
    const profile = getActiveProfile();
    return profile.cycles.find(c => c.id === profile.activeCycleId) || profile.cycles[0];
}

function getAllStudiedBlocks() {
    const profile = getActiveProfile();
    const studied = [];
    profile.cycles.forEach(cycle => {
        cycle.blocks.forEach(block => {
            if (block.status === "DONE" && block.studyData) {
                studied.push({
                    cycleId: cycle.id,
                    cycleName: cycle.name,
                    disciplineName: cycle.disciplines[block.letter],
                    block: block
                });
            }
        });
    });
    return studied;
}

function getAllFlattenedRevisions() {
    const profile = getActiveProfile();
    const items = [];
    profile.cycles.forEach(cycle => {
        cycle.blocks.forEach(block => {
            if (block.status === "DONE" && block.studyData && Array.isArray(block.revisions)) {
                block.revisions.forEach((rev, revIndex) => {
                    items.push({
                        cycleId: cycle.id,
                        cycleName: cycle.name,
                        blockOrder: block.order,
                        blockCode: block.code,
                        letter: block.letter,
                        disciplineName: cycle.disciplines[block.letter],
                        studyData: block.studyData,
                        revIndex: revIndex,
                        rev: rev
                    });
                });
            }
        });
    });
    return items.sort((a, b) => a.rev.dateISO.localeCompare(b.rev.dateISO));
}

// --- INICIALIZAÇÃO DA UI ---
document.addEventListener("DOMContentLoaded", () => {
    loadState();

    // Seletor de Perfis
    const profileSelect = document.getElementById("profile-select");
    const btnNewProfile = document.getElementById("btn-new-profile");
    const btnRenameProfile = document.getElementById("btn-rename-profile");

    // Navegação por Abas
    const navTabs = document.querySelectorAll(".nav-tab");
    const tabPanels = document.querySelectorAll(".tab-panel");

    navTabs.forEach(tab => {
        tab.addEventListener("click", () => {
            navTabs.forEach(t => t.classList.remove("active"));
            tabPanels.forEach(p => p.style.display = "none");

            tab.classList.add("active");
            const targetId = tab.getAttribute("data-tab");
            document.getElementById(targetId).style.display = "block";
            renderAll();
        });
    });

    // Elementos Aba 1
    const cycleSelect = document.getElementById("cycle-select");
    const btnNewCycle = document.getElementById("btn-new-cycle");
    const btnBannerNewCycle = document.getElementById("btn-banner-new-cycle");
    const disciplinesForm = document.getElementById("disciplines-form");
    const filterCode = document.getElementById("filter-code");
    const filterStatus = document.getElementById("filter-status");
    const btnExport = document.getElementById("btn-export");
    const inputImport = document.getElementById("input-import");

    // Elementos Modal 1 (Estudo)
    const studyModal = document.getElementById("study-modal");
    const studyForm = document.getElementById("study-form");
    const btnCloseModal = document.getElementById("btn-close-modal");
    const btnCancelModal = document.getElementById("btn-cancel-modal");
    const btnResetBlock = document.getElementById("btn-reset-block");
    const cogComplexity = document.getElementById("cog-complexity");
    const cogDensity = document.getElementById("cog-density");
    const cogLoad = document.getElementById("cog-load");
    const studyDateInput = document.getElementById("study-date");

    // Elementos Aba 2 (Revisões & Calendário)
    const revFilterPeriod = document.getElementById("rev-filter-period");
    const revFilterCycle = document.getElementById("rev-filter-cycle");
    const btnCalPrev = document.getElementById("btn-cal-prev");
    const btnCalNext = document.getElementById("btn-cal-next");
    const btnCalToday = document.getElementById("btn-cal-today");

    // Elementos Aba 3 (Estatísticas & Histórico)
    const histSearch = document.getElementById("hist-search");
    const histFilterDiff = document.getElementById("hist-filter-diff");
    const btnExportCsv = document.getElementById("btn-export-csv");

    // Elementos Modal 2 (Baixa de Revisão)
    const revisionModal = document.getElementById("revision-modal");
    const btnCloseRevModal = document.getElementById("btn-close-rev-modal");
    const btnCancelRevModal = document.getElementById("btn-cancel-rev-modal");
    const btnConfirmRev = document.getElementById("btn-confirm-rev");
    const btnReopenRev = document.getElementById("btn-reopen-rev");

    // --- RENDERIZAÇÃO DE PERFIS ---
    function renderProfileSelector() {
        profileSelect.innerHTML = "";
        rootState.profiles.forEach(p => {
            const opt = document.createElement("option");
            opt.value = p.id;
            opt.textContent = p.name;
            if (p.id === rootState.activeProfileId) opt.selected = true;
            profileSelect.appendChild(opt);
        });

        const activeProf = getActiveProfile();
        document.getElementById("header-profile-name").textContent = activeProf.name;
    }

    profileSelect.addEventListener("change", (e) => {
        rootState.activeProfileId = e.target.value;
        saveState();
        renderAll();
    });

    btnNewProfile.addEventListener("click", () => {
        const name = prompt("Nome do novo estudante / perfil:");
        if (!name || !name.trim()) return;

        const newId = "profile_" + Date.now();
        rootState.profiles.push(createProfileObject(newId, name.trim()));
        rootState.activeProfileId = newId;
        saveState();
        renderAll();
    });

    btnRenameProfile.addEventListener("click", () => {
        const activeProf = getActiveProfile();
        const newName = prompt("Novo nome para este perfil:", activeProf.name);
        if (!newName || !newName.trim()) return;

        activeProf.name = newName.trim();
        saveState();
        renderAll();
    });

    // --- RENDERIZAÇÃO ABA 1 ---
    function renderCycleSelector() {
        const profile = getActiveProfile();
        cycleSelect.innerHTML = "";
        revFilterCycle.innerHTML = `<option value="ALL">Todos os Ciclos</option>`;

        profile.cycles.forEach(cycle => {
            const doneCount = cycle.blocks.filter(b => b.status === "DONE").length;

            const opt = document.createElement("option");
            opt.value = cycle.id;
            opt.textContent = `${cycle.name} (${doneCount}/121 concluídos)`;
            if (cycle.id === profile.activeCycleId) opt.selected = true;
            cycleSelect.appendChild(opt);

            const optRev = document.createElement("option");
            optRev.value = cycle.id;
            optRev.textContent = cycle.name;
            revFilterCycle.appendChild(optRev);
        });
    }

    function renderDisciplinesForm() {
        const cycle = getActiveCycle();
        document.getElementById("disc-A").value = cycle.disciplines.A;
        document.getElementById("disc-B").value = cycle.disciplines.B;
        document.getElementById("disc-C").value = cycle.disciplines.C;
        document.getElementById("disc-E").value = cycle.disciplines.E;
    }

    function renderSequenceGrid() {
        const cycle = getActiveCycle();
        const codeFilter = filterCode.value;
        const statusFilter = filterStatus.value;

        const doneCount = cycle.blocks.filter(b => b.status === "DONE").length;
        const percent = ((doneCount / 121) * 100).toFixed(1);

        document.getElementById("progress-text").textContent = `${doneCount}/121 (${percent}%)`;
        document.getElementById("progress-bar-fill").style.width = `${percent}%`;

        const banner = document.getElementById("cycle-complete-banner");
        banner.style.display = doneCount === 121 ? "flex" : "none";

        const nextBlock = cycle.blocks.find(b => b.status === "PENDING");
        const nextHighlight = document.getElementById("next-block-highlight");

        if (nextBlock) {
            const discName = cycle.disciplines[nextBlock.letter];
            nextHighlight.innerHTML = `
                <div>
                    <span style="font-size: 0.82rem; color: #475569; display: block;">PRÓXIMO BLOCO NA SEQUÊNCIA (#${nextBlock.order} de 121):</span>
                    <strong style="font-size: 1.1rem; color: #0f172a;">${nextBlock.code} — ${discName}</strong>
                </div>
                <button type="button" id="btn-open-next" class="btn btn-primary btn-sm">
                    Registrar Estudo de ${nextBlock.code}
                </button>
            `;
            document.getElementById("btn-open-next").addEventListener("click", () => {
                openStudyModal(nextBlock.order, cycle.id);
            });
        } else {
            nextHighlight.innerHTML = `<strong>Todos os 121 blocos deste ciclo foram concluídos!</strong>`;
        }

        const gridEl = document.getElementById("sequence-grid");
        gridEl.innerHTML = "";

        const filteredBlocks = cycle.blocks.filter(block => {
            const matchCode = codeFilter === "ALL" || block.letter === codeFilter;
            const matchStatus = statusFilter === "ALL" || block.status === statusFilter;
            return matchCode && matchStatus;
        });

        filteredBlocks.forEach(block => {
            const isNext = nextBlock && block.order === nextBlock.order;
            const isDone = block.status === "DONE";
            const discName = cycle.disciplines[block.letter];

            const card = document.createElement("div");
            card.className = `seq-item code-${block.letter} ${isDone ? "is-done" : ""} ${isNext ? "is-next" : ""}`;
            card.title = `Clique para registrar ou editar ${block.code} (${discName})`;

            let topicHtml = "";
            let diffBadgeHtml = "";
            let statusLabel = `<span class="seq-status status-pending">○ Pendente</span>`;

            if (isDone && block.studyData) {
                const doneRevs = block.revisions.filter(r => r.completed).length;
                topicHtml = `<div class="seq-topic-preview" title="${block.studyData.topic}">${block.studyData.topic}</div>`;
                diffBadgeHtml = `<span class="diff-pill ${block.studyData.bgClass}">${block.studyData.shortCode} (D=${block.studyData.D})</span>`;
                statusLabel = `<span class="seq-status status-done">✓ ${doneRevs}/${block.revisions.length} rev.</span>`;
            } else if (isNext) {
                statusLabel = `<span class="seq-status status-next">▶ Próximo</span>`;
            }

            card.innerHTML = `
                <div class="seq-header">
                    <span class="seq-code">${block.code}</span>
                    <span class="seq-order">#${block.order}</span>
                </div>
                <div class="seq-disc-name">${discName}</div>
                ${topicHtml}
                <div class="seq-footer-info">
                    ${statusLabel}
                    ${diffBadgeHtml}
                </div>
            `;

            card.addEventListener("click", () => openStudyModal(block.order, cycle.id));
            gridEl.appendChild(card);
        });
    }

    // --- RENDERIZAÇÃO ABA 2 (AGENDA & CALENDÁRIO) ---
    function renderRevisionsDashboard() {
        const allRevs = getAllFlattenedRevisions();

        let overdueCount = 0;
        let todayCount = 0;
        let weekCount = 0;
        let doneCount = 0;

        allRevs.forEach(item => {
            if (item.rev.completed) {
                doneCount++;
            } else {
                const diff = diffDaysFromToday(item.rev.dateISO);
                if (diff < 0) overdueCount++;
                else if (diff === 0) todayCount++;
                if (diff >= 0 && diff <= 7) weekCount++;
            }
        });

        document.getElementById("kpi-overdue-val").textContent = overdueCount;
        document.getElementById("kpi-today-val").textContent = todayCount;
        document.getElementById("kpi-week-val").textContent = weekCount;
        document.getElementById("kpi-done-val").textContent = doneCount;

        const totalDue = overdueCount + todayCount;
        const navBadge = document.getElementById("nav-due-badge");
        if (totalDue > 0) {
            navBadge.textContent = totalDue;
            navBadge.style.display = "inline-block";
        } else {
            navBadge.style.display = "none";
        }

        const periodFilter = revFilterPeriod.value;
        const cycleFilter = revFilterCycle.value;

        const filtered = allRevs.filter(item => {
            if (cycleFilter !== "ALL" && String(item.cycleId) !== cycleFilter) return false;

            const diff = diffDaysFromToday(item.rev.dateISO);
            if (periodFilter === "DONE") return item.rev.completed;
            if (item.rev.completed) return false;

            if (periodFilter === "DUE_ALL") return diff <= 0;
            if (periodFilter === "TODAY") return diff === 0;
            if (periodFilter === "OVERDUE") return diff < 0;
            if (periodFilter === "WEEK") return diff >= 0 && diff <= 7;
            return true;
        });

        const listContainer = document.getElementById("revisions-list-container");
        listContainer.innerHTML = "";

        if (filtered.length === 0) {
            listContainer.innerHTML = `<div class="empty-state">Nenhuma revisão encontrada para este filtro.</div>`;
            return;
        }

        filtered.forEach(item => {
            const diff = diffDaysFromToday(item.rev.dateISO);
            const isOverdue = !item.rev.completed && diff < 0;
            const isToday = !item.rev.completed && diff === 0;

            const card = document.createElement("div");
            card.className = `rev-row-card ${item.rev.completed ? "is-completed" : isOverdue ? "is-overdue" : isToday ? "is-today" : ""}`;

            let dateBadgeText = formatDateBR(item.rev.dateISO);
            let dateBadgeClass = "rev-date-tag";

            if (item.rev.completed) {
                dateBadgeText += ` • Concluída (${item.rev.method || "QUESTÕES"})`;
            } else if (isOverdue) {
                dateBadgeText += ` • Atrasada (${Math.abs(diff)}d)`;
                dateBadgeClass += " overdue";
            } else if (isToday) {
                dateBadgeText += " • HOJE";
                dateBadgeClass += " today";
            } else {
                dateBadgeText += ` • Em ${diff}d`;
            }

            const linkBtn = item.studyData.link && item.studyData.link.startsWith("http")
                ? `<a href="${item.studyData.link}" target="_blank" rel="noopener" class="btn btn-light btn-sm">Abrir Material ↗</a>`
                : "";

            card.innerHTML = `
                <div class="rev-row-main">
                    <div class="rev-row-tags">
                        <span class="disc-badge badge-${item.letter}">${item.cycleName} • ${item.blockCode}</span>
                        <span class="diff-pill ${item.studyData.bgClass}">${item.rev.label} • ${item.studyData.shortCode} (D=${item.studyData.D})</span>
                        <span class="${dateBadgeClass}">${dateBadgeText}</span>
                    </div>
                    <div class="rev-row-title">${item.disciplineName}: ${item.studyData.topic}</div>
                    <div class="rev-row-meta">
                        Estudado em ${formatDateBR(item.studyData.studyDate)}
                        ${item.studyData.lesson ? ` • ${item.studyData.lesson}` : ""}
                        ${item.studyData.source ? ` • Fonte: ${item.studyData.source}` : ""}
                        ${item.studyData.link && !item.studyData.link.startsWith("http") ? ` • Material: ${item.studyData.link}` : ""}
                    </div>
                </div>
                <div class="rev-row-actions">
                    ${linkBtn}
                    <button type="button" class="btn ${item.rev.completed ? "btn-light" : "btn-success"} btn-sm btn-action-rev">
                        ${item.rev.completed ? "Detalhes / Editar" : "✓ Concluir Revisão"}
                    </button>
                </div>
            `;

            card.querySelector(".btn-action-rev").addEventListener("click", () => {
                openRevisionModal(item.cycleId, item.blockOrder, item.revIndex);
            });

            listContainer.appendChild(card);
        });
    }

    function renderMonthlyCalendar() {
        const year = calendarViewDate.getFullYear();
        const month = calendarViewDate.getMonth();

        const monthName = calendarViewDate.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
        document.getElementById("cal-month-title").textContent = monthName;

        const firstDayOfMonth = new Date(year, month, 1);
        const startWeekday = firstDayOfMonth.getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();

        const allRevs = getAllFlattenedRevisions();
        const revsByDate = {};
        allRevs.forEach(item => {
            if (!revsByDate[item.rev.dateISO]) revsByDate[item.rev.dateISO] = [];
            revsByDate[item.rev.dateISO].push(item);
        });

        const calGrid = document.getElementById("calendar-grid");
        calGrid.innerHTML = "";

        const todayISO = getTodayISO();
        const totalCells = Math.ceil((startWeekday + daysInMonth) / 7) * 7;

        for (let i = 0; i < totalCells; i++) {
            const cellDate = new Date(year, month, 1 - startWeekday + i);
            const cYear = cellDate.getFullYear();
            const cMonth = String(cellDate.getMonth() + 1).padStart(2, "0");
            const cDay = String(cellDate.getDate()).padStart(2, "0");
            const cellISO = `${cYear}-${cMonth}-${cDay}`;

            const isCurrentMonth = cellDate.getMonth() === month;
            const isToday = cellISO === todayISO;

            const dayEl = document.createElement("div");
            dayEl.className = `cal-day ${!isCurrentMonth ? "other-month" : ""} ${isToday ? "is-today" : ""}`;

            dayEl.innerHTML = `
                <div class="cal-day-number">
                    <span>${cellDate.getDate()}</span>
                    ${isToday ? `<span class="cal-today-pill">Hoje</span>` : ""}
                </div>
            `;

            const dayRevs = revsByDate[cellISO] || [];
            dayRevs.forEach(item => {
                const pill = document.createElement("div");
                pill.className = `cal-rev-pill ${item.studyData.bgClass} ${item.rev.completed ? "is-done" : ""}`;
                pill.title = `${item.cycleName} | ${item.blockCode} (${item.rev.label}) - ${item.disciplineName}: ${item.studyData.topic}`;
                pill.textContent = `${item.rev.completed ? "✓ " : ""}${item.blockCode} (${item.rev.label}) • ${item.studyData.topic}`;

                pill.addEventListener("click", () => {
                    openRevisionModal(item.cycleId, item.blockOrder, item.revIndex);
                });

                dayEl.appendChild(pill);
            });

            calGrid.appendChild(dayEl);
        }
    }

    // --- RENDERIZAÇÃO ABA 3 (ESTATÍSTICAS & HISTÓRICO) ---
    function renderAnalyticsAndHistory() {
        const studiedList = getAllStudiedBlocks();
        const allRevs = getAllFlattenedRevisions();

        document.getElementById("stat-total-studied").textContent = studiedList.length;

        const completedRevs = allRevs.filter(r => r.rev.completed);
        const revRate = allRevs.length > 0 ? Math.round((completedRevs.length / allRevs.length) * 100) : 0;
        document.getElementById("stat-rev-rate").textContent = `${revRate}% (${completedRevs.length}/${allRevs.length})`;

        if (studiedList.length > 0) {
            const sumD = studiedList.reduce((acc, item) => acc + item.block.studyData.D, 0);
            document.getElementById("stat-avg-d").textContent = (sumD / studiedList.length).toFixed(1);
        } else {
            document.getElementById("stat-avg-d").textContent = "-";
        }

        const criticalCount = studiedList.filter(item => ["MD", "D"].includes(item.block.studyData.shortCode)).length;
        document.getElementById("stat-critical-count").textContent = criticalCount;

        // Desempenho por Disciplina no Ciclo Ativo
        const activeCycle = getActiveCycle();
        const discContainer = document.getElementById("analytics-disciplines-list");
        discContainer.innerHTML = "";

        const codeConfigs = [
            { letter: "A", total: 41, color: "var(--color-A)" },
            { letter: "B", total: 34, color: "var(--color-B)" },
            { letter: "C", total: 27, color: "var(--color-C)" },
            { letter: "E", total: 19, color: "var(--color-E)" }
        ];

        codeConfigs.forEach(cfg => {
            const blocks = activeCycle.blocks.filter(b => b.letter === cfg.letter);
            const doneBlocks = blocks.filter(b => b.status === "DONE" && b.studyData);
            const pct = ((doneBlocks.length / cfg.total) * 100).toFixed(1);

            const avgD = doneBlocks.length > 0
                ? (doneBlocks.reduce((s, b) => s + b.studyData.D, 0) / doneBlocks.length).toFixed(1)
                : "-";
            const crit = doneBlocks.filter(b => ["MD", "D"].includes(b.studyData.shortCode)).length;

            const itemEl = document.createElement("div");
            itemEl.className = "bar-stat-item";
            itemEl.innerHTML = `
                <div class="bar-stat-header">
                    <strong>[${cfg.letter}] ${activeCycle.disciplines[cfg.letter]}</strong>
                    <span>${doneBlocks.length}/${cfg.total} (${pct}%) • D médio: <strong>${avgD}</strong> • Críticos: <strong>${crit}</strong></span>
                </div>
                <div class="bar-track">
                    <div class="bar-fill" style="width: ${pct}%; background-color: ${cfg.color};"></div>
                </div>
            `;
            discContainer.appendChild(itemEl);
        });

        // Modalidades de Revisão & Distribuição Cognitiva
        const methodsBox = document.getElementById("analytics-methods-box");
        const methodSpecs = [
            { key: "QUESTÕES",   label: "🎯 Questões de Banca",      color: "#059669" },
            { key: "EXERCÍCIOS", label: "✍️ Exercícios de Fixação",  color: "#2563eb" },
            { key: "FLASHCARDS", label: "🧠 Flashcards / Recordação", color: "#7c3aed" },
            { key: "RESUMO",     label: "📄 Resumo / Mapa Mental",    color: "#d97706" },
            { key: "REESTUDO",   label: "📖 Releitura / Reestudo",    color: "#dc2626" }
        ];

        const legacyMap = {
            "[ V ]": "QUESTÕES",
            "( V )": "EXERCÍCIOS",
            "( L )": "RESUMO"
        };

        const totalComp = Math.max(1, completedRevs.length);
        const barsHtml = methodSpecs.map(m => {
            const count = completedRevs.filter(r => {
                const normalized = legacyMap[r.rev.method] || r.rev.method;
                return normalized === m.key;
            }).length;
            const pct = completedRevs.length ? Math.round((count / totalComp) * 100) : 0;
            return `
                <div class="bar-stat-item">
                    <div class="bar-stat-header">
                        <span><strong>${m.label}</strong></span>
                        <span>${count} (${pct}%)</span>
                    </div>
                    <div class="bar-track"><div class="bar-fill" style="width: ${pct}%; background-color: ${m.color};"></div></div>
                </div>
            `;
        }).join("");

        const diffCounts = { MD: 0, D: 0, M: 0, F: 0 };
        studiedList.forEach(item => {
            const sc = item.block.studyData.shortCode;
            if (diffCounts[sc] !== undefined) diffCounts[sc]++;
        });

        methodsBox.innerHTML = `
            ${barsHtml}
            <div style="margin-top: 8px; padding-top: 12px; border-top: 1px solid var(--border-color); display: flex; gap: 8px; flex-wrap: wrap;">
                <span class="diff-pill bg-md">Muito Difícil (MD): ${diffCounts.MD}</span>
                <span class="diff-pill bg-d">Difícil (D): ${diffCounts.D}</span>
                <span class="diff-pill bg-m">Moderado (M): ${diffCounts.M}</span>
                <span class="diff-pill bg-f">Fácil (F): ${diffCounts.F}</span>
            </div>
        `;

        // Tabela Consolidada (Plano de Assuntos)
        const query = histSearch.value.trim().toLowerCase();
        const diffFilter = histFilterDiff.value;

        const filteredStudied = studiedList.filter(item => {
            const sd = item.block.studyData;
            if (diffFilter !== "ALL" && sd.shortCode !== diffFilter) return false;
            if (!query) return true;

            const haystack = `${item.cycleName} ${item.block.code} ${item.disciplineName} ${sd.topic} ${sd.lesson || ""} ${sd.source || ""} ${sd.exam || ""}`.toLowerCase();
            return haystack.includes(query);
        });

        const tbody = document.getElementById("history-table-body");
        tbody.innerHTML = "";

        if (filteredStudied.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; padding: 24px; color: var(--text-muted);">Nenhum assunto registrado para os filtros selecionados.</td></tr>`;
            return;
        }

        filteredStudied.forEach(item => {
            const b = item.block;
            const sd = b.studyData;
            const doneRevs = b.revisions.filter(r => r.completed).length;

            const tr = document.createElement("tr");
            tr.title = "Clique para abrir ou editar este registro";
            tr.innerHTML = `
                <td><span class="disc-badge badge-${b.letter}">${item.cycleName} • ${b.code}</span></td>
                <td>${item.disciplineName}</td>
                <td>
                    <strong>${sd.topic}</strong>
                    ${sd.link && sd.link.startsWith("http") ? ` <a href="${sd.link}" target="_blank" rel="noopener" onclick="event.stopPropagation()" title="Abrir material" style="text-decoration:none;">↗</a>` : ""}
                    ${sd.lesson ? `<div style="font-size: 0.78rem; color: var(--text-muted);">${sd.lesson}</div>` : ""}
                </td>
                <td>${formatDateBR(sd.studyDate)}</td>
                <td><span class="diff-pill ${sd.bgClass}">${sd.shortCode} (D=${sd.D})</span></td>
                <td><strong>${doneRevs}/${b.revisions.length}</strong> concluídas</td>
                <td>
                    ${sd.source || "-"}
                    ${sd.exam ? `<div style="font-size: 0.78rem; color: var(--text-muted);">${sd.exam}</div>` : ""}
                </td>
            `;

            tr.addEventListener("click", () => openStudyModal(b.order, item.cycleId));
            tbody.appendChild(tr);
        });
    }

    // Exportação CSV (Excel) do Perfil Ativo
    btnExportCsv.addEventListener("click", () => {
        const profile = getActiveProfile();
        const studiedList = getAllStudiedBlocks();
        if (studiedList.length === 0) {
            alert("Ainda não há assuntos estudados neste perfil para exportar.");
            return;
        }

        const headers = [
            "Estudante", "Ciclo", "Ordem", "Cod_Disc", "Disciplina", "Assunto", "Aula_Topico",
            "Data_Estudo", "C", "K", "L", "Dificuldade_D", "Nivel", "E_Factor",
            "Revisoes_Programadas", "Revisoes_Concluidas", "Fonte", "Concurso", "Link"
        ];

        const escapeCsv = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;

        const rows = studiedList.map(item => {
            const b = item.block;
            const sd = b.studyData;
            const progDates = b.revisions.map(r => `${r.label}:${formatDateBR(r.dateISO)}`).join(" | ");
            const doneCount = `${b.revisions.filter(r => r.completed).length}/${b.revisions.length}`;

            return [
                profile.name, item.cycleName, b.order, b.code, item.disciplineName, sd.topic, sd.lesson,
                formatDateBR(sd.studyDate), sd.C, sd.K, sd.L, sd.D, sd.classification, sd.eFactor,
                progDates, doneCount, sd.source, sd.exam, sd.link
            ].map(escapeCsv).join(";");
        });

        const safeName = profile.name.replace(/[^a-zA-Z0-9_-]/g, "_");
        const csvContent = "\uFEFF" + [headers.join(";"), ...rows].join("\n");
        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `plano_assuntos_${safeName}_${getTodayISO()}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    });

    // --- MODAL 1: ESTUDO & CALCULADORA ---
    function updateCognitivePreview() {
        const C = parseInt(cogComplexity.value, 10);
        const K = parseInt(cogDensity.value, 10);
        const L = parseInt(cogLoad.value, 10);
        const dateISO = studyDateInput.value || getTodayISO();

        const previewBox = document.getElementById("cog-preview");

        if (!C || !K || !L) {
            previewBox.style.display = "none";
            return;
        }

        const calc = calculateCognitiveSchedule(C, K, L, dateISO);

        previewBox.classList.remove("bg-md", "bg-d", "bg-m", "bg-f");
        previewBox.classList.add(calc.bgClass);
        previewBox.style.display = "block";

        document.getElementById("prev-d").textContent = calc.D;
        document.getElementById("prev-level").textContent = `${calc.classification} (${calc.shortCode})`;
        document.getElementById("prev-efactor").textContent = calc.eFactor.toFixed(2);

        const listEl = document.getElementById("prev-revisions");
        let html = "";

        if (calc.highMasteryOmitted) {
            html += `<li style="background-color: #e9ecef; border-left-color: #6c757d; color: #495057;"><em>Revisão de 1 dia omitida (Alto Domínio Detectado).</em></li>`;
        }

        calc.schedule.forEach(rev => {
            const borderStyle = rev.deepReinforcement ? `style="border-left-color: #dc3545;"` : "";
            html += `<li ${borderStyle}><strong>${rev.label} (${formatDateBR(rev.dateISO)}):</strong> ${rev.note}</li>`;
        });

        listEl.innerHTML = html;
    }

    function openStudyModal(order, cycleId = getActiveProfile().activeCycleId) {
        const profile = getActiveProfile();
        const cycle = profile.cycles.find(c => c.id === cycleId) || getActiveCycle();
        const block = cycle.blocks.find(b => b.order === order);
        if (!block) return;

        currentEditingTarget = { cycleId: cycle.id, order };
        const discName = cycle.disciplines[block.letter];

        const badge = document.getElementById("modal-badge");
        badge.className = `disc-badge badge-${block.letter}`;
        badge.textContent = `${profile.name} • ${cycle.name} • Bloco #${block.order} de 121 • Código ${block.letter}`;

        document.getElementById("modal-title").textContent = `${block.code} — ${discName}`;

        if (block.studyData) {
            document.getElementById("study-topic").value = block.studyData.topic || "";
            document.getElementById("study-lesson").value = block.studyData.lesson || "";
            document.getElementById("study-date").value = block.studyData.studyDate || getTodayISO();
            document.getElementById("study-source").value = block.studyData.source || "";
            document.getElementById("study-exam").value = block.studyData.exam || "";
            document.getElementById("study-link").value = block.studyData.link || "";

            cogComplexity.value = block.studyData.C || "";
            cogDensity.value = block.studyData.K || "";
            cogLoad.value = block.studyData.L || "";

            btnResetBlock.style.display = "inline-flex";
        } else {
            studyForm.reset();
            document.getElementById("study-date").value = getTodayISO();
            btnResetBlock.style.display = "none";
        }

        updateCognitivePreview();
        studyModal.style.display = "flex";
    }

    function closeStudyModal() {
        studyModal.style.display = "none";
        currentEditingTarget = null;
    }

    [cogComplexity, cogDensity, cogLoad, studyDateInput].forEach(el => {
        el.addEventListener("change", updateCognitivePreview);
    });

    studyForm.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!currentEditingTarget) return;

        const profile = getActiveProfile();
        const cycle = profile.cycles.find(c => c.id === currentEditingTarget.cycleId);
        const block = cycle?.blocks.find(b => b.order === currentEditingTarget.order);
        if (!block) return;

        const topic = document.getElementById("study-topic").value.trim();
        const lesson = document.getElementById("study-lesson").value.trim();
        const studyDate = document.getElementById("study-date").value;
        const source = document.getElementById("study-source").value.trim();
        const exam = document.getElementById("study-exam").value.trim();
        const link = document.getElementById("study-link").value.trim();

        const C = parseInt(cogComplexity.value, 10);
        const K = parseInt(cogDensity.value, 10);
        const L = parseInt(cogLoad.value, 10);

        const calc = calculateCognitiveSchedule(C, K, L, studyDate);

        const oldRevs = block.revisions || [];
        const mergedRevisions = calc.schedule.map(newRev => {
            const existing = oldRevs.find(r => r.label === newRev.label && r.dateISO === newRev.dateISO);
            return existing ? { ...newRev, completed: existing.completed, method: existing.method, completedDate: existing.completedDate } : newRev;
        });

        block.status = "DONE";
        block.studyData = {
            topic, lesson, studyDate, source, exam, link,
            C: calc.C, K: calc.K, L: calc.L, D: calc.D,
            eFactor: calc.eFactor,
            classification: calc.classification,
            shortCode: calc.shortCode,
            bgClass: calc.bgClass
        };
        block.revisions = mergedRevisions;

        saveState();
        closeStudyModal();
        renderAll();
    });

    btnResetBlock.addEventListener("click", () => {
        if (!currentEditingTarget) return;
        if (!confirm("Deseja apagar os dados deste bloco e retorná-lo para Pendente?")) return;

        const profile = getActiveProfile();
        const cycle = profile.cycles.find(c => c.id === currentEditingTarget.cycleId);
        const block = cycle?.blocks.find(b => b.order === currentEditingTarget.order);
        if (block) {
            block.status = "PENDING";
            block.studyData = null;
            block.revisions = [];
            saveState();
        }
        closeStudyModal();
        renderAll();
    });

    btnCloseModal.addEventListener("click", closeStudyModal);
    btnCancelModal.addEventListener("click", closeStudyModal);
    studyModal.addEventListener("click", (e) => {
        if (e.target === studyModal) closeStudyModal();
    });

    // --- MODAL 2: BAIXA DE REVISÃO ---
    function openRevisionModal(cycleId, blockOrder, revIndex) {
        const profile = getActiveProfile();
        const cycle = profile.cycles.find(c => c.id === cycleId);
        if (!cycle) return;
        const block = cycle.blocks.find(b => b.order === blockOrder);
        if (!block || !block.revisions[revIndex]) return;

        currentRevTarget = { cycleId, blockOrder, revIndex };
        const rev = block.revisions[revIndex];
        const discName = cycle.disciplines[block.letter];

        const badge = document.getElementById("rev-modal-badge");
        badge.className = `disc-badge badge-${block.letter}`;
        badge.textContent = `${profile.name} • ${cycle.name} • ${block.code} • Revisão ${rev.label}`;

        document.getElementById("rev-modal-title").textContent = block.studyData.topic;

        document.getElementById("rev-modal-details").innerHTML = `
            <div><strong>Disciplina:</strong> ${discName}</div>
            <div><strong>Data Programada:</strong> ${formatDateBR(rev.dateISO)} (${rev.note})</div>
            <div><strong>Dificuldade:</strong> ${block.studyData.classification} (D=${block.studyData.D} • E-Factor=${block.studyData.eFactor})</div>
            ${block.studyData.lesson ? `<div><strong>Aula/Tópico:</strong> ${block.studyData.lesson}</div>` : ""}
            ${block.studyData.link ? `<div><strong>Material:</strong> ${block.studyData.link}</div>` : ""}
        `;

        document.getElementById("rev-method-select").value = rev.method || "QUESTÕES";
        document.getElementById("rev-done-date").value = rev.completedDate || getTodayISO();
        btnReopenRev.style.display = rev.completed ? "inline-flex" : "none";

        revisionModal.style.display = "flex";
    }

    function closeRevisionModal() {
        revisionModal.style.display = "none";
        currentRevTarget = null;
    }

    btnConfirmRev.addEventListener("click", () => {
        if (!currentRevTarget) return;
        const profile = getActiveProfile();
        const { cycleId, blockOrder, revIndex } = currentRevTarget;
        const cycle = profile.cycles.find(c => c.id === cycleId);
        const block = cycle?.blocks.find(b => b.order === blockOrder);
        const rev = block?.revisions[revIndex];

        if (rev) {
            rev.completed = true;
            rev.method = document.getElementById("rev-method-select").value;
            rev.completedDate = document.getElementById("rev-done-date").value || getTodayISO();
            saveState();
        }

        closeRevisionModal();
        renderAll();
    });

    btnReopenRev.addEventListener("click", () => {
        if (!currentRevTarget) return;
        const profile = getActiveProfile();
        const { cycleId, blockOrder, revIndex } = currentRevTarget;
        const cycle = profile.cycles.find(c => c.id === cycleId);
        const block = cycle?.blocks.find(b => b.order === blockOrder);
        const rev = block?.revisions[revIndex];

        if (rev) {
            rev.completed = false;
            delete rev.method;
            delete rev.completedDate;
            saveState();
        }

        closeRevisionModal();
        renderAll();
    });

    btnCloseRevModal.addEventListener("click", closeRevisionModal);
    btnCancelRevModal.addEventListener("click", closeRevisionModal);
    revisionModal.addEventListener("click", (e) => {
        if (e.target === revisionModal) closeRevisionModal();
    });

    document.querySelectorAll(".kpi-card[data-rev-filter]").forEach(card => {
        card.addEventListener("click", () => {
            const filterVal = card.getAttribute("data-rev-filter");
            if (filterVal) {
                revFilterPeriod.value = filterVal;
                renderRevisionsDashboard();
            }
        });
    });

    revFilterPeriod.addEventListener("change", renderRevisionsDashboard);
    revFilterCycle.addEventListener("change", renderRevisionsDashboard);

    btnCalPrev.addEventListener("click", () => {
        calendarViewDate.setMonth(calendarViewDate.getMonth() - 1);
        renderMonthlyCalendar();
    });

    btnCalNext.addEventListener("click", () => {
        calendarViewDate.setMonth(calendarViewDate.getMonth() + 1);
        renderMonthlyCalendar();
    });

    btnCalToday.addEventListener("click", () => {
        calendarViewDate = new Date();
        renderMonthlyCalendar();
    });

    histSearch.addEventListener("input", renderAnalyticsAndHistory);
    histFilterDiff.addEventListener("change", renderAnalyticsAndHistory);

    // --- CONTROLE DE CICLOS ---
    function createNewCycle() {
        const profile = getActiveProfile();
        const currentCycle = getActiveCycle();
        const nextId = Math.max(...profile.cycles.map(c => c.id)) + 1;

        const confirmNew = confirm(
            `Deseja iniciar o Ciclo ${nextId} para ${profile.name}?\n\nAs disciplinas atuais serão copiadas como base e você poderá alterá-las livremente para o novo ciclo, mantendo o histórico e as revisões do ${currentCycle.name}.`
        );

        if (!confirmNew) return;

        const newCycle = createCycleObject(nextId, currentCycle.disciplines);
        profile.cycles.push(newCycle);
        profile.activeCycleId = nextId;
        saveState();
        renderAll();
    }

    function renderAll() {
        renderProfileSelector();
        renderCycleSelector();
        renderDisciplinesForm();
        renderSequenceGrid();
        renderRevisionsDashboard();
        renderMonthlyCalendar();
        renderAnalyticsAndHistory();
    }

    cycleSelect.addEventListener("change", (e) => {
        const profile = getActiveProfile();
        profile.activeCycleId = parseInt(e.target.value, 10);
        saveState();
        renderAll();
    });

    btnNewCycle.addEventListener("click", createNewCycle);
    btnBannerNewCycle.addEventListener("click", createNewCycle);

    disciplinesForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const cycle = getActiveCycle();
        cycle.disciplines.A = document.getElementById("disc-A").value.trim();
        cycle.disciplines.B = document.getElementById("disc-B").value.trim();
        cycle.disciplines.C = document.getElementById("disc-C").value.trim();
        cycle.disciplines.E = document.getElementById("disc-E").value.trim();

        saveState();
        renderAll();

        const feedback = document.getElementById("save-feedback");
        feedback.textContent = "✓ Disciplinas atualizadas!";
        setTimeout(() => { feedback.textContent = ""; }, 2500);
    });

    filterCode.addEventListener("change", renderSequenceGrid);
    filterStatus.addEventListener("change", renderSequenceGrid);

    // --- EXPORTAÇÃO E IMPORTAÇÃO DE BACKUP (.JSON) ---
    function downloadBackupJSON() {
        const profile = getActiveProfile();
        const safeName = profile.name.replace(/[^a-zA-Z0-9_-]/g, "_");
        // Exporta todo o rootState para preservar todos os perfis no backup
        const dataStr = JSON.stringify(rootState, null, 2);
        const blob = new Blob([dataStr], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `backup_estudos_${safeName}_${getTodayISO()}.json`;
        a.click();
        URL.revokeObjectURL(url);
    }

    btnExport.addEventListener("click", downloadBackupJSON);

    inputImport.addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const imported = JSON.parse(event.target.result);
                if (imported && Array.isArray(imported.profiles) && imported.profiles.length > 0) {
                    rootState = imported;
                    saveState();
                    renderAll();
                    alert("Backup multiusuário restaurado com sucesso!");
                } else if (imported && Array.isArray(imported.cycles)) {
                    // Compatibilidade caso importe um arquivo de backup antigo (v1)
                    const activeProf = getActiveProfile();
                    activeProf.cycles = imported.cycles;
                    activeProf.activeCycleId = imported.activeCycleId || 1;
                    saveState();
                    renderAll();
                    alert(`Backup legado importado para o perfil "${activeProf.name}" com sucesso!`);
                } else {
                    alert("Arquivo JSON inválido.");
                }
            } catch (err) {
                alert("Erro ao ler o arquivo de backup.");
            }
        };
        reader.readAsText(file);
        e.target.value = "";
    });

    // --- MODAL DE RESET DO PERFIL ATIVO ---
    const resetSystemModal = document.getElementById("reset-system-modal");
    const btnOpenResetModal = document.getElementById("btn-open-reset-modal");
    const btnCloseResetModal = document.getElementById("btn-close-reset-modal");
    const btnCancelResetModal = document.getElementById("btn-cancel-reset-modal");
    const btnBackupBeforeReset = document.getElementById("btn-backup-before-reset");
    const resetConfirmInput = document.getElementById("reset-confirm-input");
    const btnConfirmSystemReset = document.getElementById("btn-confirm-system-reset");

    function openResetModal() {
        const activeProf = getActiveProfile();
        document.getElementById("reset-profile-target-name").textContent = activeProf.name;
        resetConfirmInput.value = "";
        btnConfirmSystemReset.disabled = true;
        resetSystemModal.style.display = "flex";
    }

    function closeResetModal() {
        resetSystemModal.style.display = "none";
        resetConfirmInput.value = "";
    }

    btnOpenResetModal.addEventListener("click", openResetModal);
    btnCloseResetModal.addEventListener("click", closeResetModal);
    btnCancelResetModal.addEventListener("click", closeResetModal);
    resetSystemModal.addEventListener("click", (e) => {
        if (e.target === resetSystemModal) closeResetModal();
    });

    btnBackupBeforeReset.addEventListener("click", downloadBackupJSON);

    resetConfirmInput.addEventListener("input", () => {
        const isValid = resetConfirmInput.value.trim().toUpperCase() === "RESETAR";
        btnConfirmSystemReset.disabled = !isValid;
    });

    btnConfirmSystemReset.addEventListener("click", () => {
        if (resetConfirmInput.value.trim().toUpperCase() !== "RESETAR") return;

        const activeProf = getActiveProfile();
        const resetProfile = createProfileObject(activeProf.id, activeProf.name);
        const idx = rootState.profiles.findIndex(p => p.id === activeProf.id);
        if (idx !== -1) {
            rootState.profiles[idx] = resetProfile;
        }

        saveState();
        calendarViewDate = new Date();
        closeResetModal();
        renderAll();
        alert(`Os dados do perfil "${activeProf.name}" foram resetados com sucesso!`);
    });

    renderAll();
});