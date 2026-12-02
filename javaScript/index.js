// js/index.js
const FALLBACK_PHOTO = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='240' viewBox='0 0 400 240'%3E%3Crect width='400' height='240' fill='%23eafaff'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%23079fbd' font-family='Inter,sans-serif' font-size='16' font-weight='600'%3ESem foto%3C/text%3E%3C/svg%3E";

const statusBadge = document.getElementById('conections-status');
const statusText = document.getElementById('status-text');
const productsGrid = document.getElementById('products-grid');
const searchInput = document.getElementById('search-input');
const feedbackMsg = document.getElementById('store-feedback');

const cartOverlay = document.getElementById('cart-overlay');
const openCartBtn = document.getElementById('open-cart-btn');
const closeCartBtn = document.getElementById('close-cart-btn');
const cartItemsEl = document.getElementById('cart-items');
const cartCountEl = document.getElementById('cart-count');
const cartTotalEl = document.getElementById('cart-total');
const buyBtn = document.getElementById('buy-btn');

let produtos = [];
let carrinho = []; // { id_produto, produto, preco, quantidade_estoque, qtd }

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

async function carregarProdutos() {
    atualizarStatusConexao('checking', 'Conectando...', 'Consultando tabela produtos no Supabase...');

    try {
        const { data, error } = await _supabase
            .from('produtos')
            .select('id_produto, created_at, produto, quantidade, lote, validade, id_fornecedor, imagem, preco')
            .order('id_produto', { ascending: true });

        if (error) {
            throw error;
        }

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
    const termo = searchInput.value.trim().toLowerCase();
    const filtrados = produtos.filter((p) => (p.produto || '').toLowerCase().includes(termo));

    if (filtrados.length === 0) {
        productsGrid.innerHTML = '<p class="empty-msg">Nenhum produto encontrado.</p>';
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
        btn.textContent = semEstoque ? 'Sem estoque' : 'Adicionar ao carrinho';
        btn.disabled = semEstoque;
        btn.addEventListener('click', () => adicionarAoCarrinho(item));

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
    const totalItens = carrinho.reduce((soma, i) => soma + i.qtd, 0);
    const totalValor = carrinho.reduce((soma, i) => soma + i.preco * i.qtd, 0);

    cartCountEl.textContent = String(totalItens);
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
    if (carrinho.length === 0) return;

    buyBtn.disabled = true;
    buyBtn.textContent = 'Finalizando...';

    try {
        for (const item of carrinho) {
            const novoSaldo = Math.max(0, item.quantidade_estoque - item.qtd);
            const { error } = await _supabase
                .from('produtos')
                .update({ quantidade: novoSaldo })
                .eq('id_produto', item.id_produto);

            if (error) throw error;
        }

        carrinho = [];
        renderizarCarrinho();
        cartOverlay.hidden = true;
        await carregarProdutos();
        mostrarAviso('Compra realizada e quantidade atualizada no banco!', 'success');
    } catch (erro) {
        console.error('Erro ao atualizar quantidade:', erro);
        mostrarAviso(`Erro ao concluir compra: ${erro?.message || 'verifique as permissões da tabela'}`, 'error');
    } finally {
        buyBtn.textContent = 'Comprar agora';
        buyBtn.disabled = carrinho.length === 0;
    }
}

openCartBtn.addEventListener('click', () => { cartOverlay.hidden = false; });
closeCartBtn.addEventListener('click', () => { cartOverlay.hidden = true; });
cartOverlay.addEventListener('click', (e) => {
    if (e.target === cartOverlay) cartOverlay.hidden = true;
});
searchInput.addEventListener('input', renderizarProdutos);
buyBtn.addEventListener('click', finalizarCompra);

carregarProdutos();