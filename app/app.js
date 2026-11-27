const $ = id => document.getElementById(id);
const f0 = x => Math.round(x).toLocaleString('pt-BR');
const f1 = x => (Number.isFinite(x) ? x.toFixed(1).replace('.', ',') : '∞');
const horaTxt = (h, m) => String(h).padStart(2, '0') + 'h' + String(m).padStart(2, '0');

function qr(el, txt) {
  const q = qrcode(0, 'M');
  q.addData(CC.compacta(txt), 'Alphanumeric');
  q.make();
  el.innerHTML = q.createSvgTag({ cellSize: 8, margin: 4 });
  el.dataset.modulos = q.getModuleCount();
  el.dataset.texto = CC.compacta(txt);
}
const ditavel = c => {
  const partes = c.split('-');
  const ctl = partes.pop();
  const corpo = partes.map(p => p.replace(/^([A-Z]+)(\d+)$/, '$1 $2')).join(' · ');
  const falaCtl = [...ctl].join(' ');
  return `${corpo} · controle ${falaCtl}`;
};
const NOME_CAMPO = { A: 'Água', R: 'Refeições', M: 'Remoções', P: 'Pessoas', K: 'Consigo receber e guardar' };

document.querySelectorAll('input, textarea').forEach(el => {
  el.setAttribute('autocomplete', 'off');
  el.setAttribute('autocorrect', 'off');
  el.setAttribute('spellcheck', 'false');
});

let codAtual = '';
function smsHref() {
  const n = $('smsNum').value.replace(/[^\d+]/g, '');
  const body = encodeURIComponent('Carga Certa ' + codAtual);
  const ios = /iPhone|iPad|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document || /iPhone|iPad/.test(navigator.userAgent);
  return 'sms:' + n + (ios ? '&' : '?') + 'body=' + body;
}
$('smsNum').addEventListener('change', () => {
  localStorage.setItem('smsCentral', $('smsNum').value);
  if (codAtual) $('sms').href = smsHref();
});
if (localStorage.getItem('smsCentral')) $('smsNum').value = localStorage.getItem('smsCentral');

$('gerar').onclick = () => {
  const [h, m] = $('fT').value.split(':').map(Number);
  const c = CC.codificarRelato({
    abrigo: $('fAb').value.toUpperCase(), n: +$('fN').value, dia: +$('fDia').value,
    hora: h, min: m, P: +$('fP').value, A: +$('fA').value, R: +$('fR').value,
    K: +$('fK').value, D: $('fD').checked, M: +$('fM').value,
  });
  localStorage.setItem('ultimoRelato', c);
  codAtual = c;
  $('codRel').textContent = c;
  const nSim = CC.paraQR(c).length;
  $('dita').textContent = `QR com ${nSim} símbolos (neste cenário são 30). Os hífens não entram no QR e não se falam. 6 é "meia". Para ditar: ` + ditavel(c);
  $('blocoCod').hidden = false;
  $('sms').href = smsHref();
  qr($('qrTela'), c);
  $('codTela').textContent = c;
};
$('mostrarQR').onclick = () => { $('tela').hidden = false; };
$('imprimir').onclick = e => { e.stopPropagation(); print(); };
$('tela').onclick = e => { if (e.target.id !== 'imprimir') $('tela').hidden = true; };

$('conferir').onclick = () => {
  try {
    const v = CC.lerVisto($('vIn').value);
    const r = CC.lerRelato(localStorage.getItem('ultimoRelato') || '');
    const c = CC.conferirVisto(v, r);
    $('vMsg').className = c.ok ? 'ok' : 'erro';
    $('vMsg').textContent = c.ok
      ? `Recibo conferido: a central registrou o seu relato nº ${v.n} com o mesmo controle (${v.eco}). Caminhão com ${v.A} L de água, saída ${horaTxt(v.hora, v.min)}; ${v.M} remoção(ões) confirmada(s). Os 2 caracteres de eco dispensam ler o relato de volta.`
      : c.motivo;
  } catch (e) {
    $('vMsg').className = 'erro';
    $('vMsg').textContent = 'Visto recusado: ' + e.message;
  }
};

const pessoas = () => JSON.parse(localStorage.getItem('pessoas') || '[]');
function desenhaPessoas() {
  const ps = pessoas();
  const anoLim = new Date().getFullYear() - 18;
  $('pLista').innerHTML = ps.map(p => {
    const menor = p.ano && p.ano > anoLim;
    return `<li>${p.nome.replace(/</g, '&lt;')} (${p.ano || '?'})${p.rem ? ' — remoção' : ''}${menor ? ' — menor de idade (art. 14)' : ''}</li>`;
  }).join('');
  $('pResumo').textContent = `${ps.length} pessoa(s) na lista; ${ps.filter(p => p.rem).length} precisam de remoção.`;
}
$('pAdd').onclick = () => {
  if (!$('pNome').value.trim()) return;
  const ps = pessoas();
  ps.push({ nome: $('pNome').value.trim(), ano: +$('pAno').value || null, rem: $('pRem').checked });
  localStorage.setItem('pessoas', JSON.stringify(ps));
  $('pNome').value = '';
  $('pAno').value = '';
  $('pRem').checked = false;
  desenhaPessoas();
};
$('pUsar').onclick = () => {
  const ps = pessoas();
  $('fP').value = ps.length;
  $('fM').value = ps.filter(p => p.rem).length;
};
function baixar(nome, texto, tipo) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([texto], { type: tipo }));
  a.download = nome;
  a.click();
}
$('pCsv').onclick = () => {
  const t = 'nome;ano;remocao;menor\n' + pessoas().map(p => {
    const menor = p.ano && p.ano > new Date().getFullYear() - 18 ? 1 : 0;
    return [p.nome, p.ano || '', p.rem ? 1 : 0, menor].join(';');
  }).join('\n');
  baixar('abrigo_lista.csv', t, 'text/csv');
};
$('pPfif').onclick = () => {
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const pessoasXml = pessoas().map((p, i) => `  <pfif:person>
    <pfif:person_record_id>carga-certa-local/${i + 1}</pfif:person_record_id>
    <pfif:full_name>${esc(p.nome)}</pfif:full_name>
    <pfif:note>ano ${p.ano || ''}; remocao ${p.rem ? 1 : 0}</pfif:note>
  </pfif:person>`).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<pfif:pfif xmlns:pfif="http://zesty.ca/pfif/1.4">\n${pessoasXml}\n</pfif:pfif>\n`;
  baixar('abrigo_lista.pfif.xml', xml, 'application/xml');
};
$('pApagar').onclick = () => {
  let pin = localStorage.getItem('pinLista');
  if (!pin) {
    pin = prompt('Crie um PIN para proteger a lista (LGPD art. 46).');
    if (!pin) return;
    localStorage.setItem('pinLista', pin);
  }
  const pedido = prompt('PIN para apagar a lista local');
  if (pedido !== pin) { alert('PIN não confere. A lista continua neste aparelho.'); return; }
  localStorage.removeItem('pessoas');
  desenhaPessoas();
};

const now = new Date();
const AGORA = new Date(now.getFullYear(), now.getMonth(), CENARIO.agora.dia, CENARIO.agora.hora, CENARIO.agora.min).getTime();
$('relogio').textContent = new Date(AGORA).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const sela = c => c + '-' + CC.controle(c.replace(/-/g, ''));
const recebidos = {};
CENARIO.abrigos.forEach(a => { recebidos[a.id] = a.relatos.map(sela); });
const entregas = {};
let ultimoRecebido = null;
let pendente = null;
let fotoAntes = null;

const params = () => ({ aguaLdia: +$('pAgua').value, refDia: +$('pRef').value, crescSemCap: (+$('pCres').value) / 100 });

function tabelaMan(m, referencia) {
  const ref = referencia ? Object.fromEntries(referencia.linhas.map(l => [l.id, l.leva])) : null;
  return `<div class="rol"><table><thead><tr><th>#</th><th>Abrigo</th><th>Precisa</th><th>Leva</th><th>Falta</th><th>Remoção</th></tr></thead><tbody>` +
    m.linhas.map((l, i) => {
      const mudou = ref && ref[l.id] !== l.leva;
      const falta = l.falta
        ? `${l.falta} L<div class="motivo">${l.motivoFalta}${l.motivoFalta.startsWith('limite') ? ' · ' + l.K + ' kg' : ''}</div>`
        : '—';
      const cel = (rotulo, classe, html) => `<td data-rotulo="${rotulo}" class="${classe}">${html}</td>`;
      return `<tr data-id="${l.id}" class="${mudou ? 'mudou' : ''}">${cel('Ordem', 'num', i + 1)}${cel('Abrigo', '', l.id)}${cel('Precisa', 'num', l.precisa + ' L')}${cel('Leva', 'leva num', l.leva + ' L')}${cel('Falta', 'falta', falta)}${cel('Remoção', 'num', l.M || '—')}</tr>`;
    }).join('') + '</tbody></table></div>';
}

function barraAgua(e) {
  const escala = Math.max(e.aguaC, e.aguaP, 1);
  const pess = Math.max(0, Math.min(100, (e.aguaP / escala) * 100));
  const cent = Math.max(0, Math.min(100, (e.aguaC / escala) * 100));
  const esq = Math.min(pess, cent);
  const larg = Math.max(cent - esq, 0.8);
  return `<div class="barra-leg"><span>pessimista ${f0(e.aguaP)} L</span><span>central ${f0(e.aguaC)} L</span></div>
    <div class="barra" role="img" aria-label="de ${f0(e.aguaP)} a ${f0(e.aguaC)} litros">
      <div class="cheio" style="width:${cent}%"></div>
      <div class="incerto" style="left:${esq}%;width:${larg}%"></div>
      <i class="marca pess" style="left:${pess}%"></i>
      <i class="marca cent" style="left:${cent}%"></i>
    </div>`;
}

function desenha() {
  const p = params(), hz = +$('hor').value;
  const abs = CENTRAL.montar(CENARIO.abrigos, recebidos, AGORA, entregas, p);
  const estados = abs.map(a => ({ a, e: CC.estado(a, AGORA, p, hz) }));
  $('cards').innerHTML = estados.map(({ a, e }) => {
    const av = [];
    if (e.capPorParametro) av.push('sem capacidade: faixa por parâmetro');
    if (e.kNoTeto) av.push('k no teto (3): o consumo real pode ser maior');
    const cobre = `estoque cobre as ${hz} h`;
    const informada = e.necInformada === 0 ? cobre : `Para ${hz} h: <b>${e.necInformada} L</b>`;
    const encher = e.necCapacidade === 0 ? cobre : `<b>${e.necCapacidade} L</b> (${e.cap})`;
    return `<article class="card" data-id="${a.id}"><header><h3>${a.nome}</h3><span>dado de ${f1(e.idade)} h</span></header>
      ${barraAgua(e)}
      <p class="meta"><span>Água <b>${f1(e.hAguaP)}–${f1(e.hAguaC)} h</b></span>
      <span>Refeição <b>${f1(e.hRefP)}–${f1(e.hRefC)} h</b></span></p>
      <p class="nec">${informada} (${e.P} pessoas) · se encher, ${encher}</p>
      <p class="meta"><span>Remoção <b>${e.M || '—'}</b></span>
      <span>Recebe e guarda <b>${e.K} kg</b></span></p>
      </article>`;
  }).join('');
  $('kNotas').innerHTML = estados.map(({ a, e }) => `<li>${a.id}: k ${e.k.toFixed(2).replace('.', ',')} (${e.nk} ${e.nk === 1 ? 'intervalo' : 'intervalos'})${e.kNoTeto ? ' — no teto' : ''}${e.capPorParametro ? ' — faixa por parâmetro' : ''}</li>`).join('');
  const m = CC.manifesto(abs, AGORA, +$('cap').value, hz, p);
  window.__man = m;
  if (!fotoAntes) fotoAntes = JSON.parse(JSON.stringify(m));
  $('manAntes').innerHTML = tabelaMan(fotoAntes);
  $('manDepois').innerHTML = tabelaMan(m, fotoAntes);
}
function aceitar(r, c) {
  if (!recebidos[r.abrigo].includes(c)) recebidos[r.abrigo].push(c);
  ultimoRecebido = r;
  $('vM').value = r.M;
  $('cMsg').className = 'ok';
  $('cMsg').textContent = `Recebido: ${r.abrigo}${r.n}. Entrou no manifesto.`;
  $('gate').hidden = true;
  pendente = null;
  desenha();
}
function receber(txt) {
  try {
    const r = CC.lerRelato(txt);
    const c = CC.codificarRelato(r);
    if (!recebidos[r.abrigo]) throw new Error('abrigo não cadastrado');
    CC.instanteDoRelato(r, AGORA);
    if (recebidos[r.abrigo].includes(c)) {
      pendente = null;
      $('gate').hidden = true;
      $('cMsg').className = 'ok';
      $('cMsg').textContent = `O relato ${r.abrigo}${r.n} já estava na central.`;
      return true;
    }
    const antCod = recebidos[r.abrigo][recebidos[r.abrigo].length - 1];
    const ant = antCod ? CC.lerRelato(antCod) : null;
    const avisos = CC.alertasPlausibilidade(r, ant);
    if (avisos.length) {
      pendente = { r, c };
      $('gate').hidden = false;
      $('gateLista').innerHTML = avisos.map(a => `<li><b>${NOME_CAMPO[a.campo] || a.campo}.</b> ${a.texto}</li>`).join('');
      $('cMsg').className = 'aviso';
      $('cMsg').textContent = 'Fora do plausível. Confirme ou descarte — ainda não entrou no manifesto.';
      return false;
    }
    aceitar(r, c);
    return true;
  } catch (e) {
    pendente = null;
    $('gate').hidden = true;
    $('cMsg').className = 'erro';
    $('cMsg').textContent = 'Recusado: ' + e.message;
    return false;
  }
}
$('receber').onclick = () => receber($('cIn').value);
$('smsExtrair').onclick = () => {
  try {
    const r = CC.extrairRelato($('smsIn').value);
    $('cIn').value = CC.codificarRelato(r);
    receber($('cIn').value);
  } catch (e) {
    pendente = null;
    $('gate').hidden = true;
    $('cMsg').className = 'erro';
    $('cMsg').textContent = 'Recusado: ' + e.message;
  }
};
$('confirmo').onclick = () => { if (pendente) aceitar(pendente.r, pendente.c); };
$('descartar').onclick = () => {
  pendente = null;
  $('gate').hidden = true;
  $('cMsg').className = 'erro';
  $('cMsg').textContent = 'Relato descartado. O manifesto não mudou.';
};
['cap', 'hor', 'pAgua', 'pRef', 'pCres'].forEach(i => { $(i).onchange = desenha; });

$('visto').onclick = () => {
  if (!ultimoRecebido) { $('codVis').textContent = 'Receba um relato antes de gerar o recibo.'; return; }
  const l = window.__man.linhas.find(x => x.id === ultimoRecebido.abrigo);
  const [h, m] = $('sai').value.split(':').map(Number);
  const v = CC.codificarVisto({ abrigo: ultimoRecebido.abrigo, n: ultimoRecebido.n, eco: ultimoRecebido.ctl, A: l.leva, hora: h, min: m, M: +$('vM').value });
  $('codVis').textContent = v;
  qr($('qrVis'), v);
};
$('entrega').onclick = () => {
  const id = $('eAb').value.toUpperCase();
  if (!recebidos[id]) { $('eMsg').textContent = 'abrigo não cadastrado'; return; }
  const [h, m] = $('eH').value.split(':').map(Number);
  const d = new Date(AGORA);
  const t = new Date(d.getFullYear(), d.getMonth(), +$('eDia').value, h, m).getTime();
  (entregas[id] = entregas[id] || []).push({ t, L: +$('eL').value });
  $('eMsg').textContent = `Entrega de ${$('eL').value} L no ${id} registrada.`;
  desenha();
};

$('cam').onclick = async () => {
  const v = $('v'), cv = $('cv'), ctx = cv.getContext('2d', { willReadFrequently: true });
  const s = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 } } });
  v.srcObject = s;
  v.hidden = false;
  await v.play();
  let ult = '', n = 0;
  (function tick() {
    if (v.readyState >= 2) {
      const W = v.videoWidth, H = v.videoHeight;
      let im;
      if (n++ % 2 === 0) {
        const L = Math.min(W, H), h = L >> 1;
        cv.width = h; cv.height = h;
        ctx.drawImage(v, (W - L) / 2, (H - L) / 2, L, L, 0, 0, h, h);
        im = ctx.getImageData(0, 0, h, h);
      } else {
        cv.width = W; cv.height = H;
        ctx.drawImage(v, 0, 0);
        im = ctx.getImageData(0, 0, W, H);
      }
      const r = jsQR(im.data, im.width, im.height);
      if (r && r.data !== ult) {
        ult = r.data;
        window.__estrategia = (n % 2 === 1) ? 'recorte' : 'inteiro';
        $('cIn').value = r.data;
        receber(r.data);
      }
    }
    requestAnimationFrame(tick);
  })();
};

$('csv').onclick = () => {
  $('csvout').textContent = 'ordem;abrigo;precisa_se_encher_L;precisa_lotacao_informada_L;leva_L;falta_L;motivo;remocoes\n' +
    window.__man.linhas.map((l, i) => [i + 1, l.id, l.precisa, l.necInformada, l.leva, l.falta, l.motivoFalta, l.M].join(';')).join('\n');
};

function listasImportadas() { return JSON.parse(localStorage.getItem('listasImportadas') || '[]'); }
function mostraBusca() {
  const q = $('buscaNome').value.trim().toLowerCase();
  const ps = listasImportadas();
  const hit = q ? ps.filter(p => p.nome.toLowerCase().includes(q)) : ps;
  $('buscaRes').innerHTML = hit.map(p => `<li>${p.nome.replace(/</g, '&lt;')} (${p.ano || '?'})${p.rem ? ' — remoção' : ''}</li>`).join('') || '<li>Nenhuma pessoa com esse nome.</li>';
}
$('importar').onclick = () => {
  const bruto = $('importaLista').value;
  const ps = listasImportadas();
  if (bruto.includes('<pfif:full_name') || bruto.includes('<full_name')) {
    const nomes = [...bruto.matchAll(/<(?:pfif:)?full_name>([^<]*)<\//g)].map(m => m[1]);
    const notas = [...bruto.matchAll(/<(?:pfif:)?note>([^<]*)<\//g)];
    nomes.forEach((nome, i) => {
      const nota = (notas[i] && notas[i][1]) || '';
      const ano = +(nota.match(/ano\s+(\d+)/) || [])[1] || null;
      ps.push({ nome, ano, rem: /remocao 1/.test(nota) });
    });
  } else {
    bruto.split('\n').forEach(linha => {
      const [nome, ano, rem] = linha.split(';');
      if (!nome || nome.toLowerCase() === 'nome') return;
      ps.push({ nome: nome.trim(), ano: +ano || null, rem: rem === '1' });
    });
  }
  localStorage.setItem('listasImportadas', JSON.stringify(ps));
  $('importaLista').value = '';
  mostraBusca();
};
$('buscaNome').oninput = mostraBusca;
$('limparBusca').onclick = () => {
  localStorage.removeItem('listasImportadas');
  mostraBusca();
};

$('abaAbrigo').onclick = () => {
  $('abrigo').hidden = false; $('central').hidden = true;
  $('abaAbrigo').classList.add('on'); $('abaCentral').classList.remove('on');
};
$('abaCentral').onclick = () => {
  $('abrigo').hidden = true; $('central').hidden = false;
  $('abaCentral').classList.add('on'); $('abaAbrigo').classList.remove('on');
};
const rede = () => {
  const on = navigator.onLine;
  $('rede').textContent = on ? 'ONLINE' : 'OFFLINE';
  $('rede').className = 'rede ' + (on ? 'online' : 'offline');
};
addEventListener('online', rede);
addEventListener('offline', rede);
rede();
if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
desenhaPessoas();
desenha();
