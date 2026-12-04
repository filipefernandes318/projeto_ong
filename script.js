const $ = (id) => document.getElementById(id);
const formatar = (valor, moeda) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: moeda }).format(valor);

let ultimaConversao = 0;
let esperaConversao;

async function converter(consulta) {
    const valor = Number($('valor').value);
    const resultado = $('resultado-conversao');
    if (!$('valor').value) {
        resultado.textContent = '';
        return;
    }
    if (!Number.isFinite(valor) || valor <= 0) {
        resultado.textContent = 'Informe um valor maior que zero.';
        return;
    }
    resultado.textContent = 'Consultando a cotação...';
    try {
        const resposta = await fetch('https://economia.awesomeapi.com.br/json/last/USD-BRL,EUR-BRL');
        if (!resposta.ok) throw new Error('Falha na consulta');
        const dados = await resposta.json();
        const taxaDolar = Number(dados.USDBRL?.bid);
        const taxaEuro = Number(dados.EURBRL?.bid);
        if (![taxaDolar, taxaEuro].every((taxa) => Number.isFinite(taxa) && taxa > 0)) throw new Error('Cotação inválida');
        if (consulta !== ultimaConversao) return;
        resultado.textContent = `Sua doação de ${formatar(valor, 'BRL')} equivale a aproximadamente ${formatar(valor / taxaDolar, 'USD')} ou ${formatar(valor / taxaEuro, 'EUR')}.`;
    } catch {
        if (consulta === ultimaConversao) resultado.textContent = 'Não foi possível consultar a cotação. Verifique sua conexão e tente novamente.';
    }
}

function agendarConversao(atraso) {
    clearTimeout(esperaConversao);
    const consulta = ++ultimaConversao;
    $('resultado-conversao').textContent = '';
    esperaConversao = setTimeout(() => converter(consulta), atraso);
}

$('valor').addEventListener('input', () => agendarConversao(400));
$('form-conversao').addEventListener('submit', (evento) => evento.preventDefault());

const campos = ['nome', 'email', 'cep', 'endereco', 'cidade', 'uf'];
function validar(id) {
    const campo = $(id);
    const valor = campo.value.trim();
    let erro = '';
    if (!valor) erro = 'Preencha este campo.';
    else if (id === 'nome' && valor.length < 3) erro = 'Informe pelo menos 3 caracteres.';
    else if (id === 'email' && !campo.validity.valid) erro = 'Informe um e-mail válido.';
    else if (id === 'cep' && valor.replace(/\D/g, '').length !== 8) erro = 'Informe um CEP com 8 dígitos.';
    else if (id === 'uf' && !/^[a-zA-Z]{2}$/.test(valor)) erro = 'Informe a sigla do estado com 2 letras.';
    $(`erro-${id}`).textContent = erro;
    campo.setAttribute('aria-invalid', erro ? 'true' : 'false');
    campo.classList.toggle('invalido', Boolean(erro));
    return !erro;
}
campos.forEach((id) => $(id).addEventListener('input', () => {
    validar(id);
    $('resultado-voluntario').textContent = '';
}));

let ultimaConsulta = 0;
$('cep').addEventListener('input', async (evento) => {
    const numeros = evento.target.value.replace(/\D/g, '').slice(0, 8);
    evento.target.value = numeros.replace(/^(\d{5})(\d)/, '$1-$2');
    const consulta = ++ultimaConsulta;
    ['endereco', 'cidade', 'uf'].forEach((id) => { $(id).value = ''; });
    $('status-cep').textContent = '';
    if (numeros.length !== 8) return;
    $('status-cep').textContent = 'Buscando endereço...';
    try {
        const resposta = await fetch(`https://viacep.com.br/ws/${numeros}/json/`);
        if (!resposta.ok) throw new Error('Falha na consulta');
        const dados = await resposta.json();
        if (consulta !== ultimaConsulta) return;
        if (dados.erro) {
            $('status-cep').textContent = 'CEP não encontrado. Confira os números ou preencha o endereço manualmente.';
            return;
        }
        $('endereco').value = dados.logradouro || '';
        $('cidade').value = dados.localidade || '';
        $('uf').value = dados.uf || '';
        ['endereco', 'cidade', 'uf'].forEach(validar);
        $('status-cep').textContent = 'Endereço consultado. Confira e complete os dados, incluindo número e complemento.';
    } catch {
        if (consulta === ultimaConsulta) $('status-cep').textContent = 'Não foi possível consultar o CEP. Preencha o endereço manualmente.';
    }
});

$('form-voluntario').addEventListener('submit', (evento) => {
    evento.preventDefault();
    const resultados = campos.map(validar);
    if (resultados.every(Boolean)) {
        $('resultado-voluntario').textContent = 'Dados válidos! Para participar, entre em contato com a ONG pelos canais abaixo.';
    } else {
        $('resultado-voluntario').textContent = 'Confira os campos indicados antes de continuar.';
        $(campos[resultados.indexOf(false)]).focus();
    }
});

if (typeof L !== 'undefined') {
    const localizacao = [-6.769606, -38.235239];
    const mapa = L.map('mapa-ong').setView(localizacao, 17);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(mapa);
    L.marker(localizacao).addTo(mapa).bindPopup('ONG Flores do Sertão.');
} else {
    $('status-mapa').textContent = 'Não foi possível carregar o mapa. Verifique sua conexão e tente novamente.';
}
