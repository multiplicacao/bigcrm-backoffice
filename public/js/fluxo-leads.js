// Fluxo de leads: canais de funil saem da borda do palco e convergem num elemento-alvo
// (card de login, card "Valor em aberto" do dashboard). Cada partícula é um lead que muda
// de branco para a cor clara do tema conforme avança; os "negócios" (partículas maiores)
// disparam um pulso ao chegar. Copiado do bigcrm-painel; aqui é usado só em views/login/index.ejs.
//
// iniciarFluxoLeads({ palco, canvas, alvo, larguraDesktop?, densidade?, cor? })
//   palco  - elemento que define a área do canvas (posição relativa)
//   canvas - <canvas> posicionado em inset-0 dentro do palco
//   alvo   - elemento para onde os leads convergem (borda esquerda no desktop, topo no mobile)
//   cor    - cor CSS final das partículas (padrão: var(--tema_cor_claro), ou mint)
//
// Desempenho: os canais (estáticos) e os brilhos são pré-renderizados em canvases fora da
// tela a cada medição, então cada quadro só copia imagens e desenha as caudas. O loop para
// quando a aba fica oculta ou o palco sai da tela, e reduz a quantidade de partículas sozinho
// se o aparelho não sustentar ~45 fps.
(function () {
  function corParaRgb(cor) {
    const el = document.createElement('span');
    el.style.color = cor;
    el.style.display = 'none';
    document.body.appendChild(el);
    const m = getComputedStyle(el).color.match(/[\d.]+/g) || [94, 234, 212];
    el.remove();
    return m.slice(0, 3).map(Number);
  }

  // Brilho radial pré-renderizado (desenhado com drawImage + globalAlpha, sem gradiente por quadro)
  function criarBrilho(rgb, tam) {
    const c = document.createElement('canvas');
    c.width = c.height = tam;
    const g = c.getContext('2d');
    const r = tam / 2;
    const grad = g.createRadialGradient(r, r, 0, r, r, r);
    grad.addColorStop(0, `rgba(${rgb},1)`);
    grad.addColorStop(0.4, `rgba(${rgb},0.35)`);
    grad.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, tam, tam);
    return c;
  }

  window.iniciarFluxoLeads = function ({ palco, canvas, alvo, larguraDesktop = 1024, densidade = 1, cor }) {
    if (!palco || !canvas || !alvo) return;
    const ctx = canvas.getContext('2d');
    const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const AMOSTRAS = 140;
    const [cr, cg, cb] = corParaRgb(cor || 'var(--tema_cor_claro, #5eead4)');
    const rgb = `${cr},${cg},${cb}`;
    const brilho = criarBrilho(rgb, 128);
    const camadaCanais = document.createElement('canvas');

    let W = 0, H = 0, dpr = 1, ponto0 = { x: 0, y: 0 }, canais = [], leads = [], pulsos = [], desktop = true;
    let ultimo = performance.now(), rodando = false, visivel = true, raf = 0;
    let escala = 1, somaDt = 0, nQuadros = 0;   // qualidade adaptativa

    const bezier = (p0, p1, p2, p3, t) => {
      const u = 1 - t;
      return {
        x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
        y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
      };
    };

    function novoLead(t) {
      const negocio = Math.random() < 0.16;
      return {
        canal: Math.floor(Math.random() * canais.length),
        t,
        v: 0.05 + Math.random() * 0.07,   // fração do caminho por segundo
        r: negocio ? 2.6 : 1.1 + Math.random() * 0.9,
        negocio,
      };
    }

    const corA = (a) => `rgba(${rgb},${a})`;

    function desenharCamadaCanais() {
      camadaCanais.width = canvas.width;
      camadaCanais.height = canvas.height;
      const c = camadaCanais.getContext('2d');
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const grad = c.createLinearGradient(0, 0, ponto0.x, 0);
      grad.addColorStop(0, corA(0));
      grad.addColorStop(0.6, corA(0.07));
      grad.addColorStop(1, corA(0.22));
      c.strokeStyle = desktop ? grad : corA(0.09);
      c.lineWidth = 1;
      for (const pts of canais) {
        c.beginPath();
        c.moveTo(pts[0].x, pts[0].y);
        for (let s = 1; s <= AMOSTRAS; s += 2) c.lineTo(pts[s].x, pts[s].y);
        c.stroke();
      }
    }

    function montar() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const rp = palco.getBoundingClientRect();
      const ra = alvo.getBoundingClientRect();
      W = rp.width; H = rp.height;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      desktop = W >= larguraDesktop;
      ponto0 = desktop
        ? { x: ra.left - rp.left + 6, y: ra.top - rp.top + ra.height / 2 }
        : { x: ra.left - rp.left + ra.width / 2, y: ra.top - rp.top + 6 };

      const n = Math.round((desktop ? 18 : 12) * densidade);
      canais = [];
      for (let k = 0; k < n; k++) {
        let p0;
        if (desktop) {
          p0 = { x: -40, y: H * (k + 0.5) / n + (Math.random() - 0.5) * (H / n) * 0.6 };
        } else {
          const lado = k % 2 === 0 ? -40 : W + 40;
          p0 = { x: lado, y: ponto0.y * (0.05 + 0.9 * Math.floor(k / 2) / (n / 2)) - 40 };
        }
        const dx = ponto0.x - p0.x;
        const p1 = { x: p0.x + dx * 0.45, y: p0.y };
        const p2 = { x: p0.x + dx * 0.8, y: ponto0.y + (p0.y - ponto0.y) * 0.22 };
        const p3 = desktop
          ? { x: ponto0.x, y: ponto0.y + (p0.y - ponto0.y) * 0.05 }
          : { x: ponto0.x + (p0.x - ponto0.x) * 0.05, y: ponto0.y };
        const pts = [];
        for (let s = 0; s <= AMOSTRAS; s++) pts.push(bezier(p0, p1, p2, p3, s / AMOSTRAS));
        canais.push(pts);
      }
      desenharCamadaCanais();

      // remedição (resize / fim da animação de entrada) mantém os leads em trânsito
      const qtd = Math.max(8, Math.round((desktop ? 46 : 26) * densidade * escala));
      if (leads.length !== qtd) {
        leads = [];
        for (let k = 0; k < qtd; k++) leads.push(novoLead(Math.random()));
      } else {
        leads.forEach((l) => { l.canal %= canais.length; });
      }
    }

    function ponto(pts, t) {
      const f = Math.max(0, Math.min(1, t)) * AMOSTRAS;
      const i = Math.floor(f), d = f - i;
      const a = pts[i], b = pts[Math.min(i + 1, AMOSTRAS)];
      return { x: a.x + (b.x - a.x) * d, y: a.y + (b.y - a.y) * d };
    }

    // branco → cor clara do tema
    const corT = (t, a) => `rgba(${Math.round(255 + (cr - 255) * t)},${Math.round(255 + (cg - 255) * t)},${Math.round(255 + (cb - 255) * t)},${a})`;

    function desenharLead(l) {
      if (l.t <= 0) return;
      const pts = canais[l.canal];
      const cauda = l.negocio ? 0.09 : 0.06;
      const cab = ponto(pts, l.t);
      const fim = ponto(pts, l.t - cauda);
      const alfa = Math.min(1, l.t * 6) * (l.negocio ? 0.95 : 0.7);

      const g = ctx.createLinearGradient(fim.x, fim.y, cab.x, cab.y);
      g.addColorStop(0, corT(l.t, 0));
      g.addColorStop(1, corT(l.t, alfa * 0.8));
      ctx.strokeStyle = g;
      ctx.lineWidth = l.r * 1.1;
      ctx.beginPath();
      const i0 = Math.max(0, Math.floor((l.t - cauda) * AMOSTRAS));
      const i1 = Math.floor(l.t * AMOSTRAS);
      ctx.moveTo(fim.x, fim.y);
      for (let s = i0 + 1; s <= i1; s++) ctx.lineTo(pts[s].x, pts[s].y);
      ctx.lineTo(cab.x, cab.y);
      ctx.stroke();

      if (l.negocio) {
        const rr = l.r * 6;
        ctx.globalAlpha = alfa * 0.55;
        ctx.drawImage(brilho, cab.x - rr, cab.y - rr, rr * 2, rr * 2);
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = corT(l.t, alfa);
      ctx.beginPath();
      ctx.arc(cab.x, cab.y, l.r, 0, Math.PI * 2);
      ctx.fill();
    }

    function desenharAlvo(agora) {
      // brilho pulsando suavemente onde os canais convergem
      const p = 0.5 + 0.5 * Math.sin(agora / 900);
      const raio = 90 + p * 20;
      ctx.globalAlpha = 0.5 + p * 0.22;
      ctx.drawImage(brilho, ponto0.x - raio, ponto0.y - raio, raio * 2, raio * 2);
      ctx.globalAlpha = 1;

      ctx.lineWidth = 1.5;
      for (const pu of pulsos) {
        ctx.strokeStyle = corA(0.45 * (1 - pu.t));
        ctx.beginPath();
        ctx.arc(ponto0.x, ponto0.y, 8 + pu.t * 70, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Se a média de quadro passar de ~22 ms (abaixo de ~45 fps), corta partículas (até 2x)
    function ajustarQualidade(dt) {
      somaDt += dt; nQuadros++;
      if (nQuadros < 90) return;
      const media = somaDt / nQuadros;
      somaDt = 0; nQuadros = 0;
      if (media > 0.022 && escala > 0.4) {
        escala *= 0.6;
        leads.length = Math.max(8, Math.round(leads.length * 0.6));
      }
    }

    function quadro(agora) {
      if (!rodando) return;
      const dt = Math.min(0.05, (agora - ultimo) / 1000);
      ultimo = agora;
      ajustarQualidade(dt);

      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(camadaCanais, 0, 0, W, H);
      ctx.lineCap = 'round';

      for (let k = 0; k < leads.length; k++) {
        const l = leads[k];
        // acelera um pouco perto do alvo, como se fosse puxado
        l.t += l.v * dt * (0.7 + l.t * 0.9);
        if (l.t >= 1) {
          if (l.negocio && pulsos.length < 6) pulsos.push({ t: 0 });
          leads[k] = novoLead(-Math.random() * 0.3);
          continue;
        }
        desenharLead(l);
      }

      for (const pu of pulsos) pu.t += dt / 1.4;
      pulsos = pulsos.filter((pu) => pu.t < 1);
      desenharAlvo(agora);

      raf = requestAnimationFrame(quadro);
    }

    function estatico() {
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(camadaCanais, 0, 0, W, H);
      ctx.lineCap = 'round';
      leads.forEach((l) => { l.t = 0.15 + Math.random() * 0.8; desenharLead(l); });
      desenharAlvo(0);
    }

    // Só anima com a aba visível e o palco na tela
    function atualizarLoop() {
      const deve = !reduzir && visivel && !document.hidden;
      if (deve && !rodando) {
        rodando = true;
        raf = requestAnimationFrame((t) => { ultimo = t; quadro(t); });
      } else if (!deve && rodando) {
        rodando = false;
        cancelAnimationFrame(raf);
      }
    }

    let espera;
    const remedir = () => {
      clearTimeout(espera);
      espera = setTimeout(() => { montar(); if (reduzir) estatico(); }, 120);
    };

    montar();
    if (reduzir) estatico();
    atualizarLoop();
    new ResizeObserver(remedir).observe(palco);
    document.addEventListener('visibilitychange', atualizarLoop);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entradas) => { visivel = entradas[0].isIntersecting; atualizarLoop(); }).observe(palco);
    }

    return { remedir };
  };
})();
