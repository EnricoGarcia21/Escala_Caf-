// Carrega funcionários do localStorage ou inicializa objeto vazio (sem "Híbrido")
const funcionarios = JSON.parse(localStorage.getItem("funcionarios")) || {
  EAD: [],
  Presencial: []
};

// Função helper para salvar no localStorage
const salvarFuncionarios = () => {
  localStorage.setItem("funcionarios", JSON.stringify(funcionarios));
};

// Adicionar funcionário (se o form existir na página)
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

    // garante que a chave existe
    if (!funcionarios[setor]) funcionarios[setor] = [];

    // Evita duplicidade simples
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

// Gerar escala (se o botão existir nesta página)
const btnGerar = document.getElementById("gerarEscala");
if (btnGerar) {
  btnGerar.addEventListener("click", () => {
    const mesInput = document.getElementById("mes")?.value;
    if (!mesInput) {
      alert("Selecione um mês primeiro!");
      return;
    }

    // cria lista de setores que têm pelo menos 1 pessoa
    const setoresDisponiveis = Object.keys(funcionarios).filter(k => funcionarios[k] && funcionarios[k].length > 0);
    if (setoresDisponiveis.length === 0) {
      alert("Nenhum funcionário cadastrado. Cadastre pelo menos um funcionário na página inicial.");
      return;
    }

    const [ano, mes] = mesInput.split("-").map(Number);
    const diasNoMes = new Date(ano, mes, 0).getDate();
    const corpoTabela = document.querySelector("#tabelaEscala tbody");
    if (!corpoTabela) return;
    corpoTabela.innerHTML = "";

    const embaralhar = arr => arr.slice().sort(() => Math.random() - 0.5);

    // Distribuição simples: percorre os dias e alterna setores para balancear
    for (let dia = 1; dia <= diasNoMes; dia++) {
      const setor = setoresDisponiveis[(dia - 1) % setoresDisponiveis.length];
      const lista = funcionarios[setor] || [];

      const dataFormatada = `${String(dia).padStart(2,"0")}/${String(mes).padStart(2,"0")}/${ano}`;

      if (lista.length < 2) {
        corpoTabela.innerHTML += `
          <tr>
            <td>${dataFormatada}</td>
            <td>${setor}</td>
            <td class="text-muted">Não há dupla suficiente</td>
          </tr>
        `;
        continue;
      }

      const nomes = embaralhar(lista);
      const dupla = nomes.slice(0, 2);
      corpoTabela.innerHTML += `
        <tr>
          <td>${dataFormatada}</td>
          <td>${setor}</td>
          <td>${dupla.join(" e ")}</td>
        </tr>
      `;
    }
  });
}

// Exportar tabela para CSV (abre no Excel)
function tabelaParaCSV(table) {
  const linhas = [];
  const rows = table.querySelectorAll("tr");
  rows.forEach(row => {
    const cols = Array.from(row.querySelectorAll("th, td")).map(td => {
      // limpa quebras e aspas
      let texto = td.innerText.replace(/(\r\n|\n|\r)/gm, " ").replace(/"/g, '""');
      // se contém vírgula/aspas, envolve em aspas
      if (texto.indexOf(",") >= 0 || texto.indexOf('"') >= 0) texto = `"${texto}"`;
      return texto;
    });
    linhas.push(cols.join(","));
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