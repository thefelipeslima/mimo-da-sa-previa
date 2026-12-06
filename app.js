// Protótipo: tudo fica salvo só neste navegador. No site real, vai para um banco de dados.
(() => {
  const foto = (id, w = 500, h = 500) => `https://images.unsplash.com/photo-${id}?w=${w}&h=${h}&fit=crop&q=70&auto=format`;
  const EXEMPLO = [
    { id: 'button', tipo: 'broche', nome: 'Button', ativo: true, foto: foto('1503454537195-1dcabb73ffb9'),
      descricao: 'Button personalizado com a sua foto, com alfinete atrás para usar na camisa, na mochila ou na bolsa.\nÓtimo para lembrancinha de aniversário e torcida.',
      tamanhos: [{ nome: '3,5 cm', preco: 500 }, { nome: '4,5 cm', preco: 700 }, { nome: '5,8 cm', preco: 900 }] },
    { id: 'chaveiro', tipo: 'chaveiro', nome: 'Chaveiro', ativo: true, foto: foto('1543466835-00a7907e9de1'),
      descricao: 'Chaveiro com a sua foto na frente e argola de metal.\nPara levar quem você ama a todo lugar.',
      tamanhos: [{ nome: '3,5 cm', preco: 1000 }, { nome: '4,5 cm', preco: 1200 }] },
    { id: 'ima', tipo: 'ima', nome: 'Ímã com foto', ativo: true, foto: foto('1609220136736-443140cffec6'),
      descricao: 'Ímã quadrado com cantos arredondados, para encher a geladeira de lembranças.\nCada unidade pode ter uma foto diferente: adicione uma de cada vez.',
      tamanhos: [{ nome: '5 x 5 cm', preco: 600 }, { nome: '7 x 7 cm', preco: 900 }] }
  ];

  const ler = (chave, padrao) => { try { return JSON.parse(localStorage.getItem(chave)) ?? padrao; } catch { return padrao; } };
  const gravar = (chave, valor) => {
    try { localStorage.setItem(chave, JSON.stringify(valor)); return true; }
    catch { avisar('Sem espaço neste navegador para salvar. Remova algum item com foto.'); return false; }
  };
  let produtos = ler('mimo.produtos.2', structuredClone(EXEMPLO));
  let carrinho = ler('mimo.carrinho', []);
  let frete = null; // { cep, opcoes, escolhido }

  const tela = document.getElementById('tela');
  const $ = (s, r = tela) => r.querySelector(s);
  const $$ = (s, r = tela) => [...r.querySelectorAll(s)];
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reais = centavos => (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const centavos = texto => Math.round(parseFloat(String(texto).replace(/[^\d,.]/g, '').replace(/\.(?=\d{3}\b)/g, '').replace(',', '.')) * 100);
  const menorPreco = p => Math.min(...p.tamanhos.map(t => t.preco));
  const mimo = (tipo, src, extra = '') => `<span class="mimo ${tipo}" ${extra}><span class="argola"></span><span class="face"><img src="${esc(src)}" alt="" decoding="async"></span></span>`;

  let tempo;
  function avisar(texto) {
    const a = document.getElementById('aviso');
    a.textContent = texto;
    a.classList.add('on');
    clearTimeout(tempo);
    tempo = setTimeout(() => a.classList.remove('on'), 3200);
  }

  function contar(pulo) {
    const b = document.getElementById('contador');
    b.textContent = carrinho.reduce((s, i) => s + i.qtd, 0);
    if (pulo) { b.classList.remove('pulo'); void b.offsetWidth; b.classList.add('pulo'); }
  }

  // reduz a foto no próprio aparelho
  async function reduzir(arquivo, lado) {
    const original = await createImageBitmap(arquivo);
    const k = Math.min(1, lado / Math.max(original.width, original.height));
    const c = document.createElement('canvas');
    c.width = Math.round(original.width * k);
    c.height = Math.round(original.height * k);
    const g = c.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(original, 0, 0, c.width, c.height);
    const menor = Math.min(original.width, original.height);
    original.close();
    return { url: c.toDataURL('image/jpeg', 0.85), menor, canvas: c };
  }

  // miniatura já com o enquadramento escolhido
  function recortar(canvas, x, y, z) {
    const lado = Math.min(canvas.width, canvas.height) / z;
    const sx = (canvas.width - lado) * x / 100, sy = (canvas.height - lado) * y / 100;
    const c = document.createElement('canvas');
    c.width = c.height = 220;
    c.getContext('2d').drawImage(canvas, sx, sy, lado, lado, 0, 0, 220, 220);
    return c.toDataURL('image/jpeg', 0.8);
  }

  // fotos de exemplo da página inicial
  const F = {
    crianca: foto('1503454537195-1dcabb73ffb9'), casal: foto('1501901609772-df0848060b33'),
    familia: foto('1609220136736-443140cffec6'), pet: foto('1543466835-00a7907e9de1'),
    gato: foto('1600804340584-c7db2eacf0bf'), amigas: foto('1529156069898-49953e39b3ac'),
    bebe: foto('1581952976147-5a2d15560349'), noivos: foto('1583939003579-730e3918a45a')
  };
  const coracao = '<svg class="coracao" viewBox="0 0 24 22" aria-hidden="true"><path d="M12 20C5 15 2 11 3 7c1-4 6-5 9 0 2-6 9-6 9-1 0 5-4 9-9 14Z"/></svg>';

  const momentos = [['broche', 'crianca', 'Aniversário'], ['ima', 'noivos', 'Casamento'], ['broche', 'amigas', 'Turma de amigas'], ['chaveiro', 'pet', 'Meu pet'], ['ima', 'familia', 'Família']];
  const mural = [['ima', 'familia'], ['broche', 'bebe'], ['ima', 'casal'], ['chaveiro', 'gato'], ['broche', 'amigas'], ['ima', 'noivos'], ['broche', 'crianca'], ['ima', 'pet']];
  const duvidas = [
    ['Que foto devo enviar?', 'A original, direto da galeria. Foto reencaminhada por mensagem costuma perder qualidade, e o site avisa se ficar pequena.'],
    ['Quanto tempo leva para ficar pronto?', 'A definir com a Sá. Depois é só somar o prazo do frete escolhido.'],
    ['Posso pedir cada ímã com uma foto diferente?', 'Pode. Adicione uma foto de cada vez ao carrinho.'],
    ['Vocês enviam para a minha cidade?', 'Enviamos para todo o Brasil. O valor aparece quando você digita o CEP.']
  ];

  // leva ao produto do mesmo formato que estiver à venda
  const destino = tipo => { const p = produtos.find(p => p.ativo && p.tipo === tipo); return p ? `#/produto/${p.id}` : '#/'; };

  /* ---------- loja ---------- */
  function loja() {
    const risco = lado => `<svg class="risco ${lado}" viewBox="0 0 40 60" aria-hidden="true"><path pathLength="1" d="M34 12 12 4"/><path pathLength="1" d="M32 30H4"/><path pathLength="1" d="M34 48 12 56"/></svg>`;
    tela.innerHTML = `
    <div class="heroi"><div class="wrap">
      <div>
        <h1 class="letreiro">
          <span class="mao">Sua foto vira um</span>
          <span class="grande">${risco('e')}mimo${risco('d')}</span>
          <svg class="traco" viewBox="0 0 340 30" aria-hidden="true"><path pathLength="1" d="M8 22C90 4 230 2 332 14"/></svg>
        </h1>
        <p class="slogan">Mimos que transformam momentos em lembranças</p>
        <p class="texto">Buttons, chaveiros e ímãs personalizados, feitos um a um. Envie sua foto, veja como fica e receba em casa.</p>
        <div class="acoes"><button class="botao press" data-ir>Escolher meu mimo</button></div>
      </div>
      <div class="mesa"><figure>
        <img src="${foto('1591604466107-ec97de577aff', 722, 586)}" alt="Noivos sorrindo no dia do casamento" width="722" height="586">
        <figcaption>Mais um mimo saindo por aqui!</figcaption>
      </figure>${mimo('broche', F.bebe, 'data-adesivo="um"')}${mimo('chaveiro', F.pet, 'data-adesivo="dois"')}</div>
    </div></div>

    <section class="momentos wrap" aria-label="Ideias de presente">
      ${momentos.map(([t, f, n]) => `<a href="${destino(t)}">${mimo(t, F[f])}<span>${n}</span></a>`).join('')}
    </section>

    <section class="bloco wrap" id="vitrine">
      <h2 class="titulo">Escolha o seu mimo</h2>
      <p class="sub">Toque em um produto para ver tamanhos e testar sua foto.</p>
      <div class="vitrine">
        ${produtos.filter(p => p.ativo).map(p => `
          <a class="produto press" href="#/produto/${p.id}">
            <div class="quadro">${mimo(p.tipo, p.foto)}</div>
            <div class="info">
              <h3>${esc(p.nome)}</h3>
              <p>${esc(p.descricao)}</p>
              <div class="rodape"><strong>${reais(menorPreco(p))}</strong><span>Ver opções</span></div>
            </div>
          </a>`).join('') || '<p class="sub">Nenhum produto à venda no momento.</p>'}
      </div>
    </section>

    <section class="faixa festao"><div class="wrap">
      <h2 class="titulo">Pedacinhos de história ${coracao}</h2>
      <p class="sub">Alguns mimos que já ganharam forma.</p>
      <div class="mural">${mural.map(([t, f]) => mimo(t, F[f])).join('')}</div>
    </div></section>

    <section class="bloco wrap">
      <h2 class="titulo">Como pedir</h2>
      <p class="sub">Três passos, sem complicação.</p>
      <ol class="passos">
        <li><h3>Envie a foto</h3><p>Na melhor qualidade que você tiver.</p></li>
        <li><h3>Veja como fica</h3><p>Enquadre, escolha o tamanho e a quantidade.</p></li>
        <li><h3>Receba em casa</h3><p>Pagamento pelo Mercado Pago e frete pela SuperFrete.</p></li>
      </ol>
    </section>

    <section class="bloco wrap quem">
      <img src="${foto('1542037104857-ffbb0b9155fb', 722, 586)}" alt="Família reunida ao ar livre" width="722" height="586" loading="lazy">
      <div>
        <h2 class="titulo">Feito pela Sá ${coracao}</h2>
        <p>Cada mimo é montado um a um, conferido e embalado com carinho antes de sair daqui.</p>
        <p class="exemplo">Texto de exemplo: a Sá conta a história dela aqui.</p>
        <button class="botao claro press" type="button" data-zap>Falar no WhatsApp</button>
      </div>
    </section>

    <section class="bloco wrap duvidas">
      <h2 class="titulo">Ficou alguma dúvida?</h2>
      ${duvidas.map(([p, r]) => `<details><summary>${p}</summary><p>${r}</p></details>`).join('')}
    </section>`;
    $('[data-ir]').onclick = () => $('#vitrine').scrollIntoView();
    $('[data-zap]').onclick = () => avisar('No site pronto, aqui abre o WhatsApp da Sá.');
  }

  /* ---------- produto ---------- */
  function produto(id) {
    const p = produtos.find(p => p.id === id && p.ativo);
    if (!p) { location.hash = '#/'; return; }
    let escolha = 0, qtd = 1, x = 50, y = 50, z = 1, minha = null;

    tela.innerHTML = `
    <div class="wrap">
      <a class="voltar" href="#/">‹ Voltar para a loja</a>
      <div class="ficha">
        <div class="provador">
          <div class="palco">${mimo(p.tipo, p.foto)}</div>
          <label class="zoom" hidden>Aproximar<input type="range" min="1" max="2.5" step="0.01" value="1"></label>
        </div>
        <form novalidate>
          <h1>${esc(p.nome)}</h1>
          <p class="valor"><span data-preco></span> <small>cada</small></p>
          <fieldset>
            <legend>Tamanho</legend>
            <div class="tamanhos">
              ${p.tamanhos.map((t, i) => `<label><input class="sr" type="radio" name="tam" value="${i}" ${i ? '' : 'checked'}><span>${esc(t.nome)}<small>${reais(t.preco)}</small></span></label>`).join('')}
            </div>
          </fieldset>
          <fieldset>
            <legend>Sua foto</legend>
            <label class="envio"><b>Escolher foto do aparelho</b><small>JPG ou PNG, de preferência a original</small><input class="sr" type="file" accept="image/*"></label>
            <p class="alerta" role="status"></p>
          </fieldset>
          <fieldset>
            <legend>Quantidade</legend>
            <div class="quantidade">
              <button type="button" class="press" data-menos aria-label="Diminuir">−</button>
              <input type="number" min="1" max="500" value="1" aria-label="Quantidade" inputmode="numeric">
              <button type="button" class="press" data-mais aria-label="Aumentar">+</button>
            </div>
          </fieldset>
          <label class="campo" style="display:block;margin-top:22px"><span>Algum recado para a Sá? (opcional)</span><textarea maxlength="300" placeholder="Ex.: escrever “Theo, 5 anos”"></textarea></label>
          <div class="fechar"><button class="botao largo press">Adicionar ao carrinho · <span data-total></span></button></div>
          <div class="descricao"><h2>Sobre este mimo</h2><p>${esc(p.descricao)}</p></div>
        </form>
      </div>
    </div>`;

    const img = $('.palco img'), campoQtd = $('.quantidade input'), alerta = $('.alerta'), zoom = $('.zoom');
    const calcular = () => {
      $('[data-preco]').textContent = reais(p.tamanhos[escolha].preco);
      $('[data-total]').textContent = reais(p.tamanhos[escolha].preco * qtd);
    };
    const mudarQtd = n => { qtd = Math.max(1, Math.min(500, Math.round(n) || 1)); campoQtd.value = qtd; calcular(); };
    const enquadrar = () => {
      img.style.objectPosition = img.style.transformOrigin = `${x}% ${y}%`;
      img.style.transform = `scale(${z})`;
    };
    $$('[name=tam]').forEach(r => r.onchange = () => { escolha = +r.value; calcular(); });
    $('[data-menos]').onclick = () => mudarQtd(qtd - 1);
    $('[data-mais]').onclick = () => mudarQtd(qtd + 1);
    campoQtd.onchange = () => mudarQtd(+campoQtd.value);
    $('input', zoom).oninput = e => { z = +e.target.value; enquadrar(); };

    $('.envio input').onchange = async e => {
      const arquivo = e.target.files[0];
      if (!arquivo) return;
      try {
        minha = await reduzir(arquivo, 1200);
        x = y = 50; z = 1; $('input', zoom).value = 1;
        img.src = minha.url; enquadrar();
        zoom.hidden = false;
        $('.palco').classList.add('ajustavel');
        $('.envio b').textContent = 'Trocar a foto';
        alerta.className = 'alerta';
        alerta.textContent = minha.menor < 700
          ? 'Foto pequena: pode sair borrada. Se puder, envie a original.'
          : 'Ótima qualidade! Arraste a foto para enquadrar.';
      } catch {
        alerta.className = 'alerta erro';
        alerta.textContent = 'Não consegui abrir esse arquivo. Use uma foto em JPG ou PNG.';
      }
      e.target.value = '';
    };

    // arrastar para enquadrar
    const palco = $('.palco');
    let ponto = null;
    palco.onpointerdown = e => {
      if (!minha || ponto) return;
      ponto = { id: e.pointerId, x: e.clientX, y: e.clientY };
      palco.setPointerCapture(e.pointerId);
    };
    palco.onpointermove = e => {
      if (!ponto || ponto.id !== e.pointerId) return;
      x = Math.max(0, Math.min(100, x - (e.clientX - ponto.x) / palco.offsetWidth * 140));
      y = Math.max(0, Math.min(100, y - (e.clientY - ponto.y) / palco.offsetWidth * 140));
      ponto.x = e.clientX; ponto.y = e.clientY;
      enquadrar();
    };
    palco.onpointerup = palco.onpointercancel = () => (ponto = null);

    $('form').onsubmit = e => {
      e.preventDefault();
      if (!minha) {
        alerta.className = 'alerta erro';
        alerta.textContent = 'Escolha a sua foto antes de adicionar ao carrinho.';
        $('.envio').scrollIntoView({ block: 'center' });
        $('.envio input').focus({ preventScroll: true });
        return;
      }
      const t = p.tamanhos[escolha];
      carrinho.push({ chave: String(Date.now()), nome: p.nome, tipo: p.tipo, tamanho: t.nome, preco: t.preco, qtd,
        recado: $('textarea').value.trim(), foto: recortar(minha.canvas, x, y, z) });
      if (!gravar('mimo.carrinho', carrinho)) { carrinho.pop(); return; }
      frete = null;
      contar(true);
      avisar('Adicionado ao carrinho!');
    };
    calcular();
  }

  /* ---------- carrinho ---------- */
  function paginaCarrinho() {
    if (!carrinho.length) {
      tela.innerHTML = `<div class="wrap vazio"><h1 class="titulo">Seu carrinho está vazio</h1><p>Que tal transformar uma foto em mimo?</p><a class="botao press" href="#/">Ver os produtos</a></div>`;
      return;
    }
    const subtotal = carrinho.reduce((s, i) => s + i.preco * i.qtd, 0);
    const entrega = frete ? frete.opcoes[frete.escolhido].preco : 0;
    tela.innerHTML = `
    <div class="wrap">
      <a class="voltar" href="#/">‹ Continuar comprando</a>
      <h1 class="titulo" style="text-align:left">Seu carrinho</h1>
      <div class="carrinho">
        <ul class="itens">
          ${carrinho.map((i, n) => `
          <li class="item">
            ${mimo(i.tipo, i.foto)}
            <div>
              <h3>${esc(i.nome)}</h3>
              <p>${esc(i.tamanho)} · ${reais(i.preco)} cada</p>
              ${i.recado ? `<p>Recado: ${esc(i.recado)}</p>` : ''}
              <div class="linha">
                <div class="quantidade">
                  <button class="press" data-q="${n}" data-d="-1" aria-label="Diminuir">−</button>
                  <input type="number" min="1" max="500" value="${i.qtd}" data-n="${n}" aria-label="Quantidade" inputmode="numeric">
                  <button class="press" data-q="${n}" data-d="1" aria-label="Aumentar">+</button>
                </div>
                <button class="remover" data-x="${n}">Remover</button>
              </div>
            </div>
            <strong>${reais(i.preco * i.qtd)}</strong>
          </li>`).join('')}
        </ul>
        <aside class="resumo">
          <h2>Resumo</h2>
          <form class="cep" novalidate>
            <input aria-label="CEP" placeholder="Seu CEP" inputmode="numeric" maxlength="9" autocomplete="postal-code" value="${frete ? frete.cep : ''}">
            <button class="botao press">Calcular</button>
          </form>
          <p class="alerta erro" role="status" style="margin:0"></p>
          ${frete ? `<div class="fretes">${frete.opcoes.map((o, n) => `<label><input type="radio" name="frete" value="${n}" ${n === frete.escolhido ? 'checked' : ''}><span>${o.nome}, ${o.prazo}</span><b>${reais(o.preco)}</b></label>`).join('')}</div>` : ''}
          <dl class="conta">
            <dt>Produtos</dt><dd>${reais(subtotal)}</dd>
            <dt>Frete</dt><dd>${frete ? reais(entrega) : 'informe o CEP'}</dd>
            <dt class="total">Total</dt><dd class="total">${reais(subtotal + entrega)}</dd>
          </dl>
          <button class="botao largo press" data-pagar>Pagar com Mercado Pago</button>
        </aside>
      </div>
    </div>`;

    const mudar = () => { gravar('mimo.carrinho', carrinho); contar(); paginaCarrinho(); };
    $$('[data-q]').forEach(b => b.onclick = () => {
      const i = carrinho[+b.dataset.q];
      i.qtd = Math.max(1, Math.min(500, i.qtd + +b.dataset.d));
      mudar();
      $(`[data-q="${b.dataset.q}"][data-d="${b.dataset.d}"]`).focus({ preventScroll: true });
    });
    $$('[data-n]').forEach(c => c.onchange = () => {
      carrinho[+c.dataset.n].qtd = Math.max(1, Math.min(500, Math.round(+c.value) || 1));
      mudar();
    });
    $$('[data-x]').forEach(b => b.onclick = () => { carrinho.splice(+b.dataset.x, 1); frete = null; mudar(); });
    $('.cep').onsubmit = e => {
      e.preventDefault();
      const n = $('.cep input').value.replace(/\D/g, '');
      if (n.length !== 8) { $('.resumo .alerta').textContent = 'Digite o CEP com 8 números.'; return; }
      // valores de exemplo: aqui entra a consulta à SuperFrete
      const longe = Math.abs(+n[0] - 3);
      frete = { cep: `${n.slice(0, 5)}-${n.slice(5)}`, escolhido: 0, opcoes: [
        { nome: 'PAC (exemplo)', prazo: `${6 + longe} dias úteis`, preco: 1490 + longe * 250 },
        { nome: 'SEDEX (exemplo)', prazo: `${2 + Math.ceil(longe / 2)} dias úteis`, preco: 2290 + longe * 420 }] };
      paginaCarrinho();
    };
    $$('[name=frete]').forEach(r => r.onchange = () => { frete.escolhido = +r.value; paginaCarrinho(); });
    $('[data-pagar]').onclick = () => avisar(frete ? 'No site pronto, aqui abre o Mercado Pago.' : 'Calcule o frete antes de pagar.');
  }

  /* ---------- admin ---------- */
  let editando = null;
  function admin() {
    if (!produtos.some(p => p.id === editando?.id) && !editando?.novo) editando = structuredClone(produtos[0] || novo());
    const e = editando;
    tela.innerHTML = `
    <div class="wrap">
      <h1 class="titulo" style="text-align:left;margin-top:22px">Área da Sá</h1>
      <p class="nota">Protótipo: o que você mudar aqui aparece na loja, mas fica salvo só neste navegador. No site pronto, esta área terá senha e os pedidos com as fotos dos clientes.</p>
      <div class="admin">
        <div class="lista">
          ${produtos.map(p => `<button class="linha press" data-id="${p.id}" aria-current="${p.id === e.id}">${mimo(p.tipo, p.foto)}<span><b>${esc(p.nome)}</b><small>${p.ativo ? 'À venda' : 'Escondido'} · ${p.tamanhos.length} tamanho(s)</small></span></button>`).join('')}
          <button class="botao press" data-novo>Novo produto</button>
          <button class="botao claro press" data-restaurar>Voltar aos exemplos</button>
        </div>
        <form class="editor" novalidate>
          <div class="dupla">
            <label class="campo"><span>Nome do produto</span><input name="nome" maxlength="60" value="${esc(e.nome)}"></label>
            <label class="campo"><span>Formato</span><select name="tipo">
              ${[['broche', 'Button redondo'], ['chaveiro', 'Chaveiro'], ['ima', 'Ímã quadrado']].map(([v, t]) => `<option value="${v}" ${e.tipo === v ? 'selected' : ''}>${t}</option>`).join('')}
            </select></label>
          </div>
          <label class="campo"><span>Descrição</span><textarea name="descricao" rows="4" maxlength="800">${esc(e.descricao)}</textarea></label>
          <fieldset>
            <legend>Tamanhos e preços</legend>
            ${e.tamanhos.map((t, n) => `<div class="medida">
              <input aria-label="Tamanho" placeholder="Ex.: 4,5 cm" data-t="${n}" value="${esc(t.nome)}">
              <input aria-label="Preço em reais" placeholder="0,00" inputmode="decimal" data-v="${n}" value="${t.preco ? (t.preco / 100).toFixed(2).replace('.', ',') : ''}">
              <button type="button" data-tira="${n}" aria-label="Remover tamanho">×</button>
            </div>`).join('')}
            <button type="button" class="botao claro press" data-mais-tam>Adicionar tamanho</button>
          </fieldset>
          <label class="envio"><b>Trocar a foto do anúncio</b><small>É a imagem que aparece na loja</small><input class="sr" type="file" accept="image/*"></label>
          <div style="width:150px">${mimo(e.tipo, e.foto, 'data-amostra')}</div>
          <label class="caixa"><input type="checkbox" name="ativo" ${e.ativo ? 'checked' : ''}>Mostrar na loja</label>
          <p class="alerta erro" role="status" style="margin:0"></p>
          <div class="botoes">
            <button class="botao press">Salvar produto</button>
            ${e.novo ? '' : '<button type="button" class="botao claro press" data-excluir>Excluir produto</button>'}
          </div>
        </form>
      </div>
    </div>`;

    const form = $('.editor');
    const colher = () => {
      e.nome = form.nome.value; e.tipo = form.tipo.value; e.descricao = form.descricao.value; e.ativo = form.ativo.checked;
      e.tamanhos = $$('[data-t]').map((c, n) => ({ nome: c.value, preco: centavos($(`[data-v="${n}"]`).value) || 0 }));
    };
    $$('[data-id]').forEach(b => b.onclick = () => { editando = structuredClone(produtos.find(p => p.id === b.dataset.id)); admin(); });
    $('[data-novo]').onclick = () => { editando = novo(); admin(); $('[name=nome]').focus(); };
    $('[data-restaurar]').onclick = () => {
      if (!confirm('Apagar as mudanças e voltar aos produtos de exemplo?')) return;
      produtos = structuredClone(EXEMPLO); gravar('mimo.produtos.2', produtos); editando = null; admin();
    };
    $('[data-mais-tam]').onclick = () => { colher(); e.tamanhos.push({ nome: '', preco: 0 }); admin(); };
    $$('[data-tira]').forEach(b => b.onclick = () => { colher(); e.tamanhos.splice(+b.dataset.tira, 1); admin(); });
    form.tipo.onchange = () => { colher(); admin(); };
    $('.envio input').onchange = async ev => {
      const arquivo = ev.target.files[0];
      if (!arquivo) return;
      try { const r = await reduzir(arquivo, 600); colher(); e.foto = r.url; admin(); }
      catch { $('.editor .alerta').textContent = 'Não consegui abrir essa imagem. Use JPG ou PNG.'; }
    };
    $('[data-excluir]')?.addEventListener('click', () => {
      if (!confirm(`Excluir "${e.nome}" da loja?`)) return;
      produtos = produtos.filter(p => p.id !== e.id); gravar('mimo.produtos.2', produtos); editando = null; admin();
    });
    form.onsubmit = ev => {
      ev.preventDefault();
      colher();
      const erro = !e.nome.trim() ? 'Dê um nome ao produto.'
        : !e.tamanhos.length ? 'Adicione pelo menos um tamanho.'
        : e.tamanhos.some(t => !t.nome.trim() || !(t.preco > 0)) ? 'Preencha o nome e o preço de todos os tamanhos.' : '';
      if (erro) { $('.editor .alerta').textContent = erro; return; }
      const { novo: _, ...salvo } = e;
      const lista = produtos.some(p => p.id === e.id) ? produtos.map(p => p.id === e.id ? salvo : p) : [...produtos, salvo];
      if (!gravar('mimo.produtos.2', lista)) return;
      produtos = lista; editando = structuredClone(salvo);
      admin();
      avisar('Produto salvo. Já aparece na loja.');
    };
  }
  const novo = () => ({ novo: true, id: 'p' + Date.now(), tipo: 'broche', nome: '', descricao: '', ativo: true,
    foto: foto('1529156069898-49953e39b3ac'), tamanhos: [{ nome: '', preco: 0 }] });

  /* ---------- navegação ---------- */
  function ir() {
    const [, pagina, id] = location.hash.split('/');
    if (pagina === 'produto') produto(id);
    else if (pagina === 'carrinho') paginaCarrinho();
    else if (pagina === 'admin') admin();
    else loja();
  }
  addEventListener('hashchange', () => {
    const trocar = () => { ir(); scrollTo({ top: 0, behavior: 'instant' }); tela.focus({ preventScroll: true }); };
    // transição entre páginas, quando o navegador tem suporte
    if (document.startViewTransition) document.startViewTransition(trocar).ready.catch(() => {}); // o navegador pode pular a transição
    else { trocar(); tela.classList.remove('entra'); void tela.offsetWidth; tela.classList.add('entra'); }
  });
  contar();
  ir();
})();
