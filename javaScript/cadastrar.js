  const TABELA_USUARIO = 'usuario';

        // Mapeamento opcional de números por CEP (somente dígitos): ex. '49000000': '100'
        const NUMEROS_POR_CEP = {};

        const ESTADOS_BRASIL = {
            AC: 'Acre',
            AL: 'Alagoas',
            AP: 'Amapá',
            AM: 'Amazonas',
            BA: 'Bahia',
            CE: 'Ceará',
            DF: 'Distrito Federal',
            ES: 'Espírito Santo',
            GO: 'Goiás',
            MA: 'Maranhão',
            MT: 'Mato Grosso',
            MS: 'Mato Grosso do Sul',
            MG: 'Minas Gerais',
            PA: 'Pará',
            PB: 'Paraíba',
            PR: 'Paraná',
            PE: 'Pernambuco',
            PI: 'Piauí',
            RJ: 'Rio de Janeiro',
            RN: 'Rio Grande do Norte',
            RS: 'Rio Grande do Sul',
            RO: 'Rondônia',
            RR: 'Roraima',
            SC: 'Santa Catarina',
            SP: 'São Paulo',
            SE: 'Sergipe',
            TO: 'Tocantins',
        };

        const UF_POR_ESTADO = Object.fromEntries(
            Object.entries(ESTADOS_BRASIL).map(([sigla, nome]) => [nome, sigla])
        );

        const statusBadgeEl = document.getElementById('conections-status');
        const statusTextEl = document.getElementById('status-text');
        const feedbackEl = document.getElementById('form-feedback');
        const formEl = document.getElementById('register-form');
        const submitBtn = document.getElementById('submit-btn');

        const cepInput = document.getElementById('cep');
        const cepStatusEl = document.getElementById('cep-status');
        const enderecoInput = document.getElementById('endereco');
        const bairroInput = document.getElementById('bairro');
        const cidadeInput = document.getElementById('cidade');
        const estadoSelect = document.getElementById('estado');
        const ufSelect = document.getElementById('uf');
        const numeroInput = document.getElementById('numero');

        let ultimoCepConsultado = '';

        function atualizarStatusConexao(estado, texto, detalhe) {
            statusBadgeEl.dataset.status = estado;
            statusTextEl.textContent = texto;
            statusBadgeEl.title = detalhe;
        }

        function formatarCep(valor) {
            const digitos = valor.replace(/\D/g, '').slice(0, 8);
            if (digitos.length > 5) {
                return `${digitos.slice(0, 5)}-${digitos.slice(5)}`;
            }
            return digitos;
        }

        function definirLocalidadePorUf(siglaUf) {
            const siglaNormalizada = (siglaUf || '').trim().toUpperCase();
            if (ESTADOS_BRASIL[siglaNormalizada]) {
                ufSelect.value = siglaNormalizada;
                estadoSelect.value = ESTADOS_BRASIL[siglaNormalizada];
            } else {
                ufSelect.value = '';
                estadoSelect.value = '';
            }
        }

        function limparCamposEndereco() {
            enderecoInput.value = '';
            bairroInput.value = '';
            cidadeInput.value = '';
            estadoSelect.value = '';
            ufSelect.value = '';
            numeroInput.value = '';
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

                enderecoInput.value = dados.logradouro || '';
                bairroInput.value = dados.bairro || '';
                cidadeInput.value = dados.localidade || '';
                definirLocalidadePorUf(dados.uf);

                const numeroEncontrado = resolverNumeroDaCasa(cepLimpo, dados);
                if (numeroEncontrado) {
                    numeroInput.value = numeroEncontrado;
                    cepStatusEl.textContent = 'Endereço e número preenchidos automaticamente.';
                } else {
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

        ufSelect.addEventListener('change', () => {
            estadoSelect.value = ESTADOS_BRASIL[ufSelect.value] || '';
        });

        estadoSelect.addEventListener('change', () => {
            ufSelect.value = UF_POR_ESTADO[estadoSelect.value] || '';
        });

        async function verificarConexao() {
            try {
                if (typeof _supabase === 'undefined') {
                    atualizarStatusConexao(
                        'error',
                        'Desconectado',
                        'Cliente _supabase não encontrado em conectar.js'
                    );
                    return;
                }

                const { error } = await _supabase
                    .from(TABELA_USUARIO)
                    .select('login', { head: true, count: 'exact' });

                if (error) {
                    atualizarStatusConexao(
                        'error',
                        'Erro no banco',
                        `Conexão limitada ou erro de permissão: ${error.message}`
                    );
                } else {
                    atualizarStatusConexao(
                        'connected',
                        'Supabase online',
                        'Conectado à tabela usuario no Supabase.'
                    );
                }
            } catch (err) {
                atualizarStatusConexao(
                    'error',
                    'Sem conexão',
                    'Erro ao conectar ao Supabase.'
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
                const novoUsuario = {
                    login: document.getElementById('login').value.trim(),
                    email: document.getElementById('email').value.trim(),
                    cpf: document.getElementById('cpf').value.trim(),
                    cep: cepInput.value.trim(),
                    endereco: enderecoInput.value.trim(),
                    bairro: bairroInput.value.trim(),
                    cidade: cidadeInput.value.trim(),
                    estado: estadoSelect.value.trim(),
                    uf: ufSelect.value.trim().toUpperCase(),
                    numero: numeroInput.value.trim(),
                    nome: document.getElementById('nome').value.trim(),
                    fone: document.getElementById('fone').value.trim(),
                    senha: document.getElementById('password').value.trim(),
                };

                const { error } = await _supabase
                    .from(TABELA_USUARIO)
                    .insert([novoUsuario]);

                if (error) {
                    feedbackEl.textContent = `Erro ao salvar na tabela usuario: ${error.message}`;
                    return;
                }

                feedbackEl.textContent = 'Cadastro realizado com sucesso!';
                ultimoCepConsultado = '';
                cepStatusEl.textContent = 'Digite o CEP para preencher o endereço automaticamente.';
                formEl.reset();
            } catch (err) {
                feedbackEl.textContent = `Erro inesperado: ${err.message}`;
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Criar minha conta';
            }
        });