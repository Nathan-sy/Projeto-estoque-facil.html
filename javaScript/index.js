const ROTA_LOGIN = 'login.html';
const ROTA_CADASTRO = 'cadastro.html';
const TABELA_PRODUTOS = 'produtos';
const TABELA_VENDAS = 'vendas';

const FALLBACK_PHOTO = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='240' viewBox='0 0 400 240'%3E%3Crect width='400' height='240' fill='%23eafaff'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%23079fbd' font-family='Inter,sans-serif' font-size='16' font-weight='600'%3ESem foto%3C/text%3E%3C/svg%3E";

const statusBadge = document.getElementById('conections-status');
const statusText = document.getElementById('status-text');
const authArea = document.getElementById('auth-area');
const storeSubtitle = document.getElementById('store-subtitle');
const productsGrid = document.getElementById('products-grid');
const searchInput = document.getElementById('search-input');
const feedbackMsg = document.getElementById('store-feedback');

const cartOverlay = document.getElementById('cart-overlay');
const closeCartBtn = document.getElementById('close-cart-btn');
const cartItemsEl = document.getElementById('cart-items');
const cartTotalEl = document.getElementById('cart-total');
const formaPagamentoSelect = document.getElementById('forma-pagamento');
const cupomInput = document.getElementById('cupom-input');
const buyBtn = document.getElementById('buy-btn');

let produtos = [];
let carrinho = [];

function obterUsuarioLogado() {
    try {
        const bruto = localStorage.getItem('usuarioLogado');
        if (!bruto) return null;
        const parsed = JSON.parse(bruto);
        return parsed && typeof parsed === 'object' ? parsed : null;
    } catch (_) {
        return null;
    }
}

function renderizarBarraUsuario() {
    const usuario = obterUsuarioLogado();

    if (usuario) {
        const nomeExibido = usuario.nome || usuario.login || 'Cliente';
        storeSubtitle.textContent = `Olá, ${nomeExibido}! Selecione os produtos e finalize sua compra.`;
        authArea.innerHTML = `
            <span class="user-greeting">Olá, <strong>${nomeExibido}</strong></span>
            <button type="button" id="logout-btn" class="secondary-link">Sair</button>
            <button type="button" id="open-cart-btn" class="cart-btn">
                Carrinho (<span id="cart-count">0</span>)
            </button>
        `;

        document.getElementById('logout-btn').addEventListener('click', () => {
            localStorage.removeItem('usuarioLogado');
            carrinho = [];
            renderizarBarraUsuario();
            mostrarAviso('Você saiu da conta. Faça login ou cadastre-se para comprar.', 'error');
        });
    } else {
        storeSubtitle.textContent = 'Você pode ver todos os produtos, mas precisa fazer login ou se cadastrar para comprar.';
        authArea.innerHTML = `
            <a href="${ROTA_LOGIN}" class="secondary-link">Entrar</a>
            <a href="${ROTA_CADASTRO}" class="secondary-link">Cadastrar</a>
            <button type="button" id="open-cart-btn" class="cart-btn">
                Carrinho (<span id="cart-count">0</span>)
            </button>
        `;
    }

    document.getElementById('open-cart-btn').addEventListener('click', () => {
        cartOverlay.hidden = false;
    });
    renderizarCarrinho();
}

function exigirLoginParaComprar() {
    if (obterUsuarioLogado()) return true;

    mostrarAviso('Para comprar, faça login ou crie uma conta. Redirecionando...', 'error');
    setTimeout(() => {
        window.location.href = ROTA_LOGIN;
    }, 900);
    return false;
}

function atualizarStatusConexao(estado, texto, titulo) {
    if (statusBadge) {
        statusBadge.dataset.status = estado;
        if (titulo) statusBadge.title = titulo;
    }
    if (statusText) {
        statusText.textContent = texto;
    }
}

function mostrarAviso(texto, tipo = 'success') {
    feedbackMsg.textContent = texto;
    feedbackMsg.className = `feedback-msg ${tipo}`;
    feedbackMsg.hidden = false;
}

function formatarMoeda(valor) {
    return Number(valor || 0).toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    });
}

function pegarQuantidade(item) {
    return Number(item.quantidade ?? 0);
}

function pegarFoto(item) {
    return item.imagem || FALLBACK_PHOTO;
}

function isProdutoAtivo(item) {
    return item.status === true;
}

async function carregarProdutos() {
    atualizarStatusConexao('checking', 'Conectando...', 'Consultando tabela produtos no Supabase...');

    try {
        const { data, error } = await _supabase
            .from(TABELA_PRODUTOS)
            .select('id_produto, created_at, produto, quantidade, lote, validade, id_fornecedor, imagem, preco, status')
            .order('id_produto', { ascending: true });

        if (error) throw error;

        produtos = data || [];
        atualizarStatusConexao('connected', 'Conectado', 'Conexão com o Supabase funcionando');
        renderizarProdutos();
    } catch (erro) {
        console.error('Falha ao carregar produtos:', erro);
        const detalhe = erro?.message ? `Erro: ${erro.message}` : 'Falha na conexão';
        atualizarStatusConexao('error', 'Sem conexão', detalhe);
        productsGrid.innerHTML = `<p class="empty-msg">Não foi possível carregar os produtos (${erro?.message || 'verifique o console'}).</p>`;
    }
}

function renderizarProdutos() {
    const termo = String(searchInput.value ?? '').trim().toLowerCase();
    const filtrados = produtos.filter((p) => {
        const ativo = isProdutoAtivo(p);
        const correspondeBusca = String(p.produto ?? '').toLowerCase().includes(termo);
        return ativo && correspondeBusca;
    });

    if (filtrados.length === 0) {
        productsGrid.innerHTML = '<p class="empty-msg">Nenhum produto ativo encontrado.</p>';
        return;
    }

    productsGrid.innerHTML = '';

    for (const item of filtrados) {
        const qtdDisponivel = pegarQuantidade(item);
        const semEstoque = qtdDisponivel <= 0;
        const fotoUrl = pegarFoto(item);

        const card = document.createElement('article');
        card.className = 'product-card';

        const img = document.createElement('img');
        img.className = 'product-photo';
        img.src = fotoUrl;
        img.alt = item.produto || 'Produto';
        img.loading = 'lazy';
        img.addEventListener('error', () => {
            img.src = FALLBACK_PHOTO;
        }, { once: true });

        const info = document.createElement('div');
        info.innerHTML = `
            <h3 class="product-name">${item.produto || 'Produto sem nome'}</h3>
            <p class="product-price">${formatarMoeda(item.preco)}</p>
            <p class="product-qty ${semEstoque ? 'empty' : ''}">
                ${semEstoque ? 'Esgotado (0 un.)' : `Quantidade disponível: ${qtdDisponivel}`}
            </p>
        `;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'register-button';
        btn.textContent = semEstoque ? 'Sem estoque' : 'Comprar / Adicionar';
        btn.disabled = semEstoque;
        btn.addEventListener('click', () => {
            if (!exigirLoginParaComprar()) return;
            adicionarAoCarrinho(item);
        });

        card.appendChild(img);
        card.appendChild(info);
        card.appendChild(btn);
        productsGrid.appendChild(card);
    }
}

function adicionarAoCarrinho(item) {
    feedbackMsg.hidden = true;
    const maxQtd = pegarQuantidade(item);
    const existente = carrinho.find((c) => String(c.id_produto) === String(item.id_produto));
    const qtdAtual = existente ? existente.qtd : 0;

    if (qtdAtual + 1 > maxQtd) {
        mostrarAviso(`Limite de estoque atingido para "${item.produto}".`, 'error');
        return;
    }

    if (existente) {
        existente.qtd += 1;
    } else {
        carrinho.push({
            id_produto: item.id_produto,
            produto: item.produto,
            preco: Number(item.preco || 0),
            quantidade_estoque: maxQtd,
            qtd: 1
        });
    }

    renderizarCarrinho();
    cartOverlay.hidden = false;
}

function alterarQuantidade(idProduto, delta) {
    const idx = carrinho.findIndex((c) => String(c.id_produto) === String(idProduto));
    if (idx === -1) return;

    const item = carrinho[idx];
    const novaQtd = item.qtd + delta;

    if (novaQtd <= 0) {
        carrinho.splice(idx, 1);
    } else if (novaQtd <= item.quantidade_estoque) {
        item.qtd = novaQtd;
    } else {
        mostrarAviso(`Só há ${item.quantidade_estoque} unidade(s) de "${item.produto}".`, 'error');
        return;
    }

    renderizarCarrinho();
}

function renderizarCarrinho() {
    const countEl = document.getElementById('cart-count');
    const totalItens = carrinho.reduce((soma, i) => soma + i.qtd, 0);
    const totalValor = carrinho.reduce((soma, i) => soma + i.preco * i.qtd, 0);

    if (countEl) countEl.textContent = String(totalItens);
    cartTotalEl.textContent = formatarMoeda(totalValor);
    buyBtn.disabled = carrinho.length === 0;

    if (carrinho.length === 0) {
        cartItemsEl.innerHTML = '<p class="empty-msg">Seu carrinho está vazio.</p>';
        return;
    }

    cartItemsEl.innerHTML = '';

    for (const item of carrinho) {
        const row = document.createElement('div');
        row.className = 'cart-row';
        row.innerHTML = `
            <div>
                <h4>${item.produto}</h4>
                <span>${formatarMoeda(item.preco)} cada</span>
            </div>
            <div class="qty-box">
                <button type="button" data-op="menos">-</button>
                <span>${item.qtd}</span>
                <button type="button" data-op="mais">+</button>
            </div>
        `;

        row.querySelector('[data-op="menos"]').addEventListener('click', () => alterarQuantidade(item.id_produto, -1));
        row.querySelector('[data-op="mais"]').addEventListener('click', () => alterarQuantidade(item.id_produto, 1));
        cartItemsEl.appendChild(row);
    }
}

async function finalizarCompra() {
    if (!exigirLoginParaComprar()) return;
    if (carrinho.length === 0) return;

    const usuario = obterUsuarioLogado();
    const idUsuario = usuario?.id_usuario ?? usuario?.id ?? null;
    const formaPagamento = formaPagamentoSelect ? formaPagamentoSelect.value : 'Pix';
    const cupom = cupomInput && cupomInput.value.trim() ? cupomInput.value.trim().toUpperCase() : null;

    buyBtn.disabled = true;
    buyBtn.textContent = 'Finalizando...';

    try {
        const registrosVenda = carrinho.map((item) => ({
            id_usuario: idUsuario,
            id_produto: item.id_produto,
            quantidade: Number(item.qtd),
            cupom: cupom,
            forma_pagamento: formaPagamento
        }));

        const { error: vendaError } = await _supabase
            .from(TABELA_VENDAS)
            .insert(registrosVenda);

        if (vendaError) throw vendaError;

        for (const item of carrinho) {
            const novoSaldo = Math.max(0, Number(item.quantidade_estoque) - Number(item.qtd));
            const { error: prodError } = await _supabase
                .from(TABELA_PRODUTOS)
                .update({ quantidade: novoSaldo })
                .eq('id_produto', item.id_produto);

            if (prodError) throw prodError;
        }

        carrinho = [];
        if (cupomInput) cupomInput.value = '';
        renderizarCarrinho();
        cartOverlay.hidden = true;
        await carregarProdutos();
        mostrarAviso('Compra registrada em vendas e estoque atualizado!', 'success');
    } catch (erro) {
        console.error('Erro ao finalizar compra:', erro);
        mostrarAviso(`Erro ao concluir compra: ${erro?.message || 'verifique as permissões das tabelas'}`, 'error');
    } finally {
        buyBtn.textContent = 'Comprar agora';
        buyBtn.disabled = carrinho.length === 0;
    }
}

closeCartBtn.addEventListener('click', () => { cartOverlay.hidden = true; });
cartOverlay.addEventListener('click', (e) => {
    if (e.target === cartOverlay) cartOverlay.hidden = true;
});
searchInput.addEventListener('input', renderizarProdutos);
buyBtn.addEventListener('click', finalizarCompra);

renderizarBarraUsuario();
carregarProdutos();