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

    // gera duplas por setor e junta em listas planas
    const buscaDuplas = buscaKeys.flatMap(k => gerarDuplasPorSetor(funcionarios[k] || []));
    const levaDuplas = levaKeys.flatMap(k => gerarDuplasPorSetor(funcionarios[k] || []));

    if (buscaDuplas.length === 0 && levaDuplas.length === 0) {
      corpoTabela.innerHTML = `<tr><td colspan="3" class="text-muted">Nenhum funcionário cadastrado.</td></tr>`;
      return;
    }

    // preenche a tabela rotacionando pelas duplas de cada lista
    for (let dia = 1; dia <= diasNoMes; dia++) {
      const dataFormatada = `${String(dia).padStart(2,"0")}/${String(mes).padStart(2,"0")}/${ano}`;

      const busca = buscaDuplas.length ? buscaDuplas[(dia - 1) % buscaDuplas.length] : null;
      const leva = levaDuplas.length ? levaDuplas[(dia - 1) % levaDuplas.length] : null;

      const buscaTexto = busca ? busca : '<span class="text-muted">Não há quem busque</span>';
      const levaTexto = leva ? leva : '<span class="text-muted">Não há quem leve</span>';

      corpoTabela.innerHTML += `
        <tr>
          <td>${dataFormatada}</td>
          <td>${buscaTexto}</td>
          <td>${levaTexto}</td>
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