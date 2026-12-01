 const TABELA_PRODUTO = 'produtos';
        const TABELA_FORNECEDOR = 'fornecedor';

        const statusBadgeEl = document.getElementById('conections-status');
        const statusTextEl = document.getElementById('status-text');
        const feedbackEl = document.getElementById('form-feedback');
        const formEl = document.getElementById('product-form');
        const submitBtn = document.getElementById('submit-btn');

        const produtoInput = document.getElementById('produto');
        const quantidadeInput = document.getElementById('quantidade');
        const loteInput = document.getElementById('lote');
        const validadeInput = document.getElementById('validade');
        const fornecedorSelect = document.getElementById('id_fornecedor');
        const precoInput = document.getElementById('preco');
        const imagemInput = document.getElementById('imagem');
        const previewBoxEl = document.getElementById('image-preview-box');
        const previewImgEl = document.getElementById('image-preview');
        const previewErrorEl = document.getElementById('image-preview-error');

        function atualizarPreviaImagem() {
            const url = imagemInput.value.trim();

            if (!url) {
                previewBoxEl.classList.remove('visible');
                previewImgEl.removeAttribute('src');
                previewImgEl.style.display = 'none';
                previewErrorEl.textContent = '';
                return;
            }

            try {
                const parsed = new URL(url);
                if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
                    throw new Error('Protocolo inválido');
                }
                previewBoxEl.classList.add('visible');
                previewErrorEl.textContent = '';
                previewImgEl.style.display = 'block';
                previewImgEl.src = url;
            } catch {
                previewBoxEl.classList.add('visible');
                previewImgEl.style.display = 'none';
                previewImgEl.removeAttribute('src');
                previewErrorEl.textContent = 'URL inválida. Use um endereço que comece com http:// ou https://.';
            }
        }

        imagemInput.addEventListener('input', atualizarPreviaImagem);

        previewImgEl.addEventListener('error', () => {
            if (!imagemInput.value.trim()) return;
            previewImgEl.style.display = 'none';
            previewErrorEl.textContent = 'Não foi possível carregar a imagem dessa URL.';
        });

        previewImgEl.addEventListener('load', () => {
            previewErrorEl.textContent = '';
            previewImgEl.style.display = 'block';
        });

        function setFeedback(tipo, mensagem) {
            feedbackEl.className = tipo || '';
            feedbackEl.textContent = mensagem || '';
        }

        function atualizarStatusConexao(estado, texto, detalhe) {
            statusBadgeEl.dataset.status = estado;
            statusTextEl.textContent = texto;
            statusBadgeEl.title = detalhe;
        }

        async function carregarFornecedores() {
            fornecedorSelect.disabled = true;
            fornecedorSelect.innerHTML = '<option value="" disabled selected>Buscando fornecedores cadastrados...</option>';

            if (typeof _supabase === 'undefined') {
                fornecedorSelect.innerHTML = '<option value="" disabled selected>Cliente _supabase não encontrado</option>';
                return;
            }

            try {
                const { data, error } = await _supabase
                    .from(TABELA_FORNECEDOR)
                    .select('id_fornecedor, nome, cnpj')
                    .order('nome', { ascending: true });

                if (error) {
                    fornecedorSelect.innerHTML = '<option value="" disabled selected>Erro ao carregar fornecedores</option>';
                    setFeedback('error', `Não foi possível carregar os fornecedores: ${error.message}`);
                    return;
                }

                if (!data || data.length === 0) {
                    fornecedorSelect.innerHTML = '<option value="" disabled selected>Nenhum fornecedor cadastrado na tabela</option>';
                    return;
                }

                fornecedorSelect.innerHTML = '<option value="" disabled selected>Selecione um fornecedor</option>';

                for (const fornecedor of data) {
                    const option = document.createElement('option');
                    option.value = String(fornecedor.id_fornecedor);
                    option.textContent = fornecedor.cnpj
                        ? `${fornecedor.nome} (${fornecedor.cnpj})`
                        : fornecedor.nome;
                    fornecedorSelect.appendChild(option);
                }

                fornecedorSelect.disabled = false;
            } catch (err) {
                fornecedorSelect.innerHTML = '<option value="" disabled selected>Erro de conexão com fornecedores</option>';
                setFeedback('error', `Erro ao buscar fornecedores: ${err.message}`);
            }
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
                    .from(TABELA_PRODUTO)
                    .select('produto', { head: true, count: 'exact' });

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
                        'Conectado às tabelas produtos e fornecedor no Supabase.'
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

        function normalizarIdFornecedor(valor) {
            if (/^\d+$/.test(valor)) {
                return Number.parseInt(valor, 10);
            }
            return valor;
        }

        verificarConexao();
        carregarFornecedores();

        formEl.addEventListener('submit', async (event) => {
            event.preventDefault();
            setFeedback('', '');

            const quantidade = Number.parseInt(quantidadeInput.value, 10);
            const preco = Number.parseFloat(precoInput.value);
            const imagemUrl = imagemInput.value.trim();

            if (!fornecedorSelect.value) {
                setFeedback('error', 'Selecione um fornecedor cadastrado.');
                fornecedorSelect.focus();
                return;
            }

            if (Number.isNaN(quantidade) || quantidade < 0) {
                setFeedback('error', 'Informe uma quantidade válida (0 ou maior).');
                quantidadeInput.focus();
                return;
            }

            if (Number.isNaN(preco) || preco < 0) {
                setFeedback('error', 'Informe um preço válido.');
                precoInput.focus();
                return;
            }

            if (imagemUrl) {
                try {
                    const parsed = new URL(imagemUrl);
                    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
                        throw new Error('Protocolo inválido');
                    }
                } catch {
                    setFeedback('error', 'Informe uma URL de imagem válida (http:// ou https://).');
                    imagemInput.focus();
                    return;
                }
            }

            submitBtn.disabled = true;
            submitBtn.textContent = 'Cadastrando...';

            try {
                const novoProduto = {
                    produto: produtoInput.value.trim(),
                    quantidade,
                    validade: validadeInput.value,
                    lote: loteInput.value.trim(),
                    id_fornecedor: normalizarIdFornecedor(fornecedorSelect.value),
                    preco,
                    imagem: imagemUrl || null,
                };

                const { error } = await _supabase
                    .from(TABELA_PRODUTO)
                    .insert([novoProduto]);

                if (error) {
                    setFeedback('error', `Erro ao salvar na tabela produtos: ${error.message}`);
                    return;
                }

                setFeedback('success', 'Produto cadastrado com sucesso!');
                formEl.reset();
                atualizarPreviaImagem();
                await carregarFornecedores();
            } catch (err) {
                setFeedback('error', `Erro inesperado: ${err.message}`);
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Cadastrar produto';
            }
        });