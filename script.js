// Carrega funcionários do localStorage ou inicializa objeto (adapte se já tiver dados salvos)
const funcionarios = JSON.parse(localStorage.getItem("funcionarios")) || {
  EAD: ["Mariana","Micheline","Vinicius", "Tamyres","João","Nadinny"],
  EAD_Tarde:["Mário","Guilherme J","Caroline","Aline"],
  Presencial: ["Enrico","Vitor", "Murillo G", "Murilo A", "Guilherme", "Vinicius R",
            "Emelly", "Julia M.", "Carol","Nicolly"],
  PresencialTarde: ["Rafaella", "Giovanna", "Kaua", "Fabricia", "João G", "Anne","Emanoel","Luis"]
};

const salvarFuncionarios = () => {
  localStorage.setItem("funcionarios", JSON.stringify(funcionarios));
};

// overrides (editar/remover atribuições por dia) — persistidos no localStorage
const OVERRIDES_KEY = "escala_overrides";
let overrides = JSON.parse(localStorage.getItem(OVERRIDES_KEY) || "{}");
const salvarOverrides = () => localStorage.setItem(OVERRIDES_KEY, JSON.stringify(overrides));

const form = document.getElementById("formFuncionario");
if (form) {
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    const nome = document.getElementById("nomeFuncionario").value.trim();
    const setor = document.getElementById("setorFuncionario").value;

    if (!nome || !setor) {
      alert("Preencha o nome e selecione o setor!");
      return;
    }

    if (!funcionarios[setor]) funcionarios[setor] = [];

    if (!funcionarios[setor].includes(nome)) {
      funcionarios[setor].push(nome);
      salvarFuncionarios();
      alert(`Funcionário ${nome} adicionado ao setor ${setor}!`);
    } else {
      alert("Funcionário já cadastrado nesse setor.");
    }
    this.reset();
  });
}

// normaliza removendo acentos para comparações
const normalize = s => (s && s.normalize) ? s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase() : (s||'').toLowerCase();

// gera pares a partir de uma lista (mantém João & Nadinny juntos se ambos existirem)
function gerarDuplasPorSetor(lista) {
  const arr = (lista || []).slice();
  const duplas = [];

  if (arr.length === 0) return duplas;

  // procura João e Nadinny (com e sem acento)
  const idxJoao = arr.findIndex(n => normalize(n) === 'joao' || normalize(n) === 'joão');
  const idxNadinny = arr.findIndex(n => normalize(n) === 'nadinny');

  if (idxJoao !== -1 && idxNadinny !== -1 && idxJoao !== idxNadinny) {
    const nomeJoao = arr[idxJoao];
    const nomeNadinny = arr[idxNadinny];
    duplas.push(`${nomeJoao} & ${nomeNadinny}`);
    // remove os dois do array (remova o índice maior primeiro)
    if (idxJoao > idxNadinny) {
      arr.splice(idxJoao, 1);
      arr.splice(idxNadinny, 1);
    } else {
      arr.splice(idxNadinny, 1);
      arr.splice(idxJoao, 1);
    }
  }

  // agrupa os restantes em pares sequenciais
  for (let i = 0; i < arr.length; i += 2) {
    if (i + 1 < arr.length) {
      duplas.push(`${arr[i]} & ${arr[i+1]}`);
    } else {
      // se sobra 1, mantém como único (irá aparecer sozinho)
      duplas.push(arr[i]);
    }
  }

  return duplas;
}

const btnGerar = document.getElementById("gerarEscala");
if (btnGerar) {
  btnGerar.addEventListener("click", () => {
    const mesInput = document.getElementById("mes")?.value;
    if (!mesInput) {
      alert("Selecione um mês primeiro!");
      return;
    }

    const [ano, mes] = mesInput.split("-").map(Number);
    const diasNoMes = new Date(ano, mes, 0).getDate();
    const corpoTabela = document.querySelector("#tabelaEscala tbody");
    if (!corpoTabela) return;
    corpoTabela.innerHTML = "";

    // chaves que possuem pessoas
    const chavesComPessoas = Object.keys(funcionarios).filter(k => funcionarios[k] && funcionarios[k].length > 0);

    // considera "tarde" se o nome da chave contém 'tarde' (case-insensitive)
    const levaKeys = chavesComPessoas.filter(k => /tarde$/i.test(k) || k.toLowerCase().includes("tarde"));
    const buscaKeys = chavesComPessoas.filter(k => !levaKeys.includes(k));

    // gera duplas por setor e junta em listas planas (cada elemento é "Nome & Nome" ou "Nome")
    const buscaDuplas = buscaKeys.flatMap(k => gerarDuplasPorSetor(funcionarios[k] || []));
    const levaDuplas = levaKeys.flatMap(k => gerarDuplasPorSetor(funcionarios[k] || []));

    if (buscaDuplas.length === 0 && levaDuplas.length === 0) {
      corpoTabela.innerHTML = `<tr><td colspan="3" class="text-muted">Nenhum funcionário cadastrado.</td></tr>`;
      return;
    }

    // preenche a tabela rotacionando pelas duplas de cada lista, ignorando sábados e domingos
    for (let dia = 1; dia <= diasNoMes; dia++) {
      const dateObj = new Date(ano, mes - 1, dia);
      const diaSemana = dateObj.getDay(); // 0 = domingo, 6 = sábado
      if (diaSemana === 0 || diaSemana === 6) continue; // pula fim de semana

      const dataFormatada = `${String(dia).padStart(2,"0")}/${String(mes).padStart(2,"0")}/${ano}`;
      const dateISO = `${ano}-${String(mes).padStart(2,"0")}-${String(dia).padStart(2,"0")}`;

      // verifica overrides (edições/remissões manuais)
      const override = overrides[dateISO] || {};

      const busca = (override.hasOwnProperty("busca"))
        ? override.busca // pode ser string ou null (null = removido)
        : (buscaDuplas.length ? buscaDuplas[(dia - 1) % buscaDuplas.length] : null);

      const leva = (override.hasOwnProperty("leva"))
        ? override.leva
        : (levaDuplas.length ? levaDuplas[(dia - 1) % levaDuplas.length] : null);

      const buscaTexto = (busca === null || busca === "") ? '<span class="text-muted">—</span>' : busca ? busca : '<span class="text-muted">Não há quem busque</span>';
      const levaTexto = (leva === null || leva === "") ? '<span class="text-muted">—</span>' : leva ? leva : '<span class="text-muted">Não há quem leve</span>';

      corpoTabela.innerHTML += `
        <tr data-date="${dateISO}">
          <td class="date-cell">${dataFormatada}</td>
          <td class="busca-cell">${buscaTexto}</td>
          <td class="leva-cell">${levaTexto}</td>
          <td class="actions-cell">
            <div class="btn-group" role="group" aria-label="Ações">
              <button type="button" class="btn btn-sm btn-outline-primary" data-action="edit" data-col="busca" title="Editar Quem Busca" aria-label="Editar Quem Busca">
                <!-- ícone lápis -->
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="currentColor" viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M12.146.854a.5.5 0 0 1 .708 0l2.292 2.292a.5.5 0 0 1 0 .708l-9.193 9.193a.5.5 0 0 1-.168.11l-4 1.5a.5.5 0 0 1-.65-.65l1.5-4a.5.5 0 0 1 .11-.168L12.146.854zM11.207 2L3 10.207V12h1.793L14 3.793 11.207 2z"/>
                </svg>
              </button>

              <button type="button" class="btn btn-sm btn-outline-danger" data-action="remove" data-col="busca" title="Remover Quem Busca" aria-label="Remover Quem Busca">
                <!-- ícone lixeira -->
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="currentColor" viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M5.5 5.5A.5.5 0 0 1 6 5h4a.5.5 0 0 1 .5.5V6h1v8.5A1.5 1.5 0 0 1 10 16H6a1.5 1.5 0 0 1-1.5-1.5V6h1v-.5zM14.5 3a1 1 0 0 1-1 1H13v9.5A2.5 2.5 0 0 1 10.5 16h-5A2.5 2.5 0 0 1 3 13.5V4H2.5a1 1 0 0 1 0-2H5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1h2.5a1 1 0 0 1 1 1zM6.5 4v-.5a.5.5 0 0 0-.5-.5h-1.5v1H6.5zM11 3.5V3h-1.5V4H11z"/>
                </svg>
              </button>

              <button type="button" class="btn btn-sm btn-outline-primary" data-action="edit" data-col="leva" title="Editar Quem Leva" aria-label="Editar Quem Leva">
                <!-- ícone lápis -->
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="currentColor" viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M12.146.854a.5.5 0 0 1 .708 0l2.292 2.292a.5.5 0 0 1 0 .708l-9.193 9.193a.5.5 0 0 1-.168.11l-4 1.5a.5.5 0 0 1-.65-.65l1.5-4a.5.5 0 0 1 .11-.168L12.146.854zM11.207 2L3 10.207V12h1.793L14 3.793 11.207 2z"/>
                </svg>
              </button>

              <button type="button" class="btn btn-sm btn-outline-danger" data-action="remove" data-col="leva" title="Remover Quem Leva" aria-label="Remover Quem Leva">
                <!-- ícone lixeira -->
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="currentColor" viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M5.5 5.5A.5.5 0 0 1 6 5h4a.5.5 0 0 1 .5.5V6h1v8.5A1.5 1.5 0 0 1 10 16H6a1.5 1.5 0 0 1-1.5-1.5V6h1v-.5zM14.5 3a1 1 0 0 1-1 1H13v9.5A2.5 2.5 0 0 1 10.5 16h-5A2.5 2.5 0 0 1 3 13.5V4H2.5a1 1 0 0 1 0-2H5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1h2.5a1 1 0 0 1 1 1zM6.5 4v-.5a.5.5 0 0 0-.5-.5h-1.5v1H6.5zM11 3.5V3h-1.5V4H11z"/>
                </svg>
              </button>
            </div>
          </td>
        </tr>
      `;
    }

    // edição por duplo clique (mantido)
    corpoTabela.querySelectorAll("td.busca-cell, td.leva-cell").forEach(td => {
      td.addEventListener("dblclick", (ev) => {
        const tdEl = ev.currentTarget;
        const tr = tdEl.closest("tr");
        if (!tr) return;
        const dateISO = tr.getAttribute("data-date");
        const isBusca = tdEl.classList.contains("busca-cell");
        const colunaNome = isBusca ? "busca" : "leva";
        const displayDate = tr.querySelector(".date-cell")?.textContent || dateISO;
        const atualTexto = tdEl.textContent.trim() === "—" ? "" : tdEl.textContent.trim();
        const msg = `Editar ${isBusca ? "Quem Busca" : "Quem Leva"} em ${displayDate}.\n\nDigite o novo nome, deixe vazio para REMOVER a atribuição, ou cancele para manter.`;
        const novo = prompt(msg, atualTexto);
        if (novo === null) return; // cancelou
        overrides[dateISO] = overrides[dateISO] || {};
        overrides[dateISO][colunaNome] = novo === "" ? null : novo;
        salvarOverrides();
        tdEl.innerHTML = (novo === "" ? '<span class="text-muted">—</span>' : novo);
      });
    });

    // delegação de eventos para botões de Ações (Editar / Remover)
    corpoTabela.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      const action = btn.dataset.action;
      const col = btn.dataset.col; // 'busca' ou 'leva'
      const tr = btn.closest('tr');
      if (!tr || !col) return;
      const dateISO = tr.getAttribute('data-date');
      const cell = tr.querySelector(`td.${col}-cell`);
      const displayDate = tr.querySelector(".date-cell")?.textContent || dateISO;

      if (action === 'edit') {
        const atual = cell.textContent.trim() === '—' ? '' : cell.textContent.trim();
        const novo = prompt(`Editar ${col === 'busca' ? 'Quem Busca' : 'Quem Leva'} em ${displayDate}:`, atual);
        if (novo === null) return;
        overrides[dateISO] = overrides[dateISO] || {};
        overrides[dateISO][col] = novo === "" ? null : novo;
        salvarOverrides();
        cell.innerHTML = (novo === "" ? '<span class="text-muted">—</span>' : novo);
      } else if (action === 'remove') {
        if (!confirm(`Confirmar remoção de atribuição (${col === 'busca' ? 'Quem Busca' : 'Quem Leva'}) em ${displayDate}?`)) return;
        overrides[dateISO] = overrides[dateISO] || {};
        overrides[dateISO][col] = null;
        salvarOverrides();
        cell.innerHTML = '<span class="text-muted">—</span>';
      }
    });
  });
}

// Exportar tabela para CSV (abre no Excel)
function tabelaParaCSV(table) {
  const linhas = [];
  const rows = table.querySelectorAll("tr");
  rows.forEach(row => {
    const cols = Array.from(row.querySelectorAll("th, td")).map(td => {
      let texto = td.innerText.replace(/(\r\n|\n|\r)/gm, " ").replace(/"/g, '""');
      if (texto.indexOf(";") >= 0 || texto.indexOf('"') >= 0) texto = `"${texto}"`;
      return texto;
    });
    linhas.push(cols.join(";"));
  });
  return linhas.join("\r\n");
}

const btnExport = document.getElementById("exportCsv");
if (btnExport) {
  btnExport.addEventListener("click", () => {
    const tabela = document.getElementById("tabelaEscala");
    if (!tabela) return;
    const csv = tabelaParaCSV(tabela);
    if (!csv) {
      alert("Nada para exportar.");
      return;
    }
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const mesInput = document.getElementById("mes")?.value || "escala";
    a.download = `escala_${mesInput}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });
}