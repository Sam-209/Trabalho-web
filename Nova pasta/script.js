// ---------------- CONFIG ----------------
// Troque aqui se seu recurso tiver nome diferente
const API_URL = "https://690a90941a446bb9cc22e8c6.mockapi.io/Agendamentos";

// elementos
const calendarGrid = document.querySelector(".calendar-grid");
const monthTitle = document.querySelector(".month-title");
const agendaList = document.querySelector(".agenda-list");
const main = document.querySelector("main");

const btnAdd = document.querySelector(".add-btn");
const btnRemove = document.querySelector(".remove-btn");
const btnPrev = document.querySelector(".prev-month");
const btnNext = document.querySelector(".next-month");

const modalEditOverlay = document.querySelector(".modal-edit-overlay");
const modalOverlay = document.querySelector(".modal-overlay");
const inputTitulo = document.querySelector(".input-titulo");
const inputHorario = document.querySelector(".input-horario");
const inputDescricao = document.querySelector(".input-descricao");
const inputCategoria = document.querySelector(".input-Categoria");
const selectCor = document.getElementById("cor");
const btnSalvar = document.querySelector(".btn-salvar");
const btnCancelar = document.querySelector(".btn-cancelar");


const inputEditTitulo = document.querySelector(".input-edit-titulo");
const inputEditHorario = document.querySelector(".input-edit-horario");
const inputEditDescricao = document.querySelector(".input-edit-descricao");
const inputEditCategoria = document.querySelector(".input-edit-Categoria");


const btnSalvarAlt = document.querySelector(".btn-salvarAlt")
const btnEditCancelar = document.querySelector(".btn-edit-cancelar");



const confirmOverlay = document.querySelector(".confirm-overlay");
const confirmDeleteBtn = document.querySelector(".confirm-delete");
const confirmCancelBtn = document.querySelector(".confirm-cancel");

function customConfirm(msg) {
    return new Promise((resolve) => {
        document.querySelector(".confirm-msg").textContent = msg;
        confirmOverlay.classList.remove("hidden");

        confirmCancelBtn.onclick = () => {
            confirmOverlay.classList.add("hidden");
            resolve(false);
        };

        confirmDeleteBtn.onclick = () => {
            confirmOverlay.classList.add("hidden");
            resolve(true);
        };
    });
}


// estado
let diaSelecionado = null; // { dia, mes, ano }
let dataAtual = new Date();

// ---------------- UTIL ----------------
function formatMonthYear(date) {
    return date.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
}

// monta a URL de busca por dia/mes/ano (MockAPI usa querystring)
function buildQueryUrl(dia, mes, ano) {
    // mes aqui guardamos como 1-12
    const params = new URLSearchParams({ dia: String(dia), mes: String(mes), ano: String(ano) });
    return `${API_URL}?${params.toString()}`;
}

// ------------------ CRUD API --------------------
async function fetchAgendamentosDoDia(dia, mes, ano) {
    const url = buildQueryUrl(dia, mes, ano);
    const res = await fetch(url);
    if (!res.ok) throw new Error("Erro ao carregar agendamentos");
    return res.json();
}

async function criarAgendamentoAPI(obj) {
    const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(obj)
    });
    if (!res.ok) throw new Error("Erro ao criar agendamento");
    return res.json();
}

async function deletarAgendamentoAPI(id) {
    const res = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error("Erro ao deletar");
    return res.json();
}

// ------------------ GERAR CALENDÁRIO --------------------
function gerarCalendario() {
    calendarGrid.innerHTML = "";

    const ano = dataAtual.getFullYear();
    const mes = dataAtual.getMonth(); // 0-11
    monthTitle.textContent = formatMonthYear(dataAtual);

    const primeiroDia = new Date(ano, mes, 1).getDay();
    const ultimoDia = new Date(ano, mes + 1, 0).getDate();

    // espaços vazios antes do 1º dia
    for (let i = 0; i < primeiroDia; i++) {
        calendarGrid.appendChild(document.createElement("div"));
    }

    // criar dias
    for (let dia = 1; dia <= ultimoDia; dia++) {
        const div = document.createElement("div");
        div.classList.add("day");

        // estrutura interna do dia (número + resumo)
        const number = document.createElement("div");
        number.classList.add("day-number");
        number.textContent = dia;

        const events = document.createElement("div");
        events.classList.add("day-events");
        events.textContent = ""; // será preenchido ao carregar eventos

        div.appendChild(number);
        div.appendChild(events);

        div.addEventListener("click", (e) => {
            // selecionar dia
            document.querySelectorAll(".day").forEach(d => d.classList.remove("selected"));
            div.classList.add("selected");

            diaSelecionado = { dia, mes: mes, ano };
            // mostrar aside e carregar agendamentos via API
            main.classList.remove("no-selection");
            carregarAgendamentosDoDia(); // atualiza aside

            e.stopPropagation();
        });

        calendarGrid.appendChild(div);
    }

    // opcional: carregar pequenos resumos (quantidade) por dia direto na grade
    preencherResumoDias();

}

// preenche uma contagem simples por dia (opcional)
async function preencherResumoDias() {
    const ano = dataAtual.getFullYear();
    const mes = dataAtual.getMonth() + 1; // 1-12
    // vamos buscar todos do mês e agrupar por dia
    try {
        const res = await fetch(`${API_URL}?mes=${mes}&ano=${ano}`);
        if (!res.ok) return;
        const listaMes = await res.json();

        const mapCount = {};
        listaMes.forEach(it => {
            const d = Number(it.dia);
            mapCount[d] = (mapCount[d] || 0) + 1;
        });

        // atualizar as caixas
        document.querySelectorAll(".day").forEach(dayEl => {
            const n = Number(dayEl.querySelector(".day-number").textContent);
            const cont = mapCount[n] || 0;
            const eventsDiv = dayEl.querySelector(".day-events");
            // limpar antes
            eventsDiv.innerHTML = "";

            // colocar cada evento como mini tag
            listaMes
                .filter(ev => Number(ev.dia) === n)
                .sort((a, b) => (a.horario || "").localeCompare(b.horario || ""))
                .forEach(ev => {
                    const mini = document.createElement("div");
                    mini.classList.add("event");
                    mini.style.backgroundColor = ev.cor;
                    if(ev.cor== "white"){
                        mini.style.color = "black";
                        mini.style.border = "1px solid black";
                    }
                    mini.textContent = `${ev.titulo} — ${ev.horario}`;
                    eventsDiv.appendChild(mini);
                });
        });
    } catch (err) {
        // se falhar, apenas ignora (funcionalidade extra)
        console.warn("Resumo dias erro:", err);
    }
}

// ------------------ CARREGAR / EXIBIR AGENDAMENTOS --------------------
async function carregarAgendamentosDoDia() {
    agendaList.innerHTML = "<p>Carregando...</p>";
    if (!diaSelecionado) {
        agendaList.innerHTML = "<p>Selecione um dia.</p>";
        return;
    }

    const { dia, mes, ano } = { dia: diaSelecionado.dia, mes: diaSelecionado.mes + 1, ano: diaSelecionado.ano };

    try {
        const lista = await fetchAgendamentosDoDia(dia, mes, ano);

        agendaList.innerHTML = "";
        if (!lista || lista.length === 0) {
            agendaList.innerHTML = `<p>Sem agendamentos no dia ${dia}.</p>`;
            return;
        }

        // ordenar por horário (se existir)
        lista.sort((a, b) => (a.horario || "").localeCompare(b.horario || ""));

        lista.forEach(item => {
            const div = document.createElement("div");
            
            div.classList.add("agenda-item");   
            div.style.borderLeft = `5px solid ${item.cor}`;

            const strongT = document.createElement("strong");
            strongT.id = "Titulo";
            strongT.textContent = `${item.titulo || ""}`;


            const strongH = document.createElement("strong");
            strongH.id = "Hora";
            strongH.textContent = `${item.horario || ""}`;



            const pd = document.createElement("p");
            pd.id = "Descricao";
            pd.textContent = item.descricao || "";

            const pc = document.createElement("p");
            pc.id = "Categoria";
            pc.textContent = item.Categoria || "";
            //botão deletar agendamento

            const btnDel = document.createElement("button");
            btnDel.classList.add("btn-delete-item");
            btnDel.textContent = "Excluir";
            btnDel.addEventListener("click", async (ev) => {
                ev.stopPropagation();
                const confirmar = await customConfirm("Deseja excluir este agendamento?");
                if (!confirmar) return;
                try {
                    await deletarAgendamentoAPI(item.id);
                    // recarrega lista e resumo
                    carregarAgendamentosDoDia();
                    preencherResumoDias();
                } catch (err) {
                    alert("Erro ao excluir: " + err.message);
                }
            });

            div.appendChild(strongT);
            div.appendChild(strongH);
            div.appendChild(pd);
            div.appendChild(pc);
            div.appendChild(btnDel);


            //botão editar agendamento

            const btnEdit = document.createElement("button");
            btnEdit.classList.add("btn-edit-item");
            btnEdit.textContent = "Editar";
            btnEdit.addEventListener("click", async (ev) => {

                const divPrinc = ev.target.closest("div");



                // limpar campos e abrir modal
                inputEditTitulo.value = divPrinc.querySelector("#Titulo").textContent;
                inputEditHorario.value = divPrinc.querySelector("#Hora").textContent;
                inputEditDescricao.value = divPrinc.querySelector("#Descricao").textContent;
                inputEditCategoria.value = divPrinc.querySelector("#Categoria").textContent;


                modalEditOverlay.classList.remove("hidden");

            });


            div.appendChild(btnEdit);
            agendaList.appendChild(div);
        });
    } catch (err) {
        agendaList.innerHTML = "<p>Sem agendamentos neste dia.</p>";
        console.error(err);
    }
}

// ------------------ ADICIONAR (open modal) --------------------
btnAdd.addEventListener("click", (e) => {
    e.stopPropagation();
    if (!diaSelecionado) {
        alert("Selecione um dia!");
        return;
    }

    // limpar campos e abrir modal
    inputTitulo.value = "";
    inputHorario.value = "";
    inputDescricao.value = "";
    inputCategoria.value = "";

    modalOverlay.classList.remove("hidden");
});

// salvar do modal
btnSalvar.addEventListener("click", async () => {
    const titulo = inputTitulo.value.trim();
    const horario = inputHorario.value.trim();
    const descricao = inputDescricao.value.trim();
    const Categoria = inputCategoria.value.trim();
    const cor = selectCor.value.trim();

    if (!titulo || !horario) {
        alert("Preencha todos os campos!");
        return;
    }

    const payload = {
        titulo,
        horario,
        descricao,
        dia: String(diaSelecionado.dia),
        mes: String(diaSelecionado.mes + 1),
        ano: String(diaSelecionado.ano),
        Categoria,
        cor
    };

    try {
        await criarAgendamentoAPI(payload);
        modalOverlay.classList.add("hidden");
        carregarAgendamentosDoDia();
        preencherResumoDias();
    } catch (err) {
        alert("Erro ao salvar: " + err.message);
    }
});

btnSalvarAlt.addEventListener("click", async () => {
    const titulo = inputEditTitulo.value.trim();
    const horario = inputEditHorario.value.trim();
    const descricao = inputEditDescricao.value.trim();
    const Categoria = inputEditCategoria.value.trim();

    if (!titulo || !horario) {
        alert("Preencha todos os campos!");
        return;
    }

    const payload = {
        titulo,
        horario,
        descricao,
        dia: String(diaSelecionado.dia),
        mes: String(diaSelecionado.mes + 1),
        ano: String(diaSelecionado.ano),
        Categoria
    };

    try {
        //implementar put do formulário para alterar na api
        modalEditOverlay.classList.add("hidden");
        carregarAgendamentosDoDia();
        preencherResumoDias();
    } catch (err) {
        alert("Erro ao salvar: " + err.message);
    }
});

preencherResumoDias();


btnCancelar.addEventListener("click", (e) => {
    e.stopPropagation();
    modalOverlay.classList.add("hidden");
});

btnEditCancelar.addEventListener("click", (e) => {
    e.stopPropagation();
    modalEditOverlay.classList.add("hidden");
});
// ------------------ REMOVER ÚLTIMO --------------------
btnRemove.addEventListener("click", async (e) => {
    e.stopPropagation();
    if (!diaSelecionado) {
        alert("Selecione um dia!");
        return;
    }

    const { dia, mes, ano } = {
        dia: diaSelecionado.dia,
        mes: diaSelecionado.mes + 1,
        ano: diaSelecionado.ano
    };

    try {
        const lista = await fetchAgendamentosDoDia(dia, mes, ano);
        if (!lista || lista.length === 0) {
            alert("Não há agendamentos para remover!");
            return;
        }

        const ultimo = lista[lista.length - 1];
        await deletarAgendamentoAPI(ultimo.id);

        carregarAgendamentosDoDia();
        preencherResumoDias();

    } catch (err) {
        alert("Erro ao remover: " + err.message);
    }
});


// ------------------ NAVEGAÇÃO --------------------
btnPrev.addEventListener("click", (e) => {
    e.stopPropagation();
    dataAtual.setMonth(dataAtual.getMonth() - 1);
    // limpar seleção atual
    diaSelecionado = null;
    document.querySelectorAll(".day").forEach(d => d.classList.remove("selected"));
    main.classList.add("no-selection");
    gerarCalendario();
});

btnNext.addEventListener("click", (e) => {
    e.stopPropagation();
    dataAtual.setMonth(dataAtual.getMonth() + 1);
    diaSelecionado = null;
    document.querySelectorAll(".day").forEach(d => d.classList.remove("selected"));
    main.classList.add("no-selection");
    gerarCalendario();
});

// ------------------ CLIQUE FORA (fechar aside/modal) --------------------
document.addEventListener("click", (e) => {
    const clickedDay = e.target.closest(".day");
    const clickedAdd = e.target.closest(".add-btn");
    const clickedRemove = e.target.closest(".remove-btn");
    const clickedAside = e.target.closest(".agenda-aside");
    const clickedModal = e.target.closest(".modal");
    const clickedEditModal = e.target.closest(".modal-edit");

    // se clicou em modal -> ignora (permite interação)
    if (clickedModal) return;

    if (clickedEditModal) return;
    // se clicou em um dia -> ignora (já tratado nos handlers dos dias)
    if (clickedDay) return;

    // se clicou em botões add/remove -> ignora
    if (clickedAdd || clickedRemove) return;

    // se clicou dentro do aside -> ignora
    if (clickedAside) return;

    // caso contrário: limpa seleção, esconde aside e fecha modal se aberto
    diaSelecionado = null;
    document.querySelectorAll(".day").forEach(d => d.classList.remove("selected"));
    main.classList.add("no-selection");
    modalOverlay.classList.add("hidden");
    modalEditOverlay.classList.add("hidden");
});

// ------------------ INICIALIZAR --------------------
gerarCalendario();
preencherResumoDias();
