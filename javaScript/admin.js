const TABELA_PRODUTOS = 'produtos';
const TABELA_FORNECEDOR = 'fornecedor';
const TABELA_VENDAS = 'vendas';

const FALLBACK_PHOTO = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'%3E%3Crect width='120' height='120' fill='%23eafaff'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%23079fbd' font-family='Inter,sans-serif' font-size='12' font-weight='600'%3ESem foto%3C/text%3E%3C/svg%3E";

const statusBadgeEl = document.getElementById('conections-status');
const statusTextEl = document.getElementById('status-text');
const feedbackEl = document.getElementById('admin-feedback');

// Produto
const productForm = document.getElementById('product-form');
const produtoFormTitle = document.getElementById('produto-form-title');
const produtoIdInput = document.getElementById('produto-id');
const produtoNomeInput = document.getElementById('produto-nome');
const produtoPrecoInput = document.getElementById('produto-preco');
const produtoQuantidadeInput = document.getElementById('produto-quantidade');
const produtoLoteInput = document.getElementById('produto-lote');
const produtoValidadeInput = document.getElementById('produto-validade');
const produtoFornecedorSelect = document.getElementById('produto-fornecedor');
const produtoImagemInput = document.getElementById('produto-imagem');
const saveProductBtn = document.getElementById('save-product-btn');
const cancelEditBtn = document.getElementById('cancel-edit-btn');

// Fornecedor
const supplierForm = document.getElementById('supplier-form');
const fornecedorFormTitle = document.getElementById('fornecedor-form-title');
const fornecedorIdInput = document.getElementById('fornecedor-id');
const fornecedorNomeInput = document.getElementById('fornecedor-nome');
const fornecedorCnpjInput = document.getElementById('fornecedor-cnpj');
const fornecedorFoneInput = document.getElementById('fornecedor-fone');
const fornecedorEmailInput = document.getElementById('fornecedor-email');
const fornecedorCepInput = document.getElementById('fornecedor-cep');
const fornecedorEnderecoInput = document.getElementById('fornecedor-endereco');
const fornecedorBairroInput = document.getElementById('fornecedor-bairro');
const fornecedorNumeroInput = document.getElementById('fornecedor-numero');
const saveSupplierBtn = document.getElementById('save-supplier-btn');
const cancelSupplierEditBtn = document.getElementById('cancel-supplier-edit-btn');

// Venda
const saleEditSection = document.getElementById('sale-edit-section');
const saleForm = document.getElementById('sale-form');
const vendaIdInput = document.getElementById('venda-id');
const vendaProdutoSelect = document.getElementById('venda-produto');
const vendaUsuarioInput = document.getElementById('venda-usuario');
const vendaQuantidadeInput = document.getElementById('venda-quantidade');
const vendaPagamentoSelect = document.getElementById('venda-pagamento');
const vendaCupomInput = document.getElementById('venda-cupom');
const saveSaleBtn = document.getElementById('save-sale-btn');
const cancelSaleEditBtn = document.getElementById('cancel-sale-edit-btn');

// Listagens e filtros
const adminSearchInput = document.getElementById('admin-search');
const productsTbody = document.getElementById('products-tbody');
const supplierSearchInput = document.getElementById('supplier-search');
const suppliersTbody = document.getElementById('suppliers-tbody');
const saleSearchInput = document.getElementById('sale-search');
const salesTbody = document.getElementById('sales-tbody');

let produtosCache = [];
let fornecedoresCache = [];
let vendasCache = [];
let ultimoCepFornecedor = '';

function atualizarStatusConexao(estado, texto, detalhe) {
    if (statusBadgeEl) {
        statusBadgeEl.dataset.status = estado;
        if (detalhe) statusBadgeEl.title = detalhe;
    }
    if (statusTextEl) {
        statusTextEl.textContent = texto;
    }
}

function mostrarFeedback(mensagem, tipo = 'success') {
    feedbackEl.textContent = mensagem;
    feedbackEl.className = `feedback-msg ${tipo}`;
    feedbackEl.hidden = false;
}

function formatarMoeda(valor) {
    return Number(valor || 0).toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    });
}

function formatarData(dataIso) {
    if (!dataIso) return '—';
    const parte = String(dataIso).slice(0, 10);
    const [ano, mes, dia] = parte.split('-');
    if (ano && mes && dia) return `${dia}/${mes}/${ano}`;
    return parte;
}

function formatarCep(valor) {
    const digitos = String(valor || '').replace(/\D/g, '').slice(0, 8);
    if (digitos.length > 5) {
        return `${digitos.slice(0, 5)}-${digitos.slice(5)}`;
    }
    return digitos;
}

function nomeFornecedorPorId(idFornecedor) {
    if (idFornecedor === null || idFornecedor === undefined || idFornecedor === '') {
        return '—';
    }
    const found = fornecedoresCache.find((f) => String(f.id_fornecedor) === String(idFornecedor));
    return found ? found.nome : `#${idFornecedor}`;
}

function nomeProdutoPorId(idProduto) {
    if (idProduto === null || idProduto === undefined || idProduto === '') {
        return '—';
    }
    const found = produtosCache.find((p) => String(p.id_produto) === String(idProduto));
    return found ? found.produto : `Produto #${idProduto}`;
}

async function buscarCepFornecedor(cepLimpo) {
    if (cepLimpo.length !== 8 || cepLimpo === ultimoCepFornecedor) return;
    ultimoCepFornecedor = cepLimpo;

    try {
        const res = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`);
        if (!res.ok) return;
        const dados = await res.json();
        if (dados.erro) return;

        if (!fornecedorEnderecoInput.value.trim() && dados.logradouro) {
            fornecedorEnderecoInput.value = dados.logradouro;
        }
        if (!fornecedorBairroInput.value.trim() && dados.bairro) {
            fornecedorBairroInput.value = dados.bairro;
        }
    } catch (_) {
        // Ignora falha de rede do ViaCEP
    }
}

async function carregarFornecedores() {
    const { data, error } = await _supabase
        .from(TABELA_FORNECEDOR)
        .select('id_fornecedor, created_at, email, cnpj, nome, endereco, bairro, numero, fone, cep')
        .order('id_fornecedor', { ascending: true });

    if (error) {
        console.warn('Erro ao carregar fornecedores:', error.message);
        suppliersTbody.innerHTML = `<tr><td colspan="6" class="empty-td">Erro ao carregar fornecedores: ${error.message}</td></tr>`;
        return;
    }

    fornecedoresCache = data || [];
    atualizarSelectFornecedores();
    renderizarTabelaFornecedores();
}

function atualizarSelectFornecedores() {
    const valorAtual = produtoFornecedorSelect.value;

    produtoFornecedorSelect.innerHTML = '<option value="">Sem fornecedor</option>';
    for (const forn of fornecedoresCache) {
        const opt = document.createElement('option');
        opt.value = forn.id_fornecedor;
        opt.textContent = forn.nome;
        produtoFornecedorSelect.appendChild(opt);
    }

    if ([...produtoFornecedorSelect.options].some((o) => o.value === valorAtual)) {
        produtoFornecedorSelect.value = valorAtual;
    }
}

function atualizarSelectProdutosVenda() {
    const atual = vendaProdutoSelect.value;
    vendaProdutoSelect.innerHTML = '';
    for (const prod of produtosCache) {
        const opt = document.createElement('option');
        opt.value = prod.id_produto;
        opt.textContent = `${prod.produto} (#${prod.id_produto})`;
        vendaProdutoSelect.appendChild(opt);
    }
    if ([...vendaProdutoSelect.options].some((o) => o.value === atual)) {
        vendaProdutoSelect.value = atual;
    }
}

function renderizarTabelaFornecedores() {
    const termo = String(supplierSearchInput.value ?? '').trim().toLowerCase();

    const filtrados = fornecedoresCache.filter((f) => {
        const nome = String(f.nome ?? '').toLowerCase();
        const cnpj = String(f.cnpj ?? '').toLowerCase();
        const email = String(f.email ?? '').toLowerCase();
        return !termo || nome.includes(termo) || cnpj.includes(termo) || email.includes(termo);
    });

    if (filtrados.length === 0) {
        suppliersTbody.innerHTML = '<tr><td colspan="6" class="empty-td">Nenhum fornecedor encontrado.</td></tr>';
        return;
    }

    suppliersTbody.innerHTML = '';

    for (const forn of filtrados) {
        const tr = document.createElement('tr');

        const tdNome = document.createElement('td');
        tdNome.textContent = forn.nome || '—';

        const tdCnpj = document.createElement('td');
        tdCnpj.textContent = forn.cnpj || '—';

        const tdEmail = document.createElement('td');
        tdEmail.textContent = forn.email || '—';

        const tdFone = document.createElement('td');
        tdFone.textContent = forn.fone || '—';

        const tdEndereco = document.createElement('td');
        const ruaNum = [forn.endereco, forn.numero].filter(Boolean).join(', ');
        const bairroCep = [forn.bairro, forn.cep].filter(Boolean).join(' • ');
        tdEndereco.innerHTML = `
            ${ruaNum || '—'}
            ${bairroCep ? `<span class="sub-line">${bairroCep}</span>` : ''}
        `;

        const tdAcoes = document.createElement('td');
        const acoesDiv = document.createElement('div');
        acoesDiv.className = 'action-btns';

        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'edit-btn';
        editBtn.textContent = 'Editar';
        editBtn.addEventListener('click', () => iniciarEdicaoFornecedor(forn));

        const deleteBtn = document.createElement('button');
        deleteBtn.type = 'button';
        deleteBtn.className = 'delete-btn';
        deleteBtn.textContent = 'Remover';
        deleteBtn.addEventListener('click', () => removerFornecedor(forn));

        acoesDiv.append(editBtn, deleteBtn);
        tdAcoes.appendChild(acoesDiv);

        tr.append(tdNome, tdCnpj, tdEmail, tdFone, tdEndereco, tdAcoes);
        suppliersTbody.appendChild(tr);
    }
}

function iniciarEdicaoFornecedor(forn) {
    fornecedorIdInput.value = forn.id_fornecedor;
    fornecedorNomeInput.value = forn.nome || '';
    fornecedorCnpjInput.value = forn.cnpj || '';
    fornecedorFoneInput.value = forn.fone || '';
    fornecedorEmailInput.value = forn.email || '';
    fornecedorCepInput.value = forn.cep || '';
    fornecedorEnderecoInput.value = forn.endereco || '';
    fornecedorBairroInput.value = forn.bairro || '';
    fornecedorNumeroInput.value = forn.numero || '';

    fornecedorFormTitle.textContent = `Editando fornecedor #${forn.id_fornecedor}`;
    saveSupplierBtn.textContent = 'Atualizar fornecedor';
    cancelSupplierEditBtn.hidden = false;
    fornecedorNomeInput.focus();
}

function resetarFormularioFornecedor() {
    fornecedorIdInput.value = '';
    supplierForm.reset();
    ultimoCepFornecedor = '';
    fornecedorFormTitle.textContent = 'Cadastrar fornecedor';
    saveSupplierBtn.textContent = 'Cadastrar fornecedor';
    cancelSupplierEditBtn.hidden = true;
}

async function salvarFornecedor(event) {
    event.preventDefault();
    saveSupplierBtn.disabled = true;

    const idEdicao = fornecedorIdInput.value.trim();
    const payload = {
        nome: fornecedorNomeInput.value.trim(),
        cnpj: fornecedorCnpjInput.value.trim() || null,
        fone: fornecedorFoneInput.value.trim() || null,
        email: fornecedorEmailInput.value.trim() || null,
        cep: fornecedorCepInput.value.trim() || null,
        endereco: fornecedorEnderecoInput.value.trim() || null,
        bairro: fornecedorBairroInput.value.trim() || null,
        numero: fornecedorNumeroInput.value.trim() || null
    };

    try {
        if (idEdicao) {
            const { error } = await _supabase
                .from(TABELA_FORNECEDOR)
                .update(payload)
                .eq('id_fornecedor', idEdicao);

            if (error) throw error;
            mostrarFeedback('Fornecedor atualizado com sucesso!', 'success');
        } else {
            const { error } = await _supabase
                .from(TABELA_FORNECEDOR)
                .insert([payload]);

            if (error) throw error;
            mostrarFeedback('Fornecedor cadastrado com sucesso!', 'success');
        }

        resetarFormularioFornecedor();
        await carregarFornecedores();
        renderizarTabelaProdutos();
    } catch (err) {
        console.error('Erro ao salvar fornecedor:', err);
        mostrarFeedback(`Erro ao salvar fornecedor: ${err?.message || 'verifique o console'}`, 'error');
    } finally {
        saveSupplierBtn.disabled = false;
    }
}

async function removerFornecedor(forn) {
    const confirmar = window.confirm(`Deseja remover o fornecedor "${forn.nome}"?`);
    if (!confirmar) return;

    try {
        const { error } = await _supabase
            .from(TABELA_FORNECEDOR)
            .delete()
            .eq('id_fornecedor', forn.id_fornecedor);

        if (error) throw error;

        if (String(fornecedorIdInput.value) === String(forn.id_fornecedor)) {
            resetarFormularioFornecedor();
        }

        mostrarFeedback('Fornecedor removido com sucesso!', 'success');
        await carregarFornecedores();
        renderizarTabelaProdutos();
    } catch (err) {
        console.error('Erro ao remover fornecedor:', err);
        mostrarFeedback(`Erro ao remover fornecedor: ${err?.message || 'pode haver produtos vinculados'}`, 'error');
    }
}

async function carregarVendas() {
    const { data, error } = await _supabase
        .from(TABELA_VENDAS)
        .select('id_vendas, created_at, id_usuario, id_produto, quantidade, cupom, forma_pagamento')
        .order('id_vendas', { ascending: false });

    if (error) {
        console.warn('Erro ao carregar vendas:', error.message);
        salesTbody.innerHTML = `<tr><td colspan="8" class="empty-td">Erro ao carregar vendas: ${error.message}</td></tr>`;
        return;
    }

    vendasCache = data || [];
    atualizarSelectProdutosVenda();
    renderizarTabelaVendas();
}

function renderizarTabelaVendas() {
    const termo = String(saleSearchInput?.value ?? '').trim().toLowerCase();

    const filtradas = vendasCache.filter((v) => {
        const nomeProd = String(nomeProdutoPorId(v.id_produto) ?? '').toLowerCase();
        const cupom = String(v.cupom ?? '').toLowerCase();
        const pagto = String(v.forma_pagamento ?? '').toLowerCase();
        const idStr = String(v.id_vendas ?? '');
        return !termo || nomeProd.includes(termo) || cupom.includes(termo) || pagto.includes(termo) || idStr.includes(termo);
    });

    if (filtradas.length === 0) {
        salesTbody.innerHTML = '<tr><td colspan="8" class="empty-td">Nenhuma venda encontrada.</td></tr>';
        return;
    }

    salesTbody.innerHTML = '';

    for (const venda of filtradas) {
        const tr = document.createElement('tr');

        const tdId = document.createElement('td');
        tdId.textContent = `#${venda.id_vendas}`;

        const tdData = document.createElement('td');
        tdData.textContent = venda.created_at
            ? new Date(venda.created_at).toLocaleString('pt-BR')
            : '—';

        const tdUsuario = document.createElement('td');
        tdUsuario.textContent = venda.id_usuario ?? '—';

        const tdProduto = document.createElement('td');
        tdProduto.textContent = nomeProdutoPorId(venda.id_produto);

        const tdQtd = document.createElement('td');
        tdQtd.textContent = String(venda.quantidade ?? 0);

        const tdPagto = document.createElement('td');
        tdPagto.textContent = venda.forma_pagamento || '—';

        const tdCupom = document.createElement('td');
        tdCupom.textContent = venda.cupom || '—';

        const tdAcoes = document.createElement('td');
        const acoesDiv = document.createElement('div');
        acoesDiv.className = 'action-btns';

        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'edit-btn';
        editBtn.textContent = 'Editar';
        editBtn.addEventListener('click', () => iniciarEdicaoVenda(venda));

        const deleteBtn = document.createElement('button');
        deleteBtn.type = 'button';
        deleteBtn.className = 'delete-btn';
        deleteBtn.textContent = 'Remover';
        deleteBtn.addEventListener('click', () => removerVenda(venda));

        acoesDiv.append(editBtn, deleteBtn);
        tdAcoes.appendChild(acoesDiv);

        tr.append(tdId, tdData, tdUsuario, tdProduto, tdQtd, tdPagto, tdCupom, tdAcoes);
        salesTbody.appendChild(tr);
    }
}

function iniciarEdicaoVenda(venda) {
    atualizarSelectProdutosVenda();
    vendaIdInput.value = venda.id_vendas;
    vendaProdutoSelect.value = venda.id_produto ?? '';
    vendaUsuarioInput.value = venda.id_usuario ?? '';
    vendaQuantidadeInput.value = venda.quantidade ?? 1;
    vendaPagamentoSelect.value = venda.forma_pagamento || 'Pix';
    vendaCupomInput.value = venda.cupom || '';

    saleEditSection.hidden = false;
    vendaQuantidadeInput.focus();
}

function resetarEdicaoVenda() {
    vendaIdInput.value = '';
    saleForm.reset();
    saleEditSection.hidden = true;
}

async function salvarEdicaoVenda(event) {
    event.preventDefault();
    const idVenda = vendaIdInput.value.trim();
    if (!idVenda) return;

    saveSaleBtn.disabled = true;

    const payload = {
        id_produto: vendaProdutoSelect.value ? Number(vendaProdutoSelect.value) : null,
        id_usuario: vendaUsuarioInput.value.trim() ? Number(vendaUsuarioInput.value.trim()) : null,
        quantidade: Number(vendaQuantidadeInput.value),
        forma_pagamento: vendaPagamentoSelect.value,
        cupom: vendaCupomInput.value.trim() ? vendaCupomInput.value.trim().toUpperCase() : null
    };

    try {
        const { error } = await _supabase
            .from(TABELA_VENDAS)
            .update(payload)
            .eq('id_vendas', idVenda);

        if (error) throw error;

        mostrarFeedback(`Venda #${idVenda} atualizada com sucesso!`, 'success');
        resetarEdicaoVenda();
        await carregarVendas();
    } catch (err) {
        console.error('Erro ao atualizar venda:', err);
        mostrarFeedback(`Erro ao atualizar venda: ${err?.message || 'verifique o console'}`, 'error');
    } finally {
        saveSaleBtn.disabled = false;
    }
}

async function removerVenda(venda) {
    const confirmar = window.confirm(`Deseja remover a venda #${venda.id_vendas}?`);
    if (!confirmar) return;

    try {
        const { error } = await _supabase
            .from(TABELA_VENDAS)
            .delete()
            .eq('id_vendas', venda.id_vendas);

        if (error) throw error;

        if (String(vendaIdInput.value) === String(venda.id_vendas)) {
            resetarEdicaoVenda();
        }

        mostrarFeedback(`Venda #${venda.id_vendas} removida!`, 'success');
        await carregarVendas();
    } catch (err) {
        console.error('Erro ao remover venda:', err);
        mostrarFeedback(`Erro ao remover venda: ${err?.message || 'verifique o console'}`, 'error');
    }
}

async function carregarProdutos() {
    atualizarStatusConexao('checking', 'Conectando...', 'Carregando dados do Supabase...');

    try {
        await carregarFornecedores();

        const { data, error } = await _supabase
            .from(TABELA_PRODUTOS)
            .select('id_produto, created_at, produto, quantidade, lote, validade, id_fornecedor, imagem, preco')
            .order('id_produto', { ascending: true });

        if (error) throw error;

        produtosCache = data || [];
        atualizarStatusConexao('connected', 'Conectado', 'Conexão com o Supabase funcionando');
        renderizarTabelaProdutos();
        await carregarVendas();
    } catch (err) {
        console.error('Erro ao carregar produtos:', err);
        atualizarStatusConexao('error', 'Sem conexão', err?.message || 'Falha na conexão');
        productsTbody.innerHTML = `<tr><td colspan="8" class="empty-td">Erro ao carregar produtos: ${err?.message || 'verifique o console'}</td></tr>`;
    }
}

function renderizarTabelaProdutos() {
    const termo = String(adminSearchInput.value ?? '').trim().toLowerCase();

    const filtrados = produtosCache.filter((p) => {
        const nome = String(p.produto ?? '').toLowerCase();
        const lote = String(p.lote ?? '').toLowerCase();
        return !termo || nome.includes(termo) || lote.includes(termo);
    });

    if (filtrados.length === 0) {
        productsTbody.innerHTML = '<tr><td colspan="8" class="empty-td">Nenhum produto encontrado.</td></tr>';
        return;
    }

    productsTbody.innerHTML = '';

    for (const item of filtrados) {
        const tr = document.createElement('tr');

        const tdImg = document.createElement('td');
        const img = document.createElement('img');
        img.className = 'thumb-img';
        img.src = item.imagem || FALLBACK_PHOTO;
        img.alt = item.produto || 'Produto';
        img.addEventListener('error', () => {
            img.src = FALLBACK_PHOTO;
        }, { once: true });
        tdImg.appendChild(img);

        const tdNome = document.createElement('td');
        tdNome.textContent = item.produto || '—';

        const tdPreco = document.createElement('td');
        tdPreco.textContent = formatarMoeda(item.preco);

        const tdQtd = document.createElement('td');
        tdQtd.textContent = String(item.quantidade ?? 0);

        const tdLote = document.createElement('td');
        tdLote.textContent = item.lote ?? '—';

        const tdValidade = document.createElement('td');
        tdValidade.textContent = formatarData(item.validade);

        const tdForn = document.createElement('td');
        tdForn.textContent = nomeFornecedorPorId(item.id_fornecedor);

        const tdAcoes = document.createElement('td');
        const acoesDiv = document.createElement('div');
        acoesDiv.className = 'action-btns';

        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'edit-btn';
        editBtn.textContent = 'Editar';
        editBtn.addEventListener('click', () => iniciarEdicaoProduto(item));

        const deleteBtn = document.createElement('button');
        deleteBtn.type = 'button';
        deleteBtn.className = 'delete-btn';
        deleteBtn.textContent = 'Remover';
        deleteBtn.addEventListener('click', () => removerProduto(item));

        acoesDiv.append(editBtn, deleteBtn);
        tdAcoes.appendChild(acoesDiv);

        tr.append(tdImg, tdNome, tdPreco, tdQtd, tdLote, tdValidade, tdForn, tdAcoes);
        productsTbody.appendChild(tr);
    }
}

function iniciarEdicaoProduto(item) {
    produtoIdInput.value = item.id_produto;
    produtoNomeInput.value = item.produto || '';
    produtoPrecoInput.value = item.preco ?? '';
    produtoQuantidadeInput.value = item.quantidade ?? 0;
    produtoLoteInput.value = item.lote ?? '';
    produtoValidadeInput.value = item.validade ? String(item.validade).slice(0, 10) : '';
    produtoFornecedorSelect.value = item.id_fornecedor ?? '';
    produtoImagemInput.value = item.imagem || '';

    produtoFormTitle.textContent = `Editando produto #${item.id_produto}`;
    saveProductBtn.textContent = 'Atualizar produto';
    cancelEditBtn.hidden = false;
    produtoNomeInput.focus();
}

function resetarFormularioProduto() {
    produtoIdInput.value = '';
    productForm.reset();
    produtoFormTitle.textContent = 'Adicionar produto';
    saveProductBtn.textContent = 'Salvar produto';
    cancelEditBtn.hidden = true;
}

async function salvarProduto(event) {
    event.preventDefault();
    saveProductBtn.disabled = true;

    const idEdicao = produtoIdInput.value.trim();
    const payload = {
        produto: produtoNomeInput.value.trim(),
        preco: Number(produtoPrecoInput.value),
        quantidade: Number(produtoQuantidadeInput.value),
        lote: produtoLoteInput.value.trim() || null,
        validade: produtoValidadeInput.value || null,
        id_fornecedor: produtoFornecedorSelect.value ? Number(produtoFornecedorSelect.value) : null,
        imagem: produtoImagemInput.value.trim() || null
    };

    try {
        if (idEdicao) {
            const { error } = await _supabase
                .from(TABELA_PRODUTOS)
                .update(payload)
                .eq('id_produto', idEdicao);

            if (error) throw error;
            mostrarFeedback('Produto atualizado com sucesso!', 'success');
        } else {
            const { error } = await _supabase
                .from(TABELA_PRODUTOS)
                .insert([payload]);

            if (error) throw error;
            mostrarFeedback('Produto adicionado ao estoque!', 'success');
        }

        resetarFormularioProduto();
        await carregarProdutos();
    } catch (err) {
        console.error('Erro ao salvar produto:', err);
        mostrarFeedback(`Erro ao salvar produto: ${err?.message || 'verifique o console'}`, 'error');
    } finally {
        saveProductBtn.disabled = false;
    }
}

async function removerProduto(item) {
    const confirmar = window.confirm(`Deseja realmente remover o produto "${item.produto}"?`);
    if (!confirmar) return;

    try {
        const { error } = await _supabase
            .from(TABELA_PRODUTOS)
            .delete()
            .eq('id_produto', item.id_produto);

        if (error) throw error;

        if (String(produtoIdInput.value) === String(item.id_produto)) {
            resetarFormularioProduto();
        }

        mostrarFeedback('Produto removido com sucesso!', 'success');
        await carregarProdutos();
    } catch (err) {
        console.error('Erro ao remover produto:', err);
        mostrarFeedback(`Erro ao remover produto: ${err?.message || 'verifique o console'}`, 'error');
    }
}

fornecedorCepInput.addEventListener('input', () => {
    fornecedorCepInput.value = formatarCep(fornecedorCepInput.value);
    const limpo = fornecedorCepInput.value.replace(/\D/g, '');
    if (limpo.length === 8) {
        buscarCepFornecedor(limpo);
    } else if (limpo.length < 8) {
        ultimoCepFornecedor = '';
    }
});

productForm.addEventListener('submit', salvarProduto);
cancelEditBtn.addEventListener('click', resetarFormularioProduto);
supplierForm.addEventListener('submit', salvarFornecedor);
cancelSupplierEditBtn.addEventListener('click', resetarFormularioFornecedor);
saleForm.addEventListener('submit', salvarEdicaoVenda);
cancelSaleEditBtn.addEventListener('click', resetarEdicaoVenda);
adminSearchInput.addEventListener('input', renderizarTabelaProdutos);
supplierSearchInput.addEventListener('input', renderizarTabelaFornecedores);
saleSearchInput.addEventListener('input', renderizarTabelaVendas);

carregarProdutos();