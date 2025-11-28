const API_URL = "https://690a90941a446bb9cc22e8c6.mockapi.io/Agendamentos";

const main = document.querySelector("main");
const confirmDeleteBtn = document.querySelector(".confirm-delete");
const confirmCancelBtn = document.querySelector(".confirm-cancel");
const confirmOverlay = document.querySelector(".confirm-overlay");
const modalEditOverlay = document.querySelector(".modal-edit-overlay");

const btnSalvarAlt = document.querySelector(".btn-salvarAlt")
const btnEditCancelar = document.querySelector(".btn-edit-cancelar");

const inputEditTitulo = document.querySelector(".input-edit-titulo");
const inputEditHorario = document.querySelector(".input-edit-horario");
const inputEditDescricao = document.querySelector(".input-edit-descricao");
const inputEditCarac = document.querySelector(".input-edit-Categoria");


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
async function deletarAgendamentoAPI(id) {
    const res = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error("Erro ao deletar");
    return res.json();
}

function criarLinha(ev) {
    const tr = document.createElement("tr");

    const td1 = document.createElement("td");
    td1.textContent = `${ev.titulo}`
    const td2 = document.createElement("td");
    td2.textContent = `${ev.horario}`
    const td3 = document.createElement("td");
    td3.textContent = ev.descricao || "";
    const td4 = document.createElement("td");
    td4.textContent = `${ev.dia}/${ev.mes}/${ev.ano}`
    const td5 = document.createElement("td");
    td5.textContent = ev.Categoria || "";
    const td6 = document.createElement("td");
    td6.textContent = `${ev.cor}`


    const tdBotoes = document.createElement("td");
    const btnEdit = document.createElement("button");
    btnEdit.classList.add("Editar");
    btnEdit.innerHTML = `<i class="fa-solid fa-pen"></i>`;
    btnEdit.style.color = "lightgreen";

    tdBotoes.appendChild(btnEdit);

    btnEdit.addEventListener("click", async () => {

        inputEditTitulo.value = ev.titulo;
        inputEditHorario.value = ev.horario;
        inputEditDescricao.value = ev.descricao;
        inputEditCarac.value = ev.Categoria;

        modalEditOverlay.classList.remove("hidden");

    });

    const btnDelete = document.createElement("button");
    btnDelete.innerHTML = `<i class="fa-solid fa-trash"></i>`;
    btnDelete.classList.add("excluir");
    tdBotoes.appendChild(btnDelete);


    btnDelete.addEventListener("click", async () => {
        const confirmar = await customConfirm("Deseja excluir este agendamento?");
        if (!confirmar) return;
        try {
            await deletarAgendamentoAPI(ev.id);
            preencherResumoDias();
        } catch (err) {
            alert("Erro ao excluir: " + err.message);
        }
    });
    tdBotoes.style.borderRight = `5px solid ${ev.cor}`;
    tr.append(td1, td2, td3, td4, td5, td6, tdBotoes);
    return tr;
}


btnSalvarAlt.addEventListener("click", async () => {
    const titulo = inputEditTitulo.value.trim();
    const horario = inputEditHorario.value.trim();
    const descricao = inputEditDescricao.value.trim();
    const Categoria = inputEditCarac.value.trim();

    if (!titulo || !horario) {
        alert("Preencha todos os campos!");
        return;
    }

    const payload = {
        titulo,
        horario,
        descricao,
        Categoria
    };

    try {
        //implementar put do formulário para alterar na api
        modalEditOverlay.classList.add("hidden");
        preencherResumoDias();
    } catch (err) {
        alert("Erro ao salvar: " + err.message);
    }
});
async function preencherResumoDias() {
    try {
        const res = await fetch(API_URL);
        if (!res.ok) return;
        const lista = await res.json();

        //adicionar op de tabela vazia

        const mapCount = {};
        lista.forEach(it => {
            const d = Number(it.dia);
            mapCount[d] = (mapCount[d] || 0) + 1;
        });
        const tabela = document.getElementById("lista-agendamentos");
        tabela.innerHTML = "";

        lista.sort((a, b) => (a.horario || "").localeCompare(b.horario|| "")).forEach(ev => {

            tabela.appendChild(criarLinha(ev));

        });
    } catch (err) {
        console.warn("Resumo dias erro:", err);
    }
}
btnEditCancelar.addEventListener("click", (e) => {
    e.stopPropagation();
    modalEditOverlay.classList.add("hidden");
});
preencherResumoDias();
btnCancelar.addEventListener("click", (e) => {
    e.stopPropagation();
    modalOverlay.classList.add("hidden");
});




