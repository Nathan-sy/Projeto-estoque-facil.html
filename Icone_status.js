 /*async function inicializarLogin() {
            const icone = document.getElementById('icone-status-supabase');
            const texto = document.getElementById('texto-status-supabase');
            const form = document.getElementById('login-form');
            const mensagem = document.getElementById('mensagem-login');
            const btnEntrar = document.getElementById('btn-entrar');

            function setStatus(conectado, detalhe = '') {
                if (conectado) {
                    icone.style.background = '#16a34a';
                    texto.textContent = 'Conectado';
                    texto.style.color = '#15803d';
                } else {
                    icone.style.background = '#dc2626';
                    texto.textContent = detalhe ? `Desconectado (${detalhe})` : 'Desconectado';
                    texto.style.color = '#b91c1c';
                }
            }

            function mostrarMensagem(textoMsg, erro = true) {
                mensagem.textContent = textoMsg;
                mensagem.style.color = erro ? '#dc2626' : '#15803d';
            }

            if (typeof _supabase === 'undefined') {
                setStatus(false, 'cliente');
                return;
            }
            try {
                const { error } = await _supabase
                    .from('usuario')
                    .select('*')
                    .limit(1);

                if (error) {
                    console.error('Erro ao testar tabela usuario:', error);
                    setStatus(false, error.code || 'erro');
                } else {
                    setStatus(true);
                }
            } catch (err) {
                console.error('Falha na conexão com Supabase:', err);
                setStatus(false, 'rede');
            }
        }