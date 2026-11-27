// Carga Certa — motor. Funções puras, sem rede.
// Parâmetros VISÍVEIS na tela (PADRAO):
//   aguaLdia = 3  -> teto da ingestão de sobrevivência (beber e comer), Manual Esfera 2018, p. 142.
//   15 L          -> centro de recepção, estadia acima de 1 dia (Esfera).
//   refDia = 3    -> 3 refeições/pessoa/dia (MPRS, ITJ 01/2024).
//   crescSemCap = 0.2 -> valor de EXEMPLO do operador, SEM fonte; só sem capacidade cadastrada.
//
// Controle: CRC-10/ATM (x^10+x^9+x^5+x^4+x+1) com valor inicial 0x3FF, XOR final 0x3FF
// e o comprimento da mensagem dentro da conta. Valor inicial 0 deixava um "0" a mais
// no fim passar: o dígito era absorvido por M/A/R/K/P e o resto continuava batendo.
(function (raiz) {
  const PADRAO = { aguaLdia: 3, refDia: 3, crescSemCap: 0.2 };
  const AGUA_PH = PADRAO.aguaLdia / 24, H = 3600e3, K_MIN = 0.5, K_MAX = 3;
  const ALF = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // Crockford base32 (sem I, L, O, U)
  // Limites do aviso bloqueante. O relato da demo (A60 para 120 pessoas) fica abaixo.
  const PLAUS = { aguaPorPessoa: 40, refPorPessoa: 21, kgPorPessoa: 25, kgAbsoluto: 2000, pessoasAbsoluto: 5000 };
  const cfgDe = p => Object.assign({}, PADRAO, p || {});
  const teto = x => Math.ceil(x - 1e-9);
  const pad2 = n => String(n).padStart(2, '0');

  function crc10(simbolos) {
    let r = 0x3FF;
    const dados = simbolos.concat([simbolos.length & 31]);
    for (const s of dados) for (let b = 4; b >= 0; b--) {
      const bit = ((s >> b) & 1) ^ ((r >> 9) & 1);
      r = (r << 1) & 0x3FF;
      if (bit) r ^= 0x233;
    }
    return (r ^ 0x3FF) & 0x3FF;
  }
  function controle(corpo) {
    const s = [...corpo].map(c => {
      const i = ALF.indexOf(c);
      if (i < 0) throw new Error('caractere fora do alfabeto: ' + c);
      return i;
    });
    const c = crc10(s);
    return ALF[c >> 5] + ALF[c & 31];
  }
  const compacta = t => String(t).toUpperCase().replace(/[\s-]+/g, '');

  // Relato ditado: C17-T062145-P120-A60-R90-K300-D0-M2-XX
  // QR: C17T062145P120A60R90K300D0M2XX — 30 caracteres no cenário.
  // QR alfanumérico v2 cabe 38; abrigo grande (campos longos) vira v3.
  const RE_REL = /^([A-HJKMNP-TV-Z]{1,3})(\d{1,3})T(\d{6})P(\d{1,4})A(\d{1,5})R(\d{1,5})K(\d{1,5})D([01])M(\d{1,3})([0-9A-HJKMNP-TV-Z]{2})$/;
  function partesRelato(r) {
    return [`${r.abrigo}${r.n}`, `T${pad2(r.dia)}${pad2(r.hora)}${pad2(r.min)}`, `P${r.P}`, `A${r.A}`, `R${r.R}`, `K${r.K}`, `D${r.D ? 1 : 0}`, `M${r.M || 0}`];
  }
  function codificarRelato(r) {
    const p = partesRelato(r);
    return p.join('-') + '-' + controle(p.join(''));
  }
  const paraQR = cod => compacta(cod);

  function objetoRelato(m) {
    const T = m[3];
    return {
      abrigo: m[1], n: +m[2], dia: +T.slice(0, 2), hora: +T.slice(2, 4), min: +T.slice(4, 6),
      P: +m[4], A: +m[5], R: +m[6], K: +m[7], D: m[8] === '1', M: +m[9], ctl: m[10],
    };
  }
  function lerRelato(txt) {
    const t = compacta(txt), m = RE_REL.exec(t);
    if (!m) {
      // Símbolo a mais no fim: o miolo ainda tem cara de relato, o controle não.
      if (t.length > 2 && RE_REL.test(t.slice(0, -1))) throw new Error('controle não confere, peça para repetir');
      throw new Error('formato inválido');
    }
    if (controle(t.slice(0, -2)) !== m[10]) throw new Error('controle não confere, peça para repetir');
    const r = objetoRelato(m);
    if (paraQR(codificarRelato(r)) !== t) throw new Error('formato não canônico: confira zeros no fim');
    return r;
  }

  function simboloColado(bruto, inicio, fim) {
    const ant = inicio > 0 ? bruto[inicio - 1] : '';
    const dep = fim < bruto.length ? bruto[fim] : '';
    if (ALF.includes(ant) || ALF.includes(dep)) throw new Error('símbolo colado no código: peça para repetir');
  }
  function extrairRelato(txt) {
    const bruto = String(txt || '').toUpperCase();
    let formaSemControle = false;
    try { return lerRelato(bruto); } catch (e) {
      if (/não canônico|símbolo colado/.test(e.message)) throw e;
      if (/controle não confere/.test(e.message)) formaSemControle = true;
    }
    const reH = /[A-HJKMNP-TV-Z]{1,3}\d{1,3}-T\d{6}-P\d{1,4}-A\d{1,5}-R\d{1,5}-K\d{1,5}-D[01]-M\d{1,3}-[0-9A-HJKMNP-TV-Z]{2}/g;
    let achou;
    while ((achou = reH.exec(bruto))) {
      try {
        const r = lerRelato(achou[0]);
        simboloColado(bruto, achou.index, achou.index + achou[0].length);
        return r;
      } catch (e) {
        if (/símbolo colado|não canônico/.test(e.message)) throw e;
        if (/controle não confere/.test(e.message)) formaSemControle = true;
      }
    }
    // Forma compacta, mas a vizinhança é a do texto original: espaço e pontuação separam, símbolo colado não.
    const idxs = [];
    for (let i = 0; i < bruto.length; i++) if (ALF.includes(bruto[i])) idxs.push(i);
    const compact = idxs.map(i => bruto[i]).join('');
    for (let i = 0; i < compact.length; i++) {
      const fim = Math.min(compact.length, i + 48);
      for (let j = Math.max(i + 20, 0); j <= fim; j++) {
        try {
          const r = lerRelato(compact.slice(i, j));
          const rawIni = idxs[i], rawFim = idxs[j - 1];
          if (i > 0 && rawIni - idxs[i - 1] === 1) throw new Error('símbolo colado no código: peça para repetir');
          if (j < idxs.length && idxs[j] - rawFim === 1) throw new Error('símbolo colado no código: peça para repetir');
          return r;
        } catch (e) {
          if (/símbolo colado|não canônico/.test(e.message)) throw e;
          if (/controle não confere/.test(e.message)) formaSemControle = true;
        }
      }
    }
    if (formaSemControle) throw new Error('controle não confere, peça para repetir');
    throw new Error('nenhum relato válido na mensagem');
  }

  // Visto: V-C17-EXX-A300-S2215-M2-YY
  // E = eco do controle do relato. Dois caracteres dispensam reler o relato inteiro.
  const RE_VIS = /^V([A-HJKMNP-TV-Z]{1,3})(\d{1,3})E([0-9A-HJKMNP-TV-Z]{2})A(\d{1,5})S(\d{4})M(\d{1,3})([0-9A-HJKMNP-TV-Z]{2})$/;
  function codificarVisto(v) {
    const p = ['V', `${v.abrigo}${v.n}`, `E${v.eco}`, `A${v.A}`, `S${pad2(v.hora)}${pad2(v.min)}`, `M${v.M || 0}`];
    return p.join('-') + '-' + controle(p.join(''));
  }
  function lerVisto(txt) {
    const t = compacta(txt), m = RE_VIS.exec(t);
    if (!m) throw new Error('formato inválido');
    if (controle(t.slice(0, -2)) !== m[7]) throw new Error('controle não confere: peça para repetir');
    const v = { abrigo: m[1], n: +m[2], eco: m[3], A: +m[4], hora: +m[5].slice(0, 2), min: +m[5].slice(2), M: +m[6] };
    if (paraQR(codificarVisto(v)) !== t) throw new Error('formato não canônico: confira zeros no fim');
    return v;
  }
  function conferirVisto(visto, relatoEnviado) {
    if (visto.abrigo !== relatoEnviado.abrigo || visto.n !== relatoEnviado.n) return { ok: false, motivo: 'o visto é de outro relato' };
    if (visto.eco !== relatoEnviado.ctl) return { ok: false, motivo: 'a central anotou números diferentes: redite o relato' };
    return { ok: true };
  }

  function instanteDoRelato(r, agora) {
    const a = new Date(agora);
    for (let dm = 0; dm <= 2; dm++) {
      const d = new Date(a.getFullYear(), a.getMonth() - dm, r.dia, r.hora, r.min);
      if (d.getDate() === r.dia && d.getTime() <= agora) return d.getTime();
    }
    throw new Error('data do relato inválida');
  }

  function kObs(r1, r2, entreguesL, p) {
    const aph = cfgDe(p).aguaLdia / 24, dh = (r2.t - r1.t) / H;
    if (dh < 1 || r2.D) return null;
    const consumido = r1.A + (entreguesL || 0) - r2.A;
    const previsto = aph * (r1.P + r2.P) / 2 * dh;
    if (consumido < 0 || previsto <= 0) return null;
    return consumido / previsto;
  }
  function kAbrigo(obs) {
    const v = obs.filter(x => x != null);
    const bruto = (v.reduce((a, b) => a + b, 0) + 1) / (v.length + 1);
    return { k: Math.min(K_MAX, Math.max(K_MIN, bruto)), n: v.length, noTeto: bruto >= K_MAX };
  }

  function lotacaoPessimista(ab, P, p) {
    if (ab.cap > 0) return { L: Math.max(ab.cap, P), porParametro: false };
    return { L: teto(P * (1 + cfgDe(p).crescSemCap)), porParametro: true };
  }

  function horas(estoque, consumoHora) {
    if (!(consumoHora > 0)) return Infinity; // P = 0: ninguém consome, autonomia infinita
    return estoque / consumoHora;
  }

  function estado(ab, agora, p, horizonte) {
    const c = cfgDe(p), aph = c.aguaLdia / 24, rph = c.refDia / 24, hz = horizonte || 24;
    const r = ab.ultimo, idade = Math.max(0, (agora - r.t) / H), k = ab.k ?? 1, kp = Math.max(1, k);
    const lp = lotacaoPessimista(ab, r.P, p), cap = lp.L;
    const ent = (ab.entregas || []).filter(e => e.t > r.t && e.t <= agora).reduce((s, e) => s + e.L, 0);
    const aguaC = Math.max(0, r.A + ent - aph * k * r.P * idade);
    const aguaP = Math.max(0, r.A + ent - aph * kp * cap * idade);
    const refC = Math.max(0, r.R - rph * r.P * idade);
    const refP = Math.max(0, r.R - rph * cap * idade);
    return {
      id: ab.id, idade, k, nk: ab.nk || 0, kNoTeto: !!ab.kNoTeto, cap, capPorParametro: lp.porParametro,
      P: r.P, K: r.K, M: r.M || 0, entregueDepois: ent,
      aguaC, aguaP, refC, refP,
      hAguaC: horas(aguaC, aph * k * r.P), hAguaP: horas(aguaP, aph * kp * cap),
      hRefC: horas(refC, rph * r.P), hRefP: horas(refP, rph * cap),
      necInformada: Math.max(0, teto(aph * k * r.P * hz - aguaC)),
      necCapacidade: Math.max(0, teto(aph * kp * cap * hz - aguaP)),
    };
  }

  // Ordem: menor autonomia de água no CENTRAL primeiro.
  // Quantidade: necessidade PESSIMISTA (se encher até a capacidade), limitada por K e pelo caminhão.
  // Com dado novo isso ainda usa o teto de lotação: o abrigo pode receber gente antes do caminhão chegar.
  function manifesto(abrigos, agora, caminhaoKg, horizonte, p) {
    const es = abrigos.map(a => estado(a, agora, p, horizonte)).sort((x, y) => {
      const ax = Number.isFinite(x.hAguaC) ? x.hAguaC : 1e15;
      const ay = Number.isFinite(y.hAguaC) ? y.hAguaC : 1e15;
      return ax - ay || x.id.localeCompare(y.id);
    });
    let resta = caminhaoKg;
    const linhas = [];
    for (const e of es) {
      const precisa = e.necCapacidade;
      const leva = Math.min(precisa, e.K, resta);
      resta -= leva;
      linhas.push({
        id: e.id, hAguaC: e.hAguaC, precisa, necInformada: e.necInformada, leva, K: e.K, M: e.M,
        falta: precisa - leva,
        motivoFalta: precisa - leva === 0 ? '' : (leva === e.K && e.K < precisa ? 'limite de descarga do abrigo' : 'caminhão cheio'),
      });
    }
    return { linhas, sobra: resta };
  }

  function alertasPlausibilidade(r, anterior) {
    const avisos = [];
    const push = (campo, texto) => avisos.push({ campo, texto });
    if (r.M > r.P) push('M', `remoções (${r.M}) maiores que as pessoas no abrigo (${r.P})`);
    if (r.P > PLAUS.pessoasAbsoluto) push('P', `lotação ${r.P} acima de ${PLAUS.pessoasAbsoluto}`);
    if (r.P > 0 && r.A / r.P > PLAUS.aguaPorPessoa) push('A', `água por pessoa ${(r.A / r.P).toFixed(0)} L, acima de ${PLAUS.aguaPorPessoa} L`);
    if (r.P === 0 && r.A > PLAUS.aguaPorPessoa) push('A', `há ${r.A} L de água e nenhuma pessoa`);
    if (r.P > 0 && r.R / r.P > PLAUS.refPorPessoa) push('R', `refeições por pessoa ${(r.R / r.P).toFixed(0)}, acima de ${PLAUS.refPorPessoa}`);
    if (r.K > PLAUS.kgAbsoluto || (r.P > 0 && r.K / r.P > PLAUS.kgPorPessoa)) push('K', `conseguir receber e guardar ${r.K} kg não cabe no porte deste abrigo`);
    if (anterior) {
      for (const f of ['A', 'R', 'M', 'P', 'K']) {
        const ant = anterior[f];
        const nome = { A: 'Água', R: 'Refeições', M: 'Remoções', P: 'Pessoas', K: 'Consigo receber e guardar' }[f];
        if (ant > 0 && (r[f] > 2 * ant || r[f] < ant / 2)) push(f, `${nome} mudou mais que 2× (de ${ant} para ${r[f]})`);
      }
    }
    return avisos;
  }

  const api = {
    PADRAO, AGUA_PH, K_MAX, ALF, PLAUS, crc10, controle, compacta, paraQR,
    codificarRelato, lerRelato, extrairRelato, codificarVisto, lerVisto, conferirVisto,
    instanteDoRelato, kObs, kAbrigo, lotacaoPessimista, estado, manifesto, alertasPlausibilidade,
  };
  if (typeof module !== 'undefined') module.exports = api; else raiz.CC = api;
})(this);
