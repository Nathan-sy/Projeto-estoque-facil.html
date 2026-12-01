  const TABELA_USUARIO = 'usuario';

        const statusBadgeEl = document.getElementById('conections-status');
        const statusTextEl = document.getElementById('status-text');
        const feedbackEl = document.getElementById('form-feedback');
        const formEl = document.getElementById('register-form');
        const submitBtn = document.getElementById('submit-btn');

        function atualizarStatusConexao(estado, texto, detalhe) {
            statusBadgeEl.dataset.status = estado;
            statusTextEl.textContent = texto;
            statusBadgeEl.title = detalhe;
        }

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
                    endereco: document.getElementById('endereco').value.trim(),
                    nome: document.getElementById('nome').value.trim(),
                    bairro: document.getElementById('bairro').value.trim(),
                    numero: document.getElementById('numero').value.trim(),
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
                formEl.reset();
            } catch (err) {
                feedbackEl.textContent = `Erro inesperado: ${err.message}`;
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Criar minha conta';
            }
        });