(async function inicializarLogin() {
    const icone = document.getElementById('icone-status-supabase');
    const texto = document.getElementById('texto-status-supabase');
    const form = document.getElementById('login-form');
    const mensagem = document.getElementById('mensagem-login');
    const btnEntrar = document.getElementById('btn-entrar');

    // Ajuste os caminhos se o login.html estiver em outra pasta
    const ROTA_CLIENTE = './index.html';
    const ROTA_ADMIN = './admin.html';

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

    // 1. Testa a conexão inicial com a tabela usuario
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

    // 2. Consulta login e senha na tabela usuario ao submeter o formulário
    form.addEventListener('submit', async function (event) {
        event.preventDefault();

        const loginValor = document.getElementById('login').value.trim();
        const senhaValor = document.getElementById('password').value;

        if (!loginValor || !senhaValor) {
            mostrarMensagem('Preencha o login e a senha.');
            return;
        }

        btnEntrar.disabled = true;
        btnEntrar.textContent = 'Entrando...';
        mensagem.textContent = '';

        try {
            const { data, error } = await _supabase
                .from('usuario')
                .select('*')
                .eq('login', loginValor)
                .eq('senha', senhaValor)
                .limit(1);

            if (error) {
                console.error('Erro ao consultar usuario:', error);
                mostrarMensagem('Erro ao consultar o banco de dados.');
                return;
            }

            if (!data || data.length === 0) {
                mostrarMensagem('Login ou senha inválidos.');
                return;
            }

            const usuarioEncontrado = { ...data[0] };
            delete usuarioEncontrado.senha;
            localStorage.setItem('usuarioLogado', JSON.stringify(usuarioEncontrado));

            const perfil = String(usuarioEncontrado.perfil || '')
                .trim()
                .toLowerCase();

            let destino = '';
            if (perfil === 'admin' || perfil === 'adm' || perfil === 'administrador') {
                destino = ROTA_ADMIN;
            } else if (perfil === 'cliente' || perfil === 'user' || perfil === 'usuario') {
                destino = ROTA_CLIENTE;
            } else {
                mostrarMensagem(`Perfil "${usuarioEncontrado.perfil || 'não definido'}" não reconhecido.`);
                return;
            }

            mostrarMensagem('Login realizado com sucesso! Redirecionando...', false);

            setTimeout(() => {
                window.location.href = destino;
            }, 800);
        } catch (err) {
            console.error('Erro inesperado no login:', err);
            mostrarMensagem('Falha de comunicação com o servidor.');
        } finally {
            btnEntrar.disabled = false;
            btnEntrar.textContent = 'Entrar na conta';
        }
    });
})();