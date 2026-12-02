const TABELA_USUARIO = 'usuario';

// Mapeamento opcional de números por CEP (somente dígitos): ex. '49000000': '100'
const NUMEROS_POR_CEP = {};

const statusBadgeEl = document.getElementById('conections-status');
const statusTextEl = document.getElementById('status-text');
const feedbackEl = document.getElementById('form-feedback');
const formEl = document.getElementById('register-form');
const submitBtn = document.getElementById('submit-btn');

const cepInput = document.getElementById('cep');
const cepStatusEl = document.getElementById('cep-status');
const enderecoInput = document.getElementById('endereco');
const bairroInput = document.getElementById('bairro');
const numeroInput = document.getElementById('numero');

let ultimoCepConsultado = '';

function atualizarStatusConexao(estado, texto, detalhe) {
    if (statusBadgeEl) {
        statusBadgeEl.dataset.status = estado;
        statusBadgeEl.title = detalhe || '';
    }
    if (statusTextEl) {
        statusTextEl.textContent = texto;
    }
}

function formatarCep(valor) {
    const digitos = valor.replace(/\D/g, '').slice(0, 8);
    if (digitos.length > 5) {
        return `${digitos.slice(0, 5)}-${digitos.slice(5)}`;
    }
    return digitos;
}

function limparCamposEndereco() {
    if (enderecoInput) enderecoInput.value = '';
    if (bairroInput) bairroInput.value = '';
    if (numeroInput) numeroInput.value = '';
}

function resolverNumeroDaCasa(cepLimpo, dadosViaCep) {
    if (NUMEROS_POR_CEP[cepLimpo]) {
        return String(NUMEROS_POR_CEP[cepLimpo]).trim();
    }
    if (dadosViaCep && typeof dadosViaCep.unidade === 'string' && dadosViaCep.unidade.trim()) {
        return dadosViaCep.unidade.trim();
    }
    return '';
}

async function buscarCep(cepLimpo, forcarBusca = false) {
    if (cepLimpo.length !== 8) {
        cepStatusEl.textContent = 'Informe um CEP válido com 8 dígitos.';
        return;
    }

    if (!forcarBusca && cepLimpo === ultimoCepConsultado) {
        return;
    }

    ultimoCepConsultado = cepLimpo;
    feedbackEl.textContent = '';
    cepStatusEl.textContent = 'Buscando endereço...';

    try {
        const resposta = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`);
        if (!resposta.ok) {
            throw new Error('Falha na consulta do CEP');
        }

        const dados = await resposta.json();

        if (dados.erro) {
            limparCamposEndereco();
            cepStatusEl.textContent = 'CEP não encontrado. Preencha os campos manualmente.';
            feedbackEl.textContent = 'CEP não encontrado na base dos Correios.';
            return;
        }

        if (enderecoInput) enderecoInput.value = dados.logradouro || '';
        if (bairroInput) bairroInput.value = dados.bairro || '';

        const numeroEncontrado = resolverNumeroDaCasa(cepLimpo, dados);
        if (numeroEncontrado && numeroInput) {
            numeroInput.value = numeroEncontrado;
            cepStatusEl.textContent = 'Endereço e número preenchidos automaticamente.';
        } else if (numeroInput) {
            numeroInput.value = '';
            cepStatusEl.textContent = 'Endereço preenchido. Informe ou confira o número da casa.';
            numeroInput.focus();
        }
    } catch (err) {
        cepStatusEl.textContent = 'Não foi possível consultar o CEP agora. Preencha manualmente.';
        feedbackEl.textContent = 'Erro ao consultar o serviço de CEP.';
    }
}

cepInput.addEventListener('input', () => {
    cepInput.value = formatarCep(cepInput.value);
    const cepLimpo = cepInput.value.replace(/\D/g, '');

    if (cepLimpo.length === 8) {
        buscarCep(cepLimpo);
    } else if (cepLimpo.length < 8) {
        ultimoCepConsultado = '';
        cepStatusEl.textContent = 'Digite o CEP para preencher o endereço automaticamente.';
    }
});

cepInput.addEventListener('blur', () => {
    const cepLimpo = cepInput.value.replace(/\D/g, '');
    if (cepLimpo.length === 8) {
        buscarCep(cepLimpo, true);
    }
});

async function verificarConexao() {
    atualizarStatusConexao('checking', 'Conectando...', 'Verificando conexão com o Supabase...');

    try {
        if (typeof _supabase === 'undefined') {
            atualizarStatusConexao(
                'error',
                'Desconectado',
                'Cliente _supabase não encontrado. Confira a ordem de ../javaScript/conectar.js.'
            );
            return;
        }

        const { error } = await _supabase
            .from(TABELA_USUARIO)
            .select('*', { head: true, count: 'exact' });

        if (error) {
            console.error('Erro ao testar conexão:', error);
            atualizarStatusConexao(
                'error',
                'Erro no banco',
                `Erro: ${error.message}`
            );
        } else {
            atualizarStatusConexao(
                'connected',
                'Supabase online',
                'Conectado à tabela usuario no Supabase.'
            );
        }
    } catch (err) {
        console.error('Falha de rede no Supabase:', err);
        atualizarStatusConexao(
            'error',
            'Sem conexão',
            err?.message || 'Erro ao conectar ao Supabase.'
        );
    }
}

verificarConexao();

formEl.addEventListener('submit', async (event) => {
    event.preventDefault();
    feedbackEl.textContent = '';
    submitBtn.disabled = true;
    submitBtn.textContent = 'Cadastrando...';

    try {
        if (typeof _supabase === 'undefined') {
            feedbackEl.textContent = 'Conexão com o banco não inicializada.';
            return;
        }

        const novoUsuario = {
            login: document.getElementById('login').value.trim(),
            email: document.getElementById('email').value.trim(),
            cpf: document.getElementById('cpf').value.trim(),
            cep: cepInput.value.trim(),
            endereco: enderecoInput.value.trim(),
            bairro: bairroInput.value.trim(),
            numero: numeroInput.value.trim(),
            nome: document.getElementById('nome').value.trim(),
            fone: document.getElementById('fone').value.trim(),
            senha: document.getElementById('password').value.trim(),
        };

        const { error } = await _supabase
            .from(TABELA_USUARIO)
            .insert([novoUsuario]);

        if (error) {
            console.error('Erro no insert:', error);
            feedbackEl.textContent = `Erro ao salvar na tabela usuario: ${error.message}`;
            return;
        }

        feedbackEl.textContent = 'Cadastro realizado com sucesso! Redirecionando...';
        ultimoCepConsultado = '';
        cepStatusEl.textContent = 'Digite o CEP para preencher o endereço automaticamente.';
        formEl.reset();

        setTimeout(() => {
            window.location.href = './index.html';
        }, 800);
    } catch (err) {
        console.error('Erro inesperado no cadastro:', err);
        feedbackEl.textContent = `Erro inesperado: ${err.message}`;
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Criar minha conta';
    }
});