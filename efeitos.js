// Efeitos leves, inspirados no React Bits: só transform e opacidade, sem biblioteca.
(() => {
  const tela = document.getElementById('tela');
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fino = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const mola = 'cubic-bezier(.34,1.5,.5,1)';
  const coracao = '<svg viewBox="0 0 24 22" aria-hidden="true"><path d="M12 20C5 15 2 11 3 7c1-4 6-5 9 0 2-6 9-6 9-1 0 5-4 9-9 14Z"/></svg>';

  /* ---- tamanho: o produto cresce e encolhe em proporção, ao lado de uma moeda ---- */
  const medida = texto => parseFloat((texto.match(/\d+(?:[.,]\d+)?/) || [''])[0].replace(',', '.'));
  function prepararTamanho() {
    const palco = tela.querySelector('.ficha .palco');
    if (!palco || palco.closest('.bancada')) return;
    const radios = [...tela.querySelectorAll('[name=tam]')];
    const nomes = radios.map(r => r.parentElement.querySelector('span').firstChild.textContent.trim());
    const cms = nomes.map((n, i) => medida(n) || 3 + i);
    const maior = Math.max(...cms, 2.7);

    const bancada = document.createElement('div');
    bancada.className = 'bancada';
    palco.before(bancada);
    bancada.append(palco);
    palco.insertAdjacentHTML('beforebegin', '<span class="contorno" aria-hidden="true"></span>');
    bancada.insertAdjacentHTML('afterend', `
      <div class="regua" aria-hidden="true"><span class="traco-regua"></span></div>
      <p class="tam-atual" role="status"></p>
      <div class="moeda-linha"><span class="moeda" style="--t:${2.7 / maior}"><b>1</b></span><small>moeda de R$&nbsp;1 para comparar</small></div>`);
    const provador = bancada.parentElement;
    const linha = provador.querySelector('.traco-regua');
    const rotulo = provador.querySelector('.tam-atual');

    const aplicar = animar => {
      const i = radios.findIndex(r => r.checked);
      const k = cms[i] / maior;
      palco.style.transition = animar && !calmo ? `transform 520ms ${mola}` : 'none';
      palco.style.transform = `scale(${k})`;
      linha.style.transform = `scaleX(${k})`;
      rotulo.textContent = nomes[i];
      if (animar && !calmo) rotulo.animate([{ transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 380, easing: mola });
    };
    radios.forEach(r => r.addEventListener('change', () => aplicar(true)));
    aplicar(false);
  }

  /* ---- ao adicionar: a foto voa até o carrinho e saem coraçõezinhos ---- */
  function festejar(x, y) {
    for (let i = 0; i < 12; i++) {
      const c = document.createElement('span');
      c.className = 'faisca';
      c.innerHTML = coracao;
      c.style.left = `${x}px`;
      c.style.top = `${y}px`;
      document.body.append(c);
      const a = i / 12 * Math.PI * 2, d = 60 + (i % 3) * 28;
      c.animate([
        { transform: 'translate(-50%,-50%) scale(.4)', opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d}px)) rotate(${i * 30}deg) scale(1)`, opacity: 0 }
      ], { duration: 700, easing: 'cubic-bezier(.23,1,.32,1)' }).onfinish = () => c.remove();
    }
  }
  document.addEventListener('submit', e => {
    if (calmo || !e.target.closest('.ficha')) return;
    const contador = document.getElementById('contador');
    const antes = contador.textContent;
    const botao = e.target.querySelector('.fechar button');
    setTimeout(() => {
      if (contador.textContent === antes) return;
      const b = botao.getBoundingClientRect();
      festejar(b.left + b.width / 2, b.top);
      const voa = tela.querySelector('.palco .mimo').cloneNode(true);
      const de = tela.querySelector('.palco').getBoundingClientRect();
      const para = document.querySelector('.sacola').getBoundingClientRect();
      voa.classList.add('voando');
      Object.assign(voa.style, { left: `${de.left}px`, top: `${de.top}px`, width: `${de.width}px` });
      document.body.append(voa);
      voa.animate([
        { transform: 'none', opacity: 1 },
        { transform: `translate(${para.left + para.width / 2 - de.left - de.width / 2}px, ${para.top + para.height / 2 - de.top - de.height / 2}px) scale(.08) rotate(300deg)`, opacity: .6 }
      ], { duration: 850, easing: 'cubic-bezier(.6,-.15,.35,1)' }).onfinish = () => voa.remove();
    });
  }, true);

  /* ---- o total conta até o novo valor ---- */
  const reais = n => (n / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  let totalAnterior = null;
  function contarTotal() {
    const alvo = tela.querySelector('dd.total');
    if (!alvo) { totalAnterior = null; return; }
    const novo = Number(alvo.textContent.replace(/\D/g, ''));
    const de = totalAnterior;
    totalAnterior = novo;
    if (calmo || de === null || de === novo) return;
    const inicio = performance.now();
    const passo = agora => {
      const t = Math.min(1, (agora - inicio) / 450);
      alvo.textContent = reais(Math.round(de + (novo - de) * (1 - (1 - t) ** 3)));
      if (t < 1 && alvo.isConnected) requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  }

  /* ---- letras de "mimo" entrando uma a uma ---- */
  function escreverMimo() {
    const grande = tela.querySelector('.letreiro .grande');
    if (!grande || calmo || grande.dataset.pronto) return;
    grande.dataset.pronto = '1';
    const texto = [...grande.childNodes].find(n => n.nodeType === 3 && n.textContent.trim());
    if (!texto) return;
    const palavra = document.createElement('span');
    palavra.className = 'palavra';
    palavra.textContent = texto.textContent.trim();
    texto.replaceWith(palavra);
  }

  /* ---- blocos surgem ao rolar; o mural "gruda" um por um ---- */
  const olho = new IntersectionObserver(entradas => entradas.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('visto');
    olho.unobserve(e.target);
  }), { threshold: .12 });
  function surgir() {
    if (calmo) return;
    tela.querySelectorAll('.momentos, #vitrine, .faixa .mural, .passos, .quem, .duvidas').forEach(el => {
      if (el.dataset.surge || el.getBoundingClientRect().top < innerHeight) return;
      el.dataset.surge = '1';
      olho.observe(el);
    });
  }

  /* ---- cartões inclinam na direção do mouse ---- */
  function inclinar() {
    if (calmo || !fino) return;
    tela.querySelectorAll('.produto:not([data-inclina])').forEach(card => {
      card.dataset.inclina = '1';
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        card.style.transform = `perspective(700px) rotateX(${-y * 9}deg) rotateY(${x * 9}deg) translateY(-4px)`;
      });
      card.addEventListener('pointerleave', () => (card.style.transform = ''));
    });
  }

  function tudo() { escreverMimo(); prepararTamanho(); contarTotal(); surgir(); inclinar(); }
  new MutationObserver(tudo).observe(tela, { childList: true });
  tudo();
})();
