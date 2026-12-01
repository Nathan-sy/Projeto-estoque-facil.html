 
 //  Consulta login e senha na tabela usuario ao submeter o formulário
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

                    mostrarMensagem('Login realizado com sucesso! Redirecionando...', false);

                    setTimeout(() => {
                        window.location.href = 'dashboard.html';
                    }, 800);
                } catch (err) {
                    console.error('Erro inesperado no login:', err);
                    mostrarMensagem('Falha de comunicação com o servidor.');
                } finally {
                    btnEntrar.disabled = false;
                    btnEntrar.textContent = 'Entrar na conta';
                }
            });