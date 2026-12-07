// Protótipo: tudo fica salvo só neste navegador. No site real, vai para um banco de dados.
(() => {
  const foto = (id, w = 500, h = 500) => `https://images.unsplash.com/photo-${id}?w=${w}&h=${h}&fit=crop&q=70&auto=format`;
  const EXEMPLO = [
    // Cada opção: nome, preco (da opção inteira, em centavos), unid (ímãs nela) e min (mínimo de ímãs, só para evento)
    { id: 'ima', tipo: 'ima', nome: 'Ímã com foto', ativo: true, foto: foto('1501901609772-df0848060b33'),
      descricao: 'Ímã quadrado com a sua foto, para encher a geladeira (ou qualquer superfície de metal) de lembranças.\nCompre quantas unidades quiser. Cada ímã pode ter uma foto diferente: adicione um de cada vez.',
      tamanhos: [{ nome: '1 unidade', preco: 990, unid: 1 }] },
    { id: 'kits', tipo: 'ima', nome: 'Kits de ímãs', ativo: true, foto: foto('1609220136736-443140cffec6'),
      descricao: 'Kits de ímãs com a sua foto: quanto maior o kit, menor o preço de cada ímã.\nPara eventos, com mais de 60 ímãs, o preço cai ainda mais.',
      tamanhos: [
        { nome: 'Kit com 2 ímãs', preco: 1690, unid: 2 },
        { nome: 'Kit com 4 ímãs', preco: 2990, unid: 4 },
        { nome: 'Kit com 6 ímãs', preco: 3990, unid: 6 },
        { nome: 'Kit com 8 ímãs', preco: 5490, unid: 8 },
        { nome: 'Kit com 12 ímãs', preco: 7990, unid: 12 },
        { nome: 'Evento: mais de 60 ímãs', preco: 400, unid: 1, min: 61 }] }
  ];

  const ler = (chave, padrao) => { try { return JSON.parse(localStorage.getItem(chave)) ?? padrao; } catch { return padrao; } };
  const gravar = (chave, valor) => {
    try { localStorage.setItem(chave, JSON.stringify(valor)); return true; }
    catch { avisar('Sem espaço neste navegador para salvar. Remova algum item com foto.'); return false; }
  };
  let produtos = ler('mimo.produtos.4', structuredClone(EXEMPLO));
  let carrinho = ler('mimo.carrinho', []);
  let frete = null; // { cep, opcoes, escolhido }

  const tela = document.getElementById('tela');
  const $ = (s, r = tela) => r.querySelector(s);
  const $$ = (s, r = tela) => [...r.querySelectorAll(s)];
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reais = centavos => (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const centavos = texto => Math.round(parseFloat(String(texto).replace(/[^\d,.]/g, '').replace(/\.(?=\d{3}\b)/g, '').replace(',', '.')) * 100);
  const menorPreco = p => Math.min(...(p.tamanhos.filter(t => !t.min).length ? p.tamanhos.filter(t => !t.min) : p.tamanhos).map(t => t.preco));
  const limite = t => (t.min ? 5000 : 500);
  const mimo = (tipo, src, extra = '', cls = '') => `<span class="mimo ${tipo} ${cls}" ${extra}><span class="argola"></span><span class="face"><img src="${esc(src)}" alt="" decoding="async"></span></span>`;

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

  /* ---------- fotos do site (cada uma pode ser trocada em Admin > Fotos do site) ---------- */
  // Nenhuma foto se repete no site. "efeito" aplica o visual de foto antiga.
  const SLOTS = [
    { id: 'capa', grupo: 'Capa', titulo: 'Foto grande da capa: 1ª de 4 (casamento)', padrao: foto('1591604466107-ec97de577aff', 722, 586), legenda: 'Mais um mimo saindo por aqui!',
      onde: 'No topo da página inicial, ao lado do título "Sua foto vira um mimo". A foto grande troca sozinha entre 4 fotos; esta é a 1ª, com a legenda "Mais um mimo saindo por aqui!".' },
    { id: 'capa-2', grupo: 'Capa', titulo: 'Foto grande da capa: 2ª de 4 (namorados)', padrao: foto('1741377772412-b1bbbcb58896', 722, 586), legenda: 'Um amor para colar na geladeira',
      onde: 'Mesmo lugar da foto grande da capa, no topo da página inicial. É a 2ª que aparece, com a legenda "Um amor para colar na geladeira".' },
    { id: 'capa-3', grupo: 'Capa', titulo: 'Foto grande da capa: 3ª de 4 (família feliz)', padrao: foto('1760633549227-901e0c3cf9d3', 722, 586), legenda: 'Família feliz, geladeira feliz',
      onde: 'Mesmo lugar da foto grande da capa, no topo da página inicial. É a 3ª que aparece, com a legenda "Família feliz, geladeira feliz".' },
    { id: 'capa-4', grupo: 'Capa', titulo: 'Foto grande da capa: 4ª de 4 (casamento)', padrao: foto('1705088014790-2ee51194bd0a', 722, 586), legenda: 'O dia mais lindo, em um ímã',
      onde: 'Mesmo lugar da foto grande da capa, no topo da página inicial. É a 4ª que aparece, com a legenda "O dia mais lindo, em um ímã".' },
    { id: 'capa-a', grupo: 'Capa', titulo: 'Ímã pequeno da capa (embaixo, à esquerda)', padrao: foto('1581952976147-5a2d15560349'),
      onde: 'Ímã pequeno que fica boiando no canto de baixo, à esquerda da foto grande da capa.' },
    { id: 'capa-b', grupo: 'Capa', titulo: 'Ímã pequeno da capa (em cima, à direita)', padrao: foto('1600804340584-c7db2eacf0bf'),
      onde: 'Ímã pequeno que fica boiando no canto de cima, à direita da foto grande da capa.' },
    { id: 'mom-aniversario', grupo: 'Varal "Um mimo para cada momento"', titulo: 'Varal: Aniversário', padrao: foto('1687253958716-1518e0dc5362'),
      onde: 'Logo abaixo da capa, no varal de fotos. É a 1ª foto, da esquerda para a direita, com a legenda "Aniversário".' },
    { id: 'mom-casamento', grupo: 'Varal "Um mimo para cada momento"', titulo: 'Varal: Casamento', padrao: foto('1583939003579-730e3918a45a'),
      onde: 'No varal de fotos abaixo da capa. É a 2ª foto, com a legenda "Casamento".' },
    { id: 'mom-pet', grupo: 'Varal "Um mimo para cada momento"', titulo: 'Varal: Meu pet', padrao: foto('1543466835-00a7907e9de1'),
      onde: 'No varal de fotos abaixo da capa. É a 3ª foto, com a legenda "Meu pet".' },
    { id: 'mom-memorias', grupo: 'Varal "Um mimo para cada momento"', titulo: 'Varal: Memórias (foto antiga)', padrao: foto('1693811124738-8a39a4dbb6d3'), efeito: 'antiga craquelada',
      onde: 'No varal de fotos abaixo da capa. É a 4ª foto, com a legenda "Memórias". Qualquer foto que você colocar aqui ganha sozinha o visual de foto antiga, meio craquelada.' },
    { id: 'mom-familia', grupo: 'Varal "Um mimo para cada momento"', titulo: 'Varal: Família', padrao: foto('1542037104857-ffbb0b9155fb'),
      onde: 'No varal de fotos abaixo da capa. É a 5ª foto, com a legenda "Família".' },
    { id: 'mom-amigas', grupo: 'Varal "Um mimo para cada momento"', titulo: 'Varal: Turma de amigas (foto antiga)', padrao: foto('1529156069898-49953e39b3ac'), efeito: 'antiga',
      onde: 'No varal de fotos abaixo da capa. É a última foto, com a legenda "Turma de amigas". Qualquer foto que você colocar aqui ganha sozinha o visual de foto antiga restaurada.' },
    ...[['1503454537195-1dcabb73ffb9'], ['1548858806-e064cf9872c0'], ['1629925057384-4e031bc8d049'], ['1783816298113-1718770967c4'], ['1755189550394-5bab640c3897'], ['1715594967525-08cfd4cfd2b0'], ['1673315849385-b638e906176d']].map(([f], i) => ({
      id: `mural-${i + 1}`, grupo: 'Pedacinhos de história', titulo: `Pedacinhos de história: foto ${i + 1}`, padrao: foto(f),
      onde: `Na faixa azul "Pedacinhos de história", mais abaixo na página inicial. São 8 espaços em 2 linhas de 4; esta é a foto ${i + 1}, contando da esquerda para a direita, começando pela linha de cima. (O 8º espaço é o convite "Sua foto aqui".)`
    })),
    { id: 'quem', grupo: 'Feito pela Sá', titulo: 'Foto ao lado do texto "Feito pela Sá"', padrao: foto('1606474226448-4aa808468efc', 722, 586),
      onde: 'Perto do fim da página inicial, ao lado do texto sobre a Sá e do botão de WhatsApp.' }
  ];
  const PADRAO = Object.fromEntries(SLOTS.map(s => [s.id, s.padrao]));
  let fotos = ler('mimo.fotos', {});
  const S = id => fotos[id] || PADRAO[id];
  const coracao = '<svg class="coracao" viewBox="0 0 24 22" aria-hidden="true"><path d="M12 20C5 15 2 11 3 7c1-4 6-5 9 0 2-6 9-6 9-1 0 5-4 9-9 14Z"/></svg>';
  const MOMENTOS = [['mom-aniversario', 'Aniversário'], ['mom-casamento', 'Casamento'], ['mom-pet', 'Meu pet'], ['mom-memorias', 'Memórias'], ['mom-familia', 'Família'], ['mom-amigas', 'Turma de amigas']];
  let destaque = null; // foto que o admin pediu para mostrar no site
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
        <p class="texto">Ímãs personalizados com a sua foto, feitos um a um. Envie a foto, veja como fica e receba em casa.</p>
        <div class="acoes"><button class="botao press" data-ir>Escolher meu ímã</button></div>
      </div>
      <div class="mesa"><figure>
        <div class="slides">${['capa', 'capa-2', 'capa-3', 'capa-4'].map((id, i) => `<img class="${i ? '' : 'ativa'}" data-foto="${id}" data-legenda="${esc(SLOTS.find(s => s.id === id).legenda)}" src="${esc(S(id))}" alt="" width="722" height="586">`).join('')}</div>
        <figcaption>Mais um mimo saindo por aqui!</figcaption>
      </figure>${mimo('ima', S('capa-a'), 'data-adesivo="um" data-foto="capa-a"')}${mimo('ima', S('capa-b'), 'data-adesivo="dois" data-foto="capa-b"')}</div>
    </div></div>

    <section class="momentos wrap" aria-label="Ideias de presente">
      <div class="varal"><div class="varal-in">
        <svg class="fio" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><path d="M0 2 Q50 9 100 2"/></svg>
        <div class="pendurados">
          ${MOMENTOS.map(([id, nome], k) => {
            const t = (k + .5) / MOMENTOS.length, y = ((2 + 14 * t * (1 - t)) * 4 - 6).toFixed(1);
            return `<a class="pend" href="${destino('ima')}" style="margin-top:${y}px"><span class="pregador"></span>${mimo('ima', S(id), `data-foto="${id}"`, SLOTS.find(s => s.id === id).efeito || '')}<span class="nome">${nome}</span></a>`;
          }).join('')}
        </div>
      </div></div>
    </section>

    <section class="bloco wrap" id="vitrine">
      <h2 class="titulo">Ímãs com a sua foto</h2>
      <p class="sub">Escolha uma unidade ou um kit e teste a sua foto antes de comprar.</p>
      <div class="vitrine">
        ${produtos.filter(p => p.ativo).map(p => `
          <a class="produto press" href="#/produto/${p.id}">
            <div class="quadro">${mimo(p.tipo, p.foto, `data-foto="prod:${esc(p.id)}"`)}</div>
            <div class="info">
              <h3>${esc(p.nome)}</h3>
              <p>${esc(p.descricao.split('\n')[0])}</p>
              <div class="rodape"><strong><small>a partir de</small> ${reais(menorPreco(p))}</strong><span>Ver opções</span></div>
            </div>
          </a>`).join('') || '<p class="sub">Nenhum produto à venda no momento.</p>'}
      </div>
    </section>

    <section class="faixa festao"><div class="wrap">
      <h2 class="titulo">Pedacinhos de história ${coracao}</h2>
      <p class="sub">Alguns mimos que já ganharam forma.</p>
      <div class="mural">${Array.from({ length: 7 }, (_, i) => mimo('ima', S(`mural-${i + 1}`), `data-foto="mural-${i + 1}"`)).join('')}<a class="sua" href="${destino('ima')}"><span>Sua foto<br>aqui ${coracao}</span></a></div>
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
      <img data-foto="quem" src="${esc(S('quem'))}" alt="Um momento em família" width="722" height="586" loading="lazy">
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
    // vindo do Admin > Fotos do site: mostra qual é a foto
    if (destaque) {
      const el = tela.querySelector(`[data-foto="${CSS.escape(destaque)}"]`);
      destaque = null;
      if (el) setTimeout(() => {
        const carrossel = el.closest('.slides');
        if (carrossel) { // mostra esta foto e pausa a troca enquanto ela pisca
          carrossel.dataset.pausa = '1';
          [...carrossel.children].forEach(f => f.classList.toggle('ativa', f === el));
          tela.querySelector('.mesa figcaption').textContent = el.dataset.legenda;
          setTimeout(() => delete carrossel.dataset.pausa, 4500);
        }
        el.scrollIntoView({ block: 'center' });
        el.classList.add('destaque');
        avisar('É esta foto que está piscando! Para trocar, volte em Admin > Fotos do site.');
        setTimeout(() => el.classList.remove('destaque'), 4500);
      }, 400);
    }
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
          <div class="kit" aria-hidden="true"></div>
          <label class="zoom" hidden>Aproximar<input type="range" min="1" max="2.5" step="0.01" value="1"></label>
        </div>
        <form novalidate>
          <h1>${esc(p.nome)}</h1>
          <p class="valor"><span data-preco></span> <small data-un></small></p>
          <fieldset ${p.tamanhos.length === 1 ? 'hidden' : ''}>
            <legend>Escolha o seu kit</legend>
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
            <legend data-leg-qtd>Quantidade</legend>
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
    const kit = $('.kit');
    const desenharKit = () => {
      const t = p.tamanhos[escolha], n = Math.min(t.min ? 12 : (t.unid || 1), 12);
      kit.innerHTML = (t.unid || 1) > 1 || t.min ? Array.from({ length: n }, () => mimo(p.tipo, img.src)).join('') + (t.min ? '<b>e mais!</b>' : '') : '';
    };
    const calcular = () => {
      const t = p.tamanhos[escolha];
      $('[data-preco]').textContent = reais(t.preco);
      $('[data-un]').textContent = t.min ? 'cada ímã' : (t.unid || 1) > 1 ? `o kit · ${reais(Math.round(t.preco / t.unid))} cada ímã` : '';
      $('[data-leg-qtd]').textContent = t.min ? 'Quantos ímãs (mínimo ' + t.min + ')' : (t.unid || 1) > 1 ? 'Quantos kits' : 'Quantos ímãs';
      $('[data-total]').textContent = reais(t.preco * qtd);
      desenharKit();
    };
    const mudarQtd = n => { const t = p.tamanhos[escolha]; qtd = Math.max(t.min || 1, Math.min(limite(t), Math.round(n) || 1)); campoQtd.value = qtd; calcular(); };
    const enquadrar = () => {
      img.style.objectPosition = img.style.transformOrigin = `${x}% ${y}%`;
      img.style.transform = `scale(${z})`;
    };
    $$('[name=tam]').forEach(r => r.onchange = () => { escolha = +r.value; mudarQtd(qtd); });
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
        img.src = minha.url; enquadrar(); desenharKit();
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
      carrinho.push({ chave: String(Date.now()), nome: p.nome, tipo: p.tipo, tamanho: t.nome, preco: t.preco, qtd, min: t.min || 0,
        un: t.min ? 'cada ímã' : (t.unid || 1) > 1 ? 'o kit' : 'cada',
        recado: $('textarea').value.trim(), foto: recortar(minha.canvas, x, y, z) });
      if (!gravar('mimo.carrinho', carrinho)) { carrinho.pop(); return; }
      frete = null;
      contar(true);
      avisar('Adicionado ao carrinho!');
    };
    mudarQtd(1);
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
              <p>${esc(i.tamanho)} · ${reais(i.preco)} ${i.un || 'cada'}</p>
              ${i.recado ? `<p>Recado: ${esc(i.recado)}</p>` : ''}
              <div class="linha">
                <div class="quantidade">
                  <button class="press" data-q="${n}" data-d="-1" aria-label="Diminuir">−</button>
                  <input type="number" min="${i.min || 1}" max="${limite(i)}" value="${i.qtd}" data-n="${n}" aria-label="Quantidade" inputmode="numeric">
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
      i.qtd = Math.max(i.min || 1, Math.min(limite(i), i.qtd + +b.dataset.d));
      mudar();
      $(`[data-q="${b.dataset.q}"][data-d="${b.dataset.d}"]`).focus({ preventScroll: true });
    });
    $$('[data-n]').forEach(c => c.onchange = () => {
      const i = carrinho[+c.dataset.n];
      i.qtd = Math.max(i.min || 1, Math.min(limite(i), Math.round(+c.value) || 1));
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
      ${abas('produtos')}
      <p class="nota">Protótipo: o que você mudar aqui aparece na loja, mas fica salvo só neste navegador. No site pronto, esta área terá senha e os pedidos com as fotos dos clientes.</p>
      <div class="admin">
        <div class="lista">
          ${produtos.map(p => `<button class="linha press" data-id="${p.id}" aria-current="${p.id === e.id}">${mimo(p.tipo, p.foto)}<span><b>${esc(p.nome)}</b><small>${p.ativo ? 'À venda' : 'Escondido'} · ${p.tamanhos.length} opção(ões)</small></span></button>`).join('')}
          <button class="botao press" data-novo>Novo produto</button>
          <button class="botao claro press" data-restaurar>Voltar aos exemplos</button>
        </div>
        <form class="editor" novalidate>
          <div class="dupla">
            <label class="campo"><span>Nome do produto</span><input name="nome" maxlength="60" value="${esc(e.nome)}"></label>
            <label class="campo"><span>Formato</span><select name="tipo">
              ${[['ima', 'Ímã quadrado'], ['broche', 'Button / broche redondo'], ['chaveiro', 'Chaveiro']].map(([v, t]) => `<option value="${v}" ${e.tipo === v ? 'selected' : ''}>${t}</option>`).join('')}
            </select></label>
          </div>
          <label class="campo"><span>Descrição</span><textarea name="descricao" rows="4" maxlength="800">${esc(e.descricao)}</textarea></label>
          <fieldset>
            <legend>Opções e preços</legend>
            <p class="nota" style="margin:0 0 10px">Cada linha é uma opção: um tamanho, uma unidade ou um kit. Preço é o da opção inteira. “Unid.” é quantos itens vêm nela. “Mínimo” só para preço de evento (preço por unidade, a partir de tantas).</p>
            ${e.tamanhos.map((t, n) => `<div class="medida">
              <input aria-label="Nome da opção" placeholder="Ex.: Kit com 4 ímãs" data-t="${n}" value="${esc(t.nome)}">
              <input aria-label="Preço em reais" placeholder="0,00" inputmode="decimal" data-v="${n}" value="${t.preco ? (t.preco / 100).toFixed(2).replace('.', ',') : ''}">
              <input aria-label="Unidades na opção" placeholder="Unid." inputmode="numeric" data-u="${n}" value="${t.unid || 1}">
              <input aria-label="Mínimo (evento)" placeholder="Mínimo" inputmode="numeric" data-m="${n}" value="${t.min || ''}">
              <button type="button" data-tira="${n}" aria-label="Remover opção">×</button>
            </div>`).join('')}
            <button type="button" class="botao claro press" data-mais-tam>Adicionar opção</button>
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
      e.tamanhos = $$('[data-t]').map((c, n) => {
        const o = { nome: c.value, preco: centavos($(`[data-v="${n}"]`).value) || 0, unid: Math.max(1, parseInt($(`[data-u="${n}"]`).value) || 1) };
        const m = parseInt($(`[data-m="${n}"]`).value);
        if (m > 1) o.min = m;
        return o;
      });
    };
    $$('[data-id]').forEach(b => b.onclick = () => { editando = structuredClone(produtos.find(p => p.id === b.dataset.id)); admin(); });
    $('[data-novo]').onclick = () => { editando = novo(); admin(); $('[name=nome]').focus(); };
    $('[data-restaurar]').onclick = () => {
      if (!confirm('Apagar as mudanças e voltar aos produtos de exemplo?')) return;
      produtos = structuredClone(EXEMPLO); gravar('mimo.produtos.4', produtos); editando = null; admin();
    };
    $('[data-mais-tam]').onclick = () => { colher(); e.tamanhos.push({ nome: '', preco: 0, unid: 1 }); admin(); };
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
      produtos = produtos.filter(p => p.id !== e.id); gravar('mimo.produtos.4', produtos); editando = null; admin();
    });
    form.onsubmit = ev => {
      ev.preventDefault();
      colher();
      const erro = !e.nome.trim() ? 'Dê um nome ao produto.'
        : !e.tamanhos.length ? 'Adicione pelo menos uma opção.'
        : e.tamanhos.some(t => !t.nome.trim() || !(t.preco > 0)) ? 'Preencha o nome e o preço de todas as opções.' : '';
      if (erro) { $('.editor .alerta').textContent = erro; return; }
      const { novo: _, ...salvo } = e;
      const lista = produtos.some(p => p.id === e.id) ? produtos.map(p => p.id === e.id ? salvo : p) : [...produtos, salvo];
      if (!gravar('mimo.produtos.4', lista)) return;
      produtos = lista; editando = structuredClone(salvo);
      admin();
      avisar('Produto salvo. Já aparece na loja.');
    };
  }
  const abas = ativa => `<nav class="abas" aria-label="Seções da área da Sá">
    <a href="#/admin" ${ativa === 'produtos' ? 'aria-current="page"' : ''}>Produtos e preços</a>
    <a href="#/admin/fotos" ${ativa === 'fotos' ? 'aria-current="page"' : ''}>Fotos do site</a></nav>`;

  /* ---------- admin: fotos do site ---------- */
  function adminFotos() {
    // as fotos dos anúncios ficam em cada produto; as demais, em "fotos"
    const slots = [...SLOTS, ...produtos.map(p => ({ id: `prod:${p.id}`, grupo: 'Anúncios (vitrine e página do produto)', titulo: `Anúncio: ${p.nome || 'sem nome'}`, produto: p,
      onde: `Na vitrine "Ímãs com a sua foto" (o cartão deste anúncio) e no topo da página do anúncio, ao escolher as opções.` }))];
    const original = s => s.produto ? EXEMPLO.find(e => e.id === s.produto.id)?.foto : s.padrao;
    const atual = s => s.produto ? s.produto.foto : S(s.id);
    const trocada = s => atual(s) !== original(s);
    const grupos = [...new Set(slots.map(s => s.grupo))];
    tela.innerHTML = `
    <div class="wrap">
      <h1 class="titulo" style="text-align:left;margin-top:22px">Área da Sá</h1>
      ${abas('fotos')}
      <div class="como">
        <h2>Como trocar uma foto do site</h2>
        <ol>
          <li>Ache o cartão da foto. Ele mostra <b>a foto de hoje</b> e escreve <b>onde ela aparece</b> no site.</li>
          <li>Se quiser ver o lugar exato, aperte <b>Ver onde fica</b>: o site abre e a foto fica piscando em azul.</li>
          <li>Aperte <b>Trocar esta foto</b> e escolha a nova no seu aparelho. Pronto, já mudou no site.</li>
        </ol>
        <p class="nota" style="margin:8px 0 0">Prefira fotos quadradas ou com o assunto no meio, porque os ímãs mostram a foto cortada em quadrado. Protótipo: fica salvo só neste navegador.</p>
      </div>
      ${grupos.map(g => `<section class="fotos-grupo"><h2>${esc(g)}</h2><div class="fotos-lista">
        ${slots.filter(s => s.grupo === g).map(s => `
        <article class="foto-cartao">
          <div class="foto-mini"><img src="${esc(atual(s))}" alt="" loading="lazy"></div>
          <div class="foto-txt">
            <h3>${esc(s.titulo)}</h3>
            <p class="onde"><b>Onde aparece:</b> ${esc(s.onde)}</p>
            <p class="estado ${trocada(s) ? 'nova' : ''}">${trocada(s) ? 'Foto trocada por você' : 'Foto original do site'}</p>
            <div class="botoes">
              <label class="botao press">Trocar esta foto<input class="sr" type="file" accept="image/*" data-troca="${esc(s.id)}"></label>
              <button type="button" class="botao claro press" data-ver="${esc(s.id)}">Ver onde fica</button>
              ${trocada(s) ? `<button type="button" class="botao claro press" data-volta="${esc(s.id)}">Voltar à original</button>` : ''}
            </div>
          </div>
        </article>`).join('')}
      </div></section>`).join('')}
    </div>`;

    const achar = id => slots.find(s => s.id === id);
    const gravarFoto = (s, url) => {
      if (s.produto) {
        const antes = s.produto.foto;
        s.produto.foto = url;
        if (!gravar('mimo.produtos.4', produtos)) { s.produto.foto = antes; return false; }
        return true;
      }
      const antes = fotos[s.id];
      if (url) fotos[s.id] = url; else delete fotos[s.id];
      if (!gravar('mimo.fotos', fotos)) { if (antes) fotos[s.id] = antes; else delete fotos[s.id]; return false; }
      return true;
    };
    $$('[data-troca]').forEach(c => c.onchange = async () => {
      const arquivo = c.files[0];
      if (!arquivo) return;
      const y = scrollY;
      try {
        const r = await reduzir(arquivo, 900);
        if (!gravarFoto(achar(c.dataset.troca), r.url)) return;
        adminFotos(); scrollTo(0, y);
        avisar('Foto trocada! Ela já está no site.');
      } catch { avisar('Não consegui abrir essa imagem. Use JPG ou PNG.'); }
    });
    $$('[data-ver]').forEach(b => b.onclick = () => { destaque = b.dataset.ver; location.hash = '#/'; });
    $$('[data-volta]').forEach(b => b.onclick = () => {
      const s = achar(b.dataset.volta), y = scrollY;
      if (!gravarFoto(s, s.produto ? original(s) : null)) return;
      adminFotos(); scrollTo(0, y);
      avisar('Voltou para a foto original.');
    });
  }

  const novo = () => ({ novo: true, id: 'p' + Date.now(), tipo: 'ima', nome: '', descricao: '', ativo: true,
    foto: foto('1529156069898-49953e39b3ac'), tamanhos: [{ nome: '', preco: 0, unid: 1 }] });

  /* ---------- navegação ---------- */
  function ir() {
    const [, pagina, id] = location.hash.split('/');
    if (pagina === 'produto') produto(id);
    else if (pagina === 'carrinho') paginaCarrinho();
    else if (pagina === 'admin') (id === 'fotos' ? adminFotos : admin)();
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
