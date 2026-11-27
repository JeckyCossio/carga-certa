const test = require('node:test');
const assert = require('node:assert/strict');
const CC = require(process.env.MOTOR || '../app/motor.js');
const H = 3600e3;
const t0 = new Date(2024, 4, 6, 21, 45).getTime();
const ab = (id, cap, t, P, A, R, K, k = 1, extra = {}) => ({ id, cap, k, nk: 0, ultimo: { t, P, A, R, K, M: extra.M || 0 }, ...extra });
const quase = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-9, `${m || ''} ${a} ≠ ${b}`);
const demo = { abrigo: 'C', n: 17, dia: 6, hora: 21, min: 45, P: 120, A: 60, R: 90, K: 300, D: 0, M: 2 };

test('parâmetros visíveis: 3 L/pessoa/dia (Esfera p. 142) = 0,125 L/h; 15 L muda a conta', () => {
  assert.equal(CC.PADRAO.aguaLdia, 3);
  assert.equal(CC.AGUA_PH, 0.125);
  assert.equal(CC.PADRAO.refDia, 3);
  const a = ab('X', 100, t0 - 10 * H, 100, 2000, 500, 300);
  assert.equal(CC.estado(a, t0).aguaC, 2000 - 0.125 * 100 * 10);
  assert.equal(CC.estado(a, t0, { aguaLdia: 15 }).aguaC, 2000 - 0.625 * 100 * 10);
});

test('relato: forma ditada e QR (30 caracteres no cenário; v2 até 38; abrigo grande passa disso)', () => {
  const c = CC.codificarRelato(demo);
  assert.match(c, /^C17-T062145-P120-A60-R90-K300-D0-M2-[0-9A-Z]{2}$/);
  const q = CC.paraQR(c);
  assert.equal(q, c.replace(/-/g, ''));
  assert.equal(q.length, 30);
  assert.ok(q.length <= 38, 'cabe no QR v2 alfanumérico');
  const grande = CC.paraQR(CC.codificarRelato({ abrigo: 'MXA', n: 139, dia: 24, hora: 8, min: 5, P: 1390, A: 12000, R: 4000, K: 5000, D: 1, M: 120 }));
  assert.ok(grande.length > 38, 'abrigo grande vira v3: ' + grande.length);
  for (const t of [c, q, ' ' + c.toLowerCase().replace(/-/g, ' ') + ' ']) {
    const r = CC.lerRelato(t);
    assert.deepEqual([r.abrigo, r.n, r.P, r.A, r.R, r.K, r.D, r.M], ['C', 17, 120, 60, 90, 300, false, 2]);
  }
});

test('controle: TODA troca de 1 caractere e TODA inversão de 2 vizinhos é recusada', () => {
  for (const r of [demo,
    { abrigo: 'A', n: 3, dia: 6, hora: 19, min: 45, P: 250, A: 900, R: 800, K: 400, D: 0, M: 0 },
    { abrigo: 'MXA', n: 139, dia: 24, hora: 8, min: 5, P: 139, A: 1200, R: 400, K: 500, D: 1, M: 12 }]) {
    const c = CC.paraQR(CC.codificarRelato(r));
    let n = 0;
    for (let i = 0; i < c.length; i++) for (const x of CC.ALF) {
      if (x === c[i]) continue;
      const m = c.slice(0, i) + x + c.slice(i + 1);
      n++;
      assert.throws(() => CC.lerRelato(m), undefined, 'passou: ' + m);
    }
    for (let i = 0; i + 1 < c.length; i++) {
      if (c[i] === c[i + 1]) continue;
      const m = c.slice(0, i) + c[i + 1] + c[i] + c.slice(i + 2);
      n++;
      assert.throws(() => CC.lerRelato(m), undefined, 'passou: ' + m);
    }
    assert.ok(n > 800);
  }
});

test('qualquer símbolo extra no fim de relatos aleatórios é recusado', () => {
  let n = 0;
  for (let i = 0; i < 40; i++) {
    const r = {
      abrigo: 'C', n: (i % 90) + 1, dia: 6, hora: 21, min: i % 60,
      P: (i * 3) % 400, A: (i * 7) % 900, R: (i * 5) % 500, K: 100 + (i % 400), D: i % 2, M: i % 5,
    };
    const c = CC.paraQR(CC.codificarRelato(r));
    assert.doesNotThrow(() => CC.lerRelato(c));
    for (const x of CC.ALF) {
      assert.throws(() => CC.lerRelato(c + x), undefined, 'aceitou ' + c + x);
      n++;
    }
  }
  assert.equal(n, 40 * 32);
});

test('mutação: CRC com valor inicial 0 aceita "0" no fim; o controle atual recusa o mesmo código', () => {
  // Este corpo foi gerado com o CRC antigo (inicial 0, sem comprimento, sem XOR).
  // Acrescentar 0 desloca o controle para dentro de M e o resto continua 0 — o buraco.
  function crcFraco(simbolos) {
    let r = 0;
    for (const s of simbolos) for (let b = 4; b >= 0; b--) {
      const bit = ((s >> b) & 1) ^ ((r >> 9) & 1);
      r = (r << 1) & 0x3FF;
      if (bit) r ^= 0x233;
    }
    return r;
  }
  const furado = 'C3T062102P6A14R10K102D0M2790';
  const corpo = furado.slice(0, -2);
  const esp = furado.slice(-2);
  const fraco = crcFraco([...corpo].map(c => CC.ALF.indexOf(c)));
  assert.equal(CC.ALF[fraco >> 5] + CC.ALF[fraco & 31], esp, 'a mutação (inicial 0) deixaria este código passar');
  assert.throws(() => CC.lerRelato(furado));
  assert.throws(() => CC.lerRelato(CC.paraQR(CC.codificarRelato(demo)) + '0'));
});

test('A60 → A600 é recusado; zero à esquerda também', () => {
  const c = CC.paraQR(CC.codificarRelato(demo));
  assert.throws(() => CC.lerRelato(c.replace('A60', 'A600')));
  assert.throws(() => CC.lerRelato(c.replace('A60', 'A060')));
  assert.throws(() => CC.lerRelato(c.replace('M2', 'M02')));
});

test('inserção: sem garantia algébrica; 3 mil inserções aleatórias são recusadas', () => {
  const base = [
    CC.paraQR(CC.codificarRelato(demo)),
    CC.paraQR(CC.codificarRelato({ abrigo: 'A', n: 3, dia: 6, hora: 19, min: 45, P: 250, A: 900, R: 800, K: 400, D: 0, M: 0 })),
    CC.paraQR(CC.codificarRelato({ abrigo: 'D', n: 2, dia: 6, hora: 1, min: 45, P: 100, A: 450, R: 350, K: 250, D: 0, M: 0 })),
  ];
  let n = 0;
  for (let i = 0; i < 3000; i++) {
    const c = base[i % base.length];
    const pos = i % (c.length + 1);
    const ch = CC.ALF[i % CC.ALF.length];
    const m = c.slice(0, pos) + ch + c.slice(pos);
    if (m === c) continue;
    assert.throws(() => CC.lerRelato(m));
    n++;
  }
  assert.ok(n >= 3000);
});

test('visto: litros, saída, remoções e 2 caracteres de eco; o abrigo confere offline', () => {
  const rel = CC.lerRelato(CC.codificarRelato(demo));
  const v = CC.lerVisto(CC.paraQR(CC.codificarVisto({ abrigo: 'C', n: 17, eco: rel.ctl, A: 300, hora: 22, min: 15, M: 2 })));
  assert.deepEqual([v.A, v.hora, v.min, v.M, v.eco], [300, 22, 15, 2, rel.ctl]);
  assert.equal(v.eco.length, 2);
  assert.equal(CC.conferirVisto(v, rel).ok, true);
  const outro = CC.lerRelato(CC.codificarRelato({ ...demo, A: 80 }));
  const v2 = CC.lerVisto(CC.codificarVisto({ abrigo: 'C', n: 17, eco: outro.ctl, A: 300, hora: 22, min: 15, M: 2 }));
  assert.equal(CC.conferirVisto(v2, rel).ok, false);
  assert.throws(() => CC.lerVisto(CC.paraQR(CC.codificarVisto({ abrigo: 'C', n: 17, eco: rel.ctl, A: 300, hora: 22, min: 15, M: 2 })) + '0'));
});

test('SMS: o código é extraído do texto e um SMS sem código é recusado', () => {
  const c = CC.codificarRelato(demo);
  const r = CC.extrairRelato(`Carga Certa relato do abrigo: ${c}. Obrigado.`);
  assert.equal(r.n, 17);
  assert.equal(r.A, 60);
  assert.throws(() => CC.extrairRelato('cheguei bem, sem código'));
});

test('símbolo a mais no fim é o mesmo erro no ditado e no SMS', () => {
  const ditado = CC.codificarRelato(demo);
  const compacto = CC.paraQR(ditado);
  const msg = /controle não confere, peça para repetir/;
  assert.throws(() => CC.lerRelato(compacto + '0'), msg);
  assert.throws(() => CC.lerRelato(ditado + '0'), msg);
  assert.throws(() => CC.extrairRelato(compacto + '0'), msg);
  assert.throws(() => CC.extrairRelato(ditado + '0'), msg);
  assert.throws(() => CC.extrairRelato('Carga Certa ' + ditado + '0'), msg);
  assert.throws(() => CC.extrairRelato('aviso ' + compacto + '0 fim'), msg);
  const ruim = ditado.slice(0, -1) + (ditado.endsWith('A') ? 'B' : 'A');
  assert.throws(() => CC.lerRelato(ruim), msg);
  assert.throws(() => CC.extrairRelato('central: ' + ruim + ' fim'), msg);
});

test('SMS do botão: Carga Certa não cola no código', () => {
  const c = CC.codificarRelato(demo);
  const corpo = 'Carga Certa ' + c;
  for (const href of [
    'sms:51999990000&body=' + encodeURIComponent(corpo),
    'sms:51999990000?body=' + encodeURIComponent(corpo),
  ]) {
    const body = decodeURIComponent(href.split(/[?&]body=/)[1]);
    assert.equal(CC.extrairRelato(body).n, 17);
    assert.equal(CC.extrairRelato(body).ctl, c.slice(-2));
  }
  assert.equal(CC.extrairRelato('antes\n' + c.toLowerCase() + '\ndepois').A, 60);
  assert.equal(CC.extrairRelato('texto antes ' + c.replace(/-/g, '') + ' texto depois').P, 120);
  assert.equal(CC.extrairRelato('Carga\nCerta\n' + c).M, 2);
});

test('horário depois do relógio, no mesmo dia, é futuro', () => {
  const agora = new Date(2024, 10, 6, 21, 45).getTime();
  assert.throws(() => CC.instanteDoRelato({ dia: 6, hora: 21, min: 50 }, agora), /horário no futuro: confira o relógio/);
  assert.equal(CC.instanteDoRelato({ dia: 6, hora: 21, min: 45 }, agora), agora);
});

test('plausibilidade bloqueante em A, R, M, P e K, também no 1º relato', () => {
  assert.equal(CC.alertasPlausibilidade(demo, null).length, 0, 'o relato da demo não trava');
  assert.ok(CC.alertasPlausibilidade({ ...demo, M: 200, P: 120 }, null).some(a => a.campo === 'M'));
  assert.ok(CC.alertasPlausibilidade({ ...demo, A: 6000, P: 10 }, null).some(a => a.campo === 'A'));
  assert.ok(CC.alertasPlausibilidade({ ...demo, R: 5000, P: 10 }, null).some(a => a.campo === 'R'));
  assert.ok(CC.alertasPlausibilidade({ ...demo, K: 9000 }, null).some(a => a.campo === 'K'));
  assert.ok(CC.alertasPlausibilidade({ ...demo, P: 8000 }, null).some(a => a.campo === 'P'));
  const anterior = { P: 80, A: 500, R: 300, K: 300, M: 10 };
  const mudou = CC.alertasPlausibilidade(demo, anterior);
  assert.ok(mudou.some(a => a.campo === 'A'));
  assert.ok(mudou.some(a => a.campo === 'R'));
  assert.ok(mudou.some(a => a.campo === 'M'));
});

test('P = 0: autonomia infinita e o manifesto não divide por zero', () => {
  const e = CC.estado(ab('Z', 100, t0, 0, 40, 10, 50), t0);
  assert.equal(e.hAguaC, Infinity);
  assert.equal(e.hRefC, Infinity);
  assert.equal(e.necInformada, 0);
  const m = CC.manifesto([ab('Z', 100, t0, 0, 40, 10, 50), ab('A', 100, t0 - H, 10, 0, 0, 50)], t0, 100, 24);
  assert.equal(m.linhas[0].id, 'A');
  assert.equal(m.linhas[1].id, 'Z');
});

test('k por abrigo: 500 → 60 L em 30 h com 80 → 120 pessoas', () => {
  const r1 = { t: t0 - 30 * H, P: 80, A: 500, D: false }, r2 = { t: t0, P: 120, A: 60, D: false };
  const ko = CC.kObs(r1, r2, 0);
  quase(ko, 440 / 375);
  const { k, n } = CC.kAbrigo([ko]);
  quase(k, (440 / 375 + 1) / 2);
  assert.equal(n, 1);
  assert.equal(CC.kObs(r1, { ...r2, D: true }, 0), null);
  assert.equal(CC.kObs(r1, { ...r2, t: r1.t + 0.5 * H }, 0), null);
  const tetoK = CC.kAbrigo([50]);
  assert.equal(tetoK.k, 3);
  assert.equal(tetoK.noTeto, true);
  assert.equal(CC.kAbrigo([]).k, 1);
});

test('entregas registradas entram no k_obs e no estoque depois do relato', () => {
  const r1 = { t: t0 - 30 * H, P: 80, A: 500, D: false }, r2 = { t: t0, P: 120, A: 60, D: false };
  quase(CC.kObs(r1, r2, 300), 740 / 375);
  const a = ab('C', 150, t0 - 4 * H, 120, 60, 90, 300, 1, { entregas: [{ t: t0 - 2 * H, L: 300 }, { t: t0 - 5 * H, L: 999 }] });
  assert.equal(CC.estado(a, t0).aguaC, 60 + 300 - 0.125 * 120 * 4);
});

test('faixa pela idade: C com relato de 30 h', () => {
  const e = CC.estado(ab('C', 150, t0 - 30 * H, 80, 500, 300, 300), t0);
  assert.equal(e.aguaC, 200);
  assert.equal(e.aguaP, 0);
  assert.equal(e.hAguaC, 20);
  assert.equal(e.necInformada, 40);
  assert.equal(e.necCapacidade, 450);
  const novo = CC.estado(ab('C', 150, t0 - 2 * H, 80, 500, 300, 300), t0);
  assert.ok((novo.aguaC - novo.aguaP) < (e.aguaC - e.aguaP));
});

test('Maria Auxiliadora: 139 pessoas, capacidade 100 → pessimista usa 139', () => {
  const e = CC.estado(ab('MAU', 100, t0 - 10 * H, 139, 500, 400, 300), t0);
  assert.equal(e.cap, 139);
  assert.ok(e.aguaP <= e.aguaC && e.hAguaP <= e.hAguaC && e.refP <= e.refC);
  assert.ok(e.necCapacidade >= e.necInformada);
});

test('sem capacidade cadastrada: pessimista por parâmetro', () => {
  const e = CC.estado(ab('S', 0, t0 - 10 * H, 100, 500, 400, 300), t0);
  assert.equal(e.cap, 120);
  assert.equal(e.capPorParametro, true);
  assert.equal(CC.estado(ab('S', 0, t0 - 10 * H, 100, 500, 400, 300), t0, { crescSemCap: 0 }).cap, 100);
});

test('pessimista nunca usa k < 1', () => {
  const e = CC.estado(ab('X', 100, t0 - 10 * H, 100, 500, 500, 300, 0.6), t0);
  assert.equal(e.aguaP, 500 - 0.125 * 1 * 100 * 10);
  assert.equal(e.aguaC, 500 - 0.125 * 0.6 * 100 * 10);
});

test('manifesto: ordem pelo central, quantidade pessimista, 700 kg, 24 h', () => {
  const abs = [
    ab('A', 300, t0 - 2 * H, 250, 900, 800, 400),
    ab('B', 200, t0 - 10 * H, 180, 520, 420, 300),
    ab('C', 150, t0 - 30 * H, 80, 500, 300, 300),
    ab('D', 120, t0 - 20 * H, 100, 450, 350, 250),
  ];
  const m = CC.manifesto(abs, t0, 700, 24);
  assert.deepEqual(m.linhas.map(l => [l.id, l.precisa, l.leva]), [['B', 330, 300], ['D', 210, 210], ['C', 450, 190], ['A', 75, 0]]);
  assert.equal(m.linhas[0].motivoFalta, 'limite de descarga do abrigo');
  assert.equal(m.linhas[2].motivoFalta, 'caminhão cheio');
  abs[2] = ab('C', 150, t0, 120, 60, 90, 300, (440 / 375 + 1) / 2, { M: 2 });
  const m2 = CC.manifesto(abs, t0, 700, 24);
  assert.deepEqual(m2.linhas.map(l => [l.id, l.necInformada, l.precisa, l.leva, l.falta]), [['C', 332, 429, 300, 129], ['B', 245, 330, 300, 30], ['D', 100, 210, 100, 110], ['A', 0, 75, 0, 75]]);
  assert.equal(m2.linhas[0].M, 2);
});

test('mês do relato: dia 31 às 23h visto em 02/06 01h é 31/05', () => {
  const r = { dia: 31, hora: 23, min: 0 };
  const agora = new Date(2024, 5, 2, 1, 0).getTime();
  assert.equal(CC.instanteDoRelato(r, agora), new Date(2024, 4, 31, 23, 0).getTime());
});

test('com k congelado (não é a tela): 15 L, B e D secos, C ~1 h, A ~3 h', () => {
  const k = (440 / 375 + 1) / 2;
  const p = { aguaLdia: 15 };
  const A = CC.estado(ab('A', 300, t0 - 2 * H, 250, 900, 800, 400), t0, p);
  const B = CC.estado(ab('B', 200, t0 - 10 * H, 180, 520, 420, 300), t0, p);
  const C = CC.estado(ab('C', 150, t0, 120, 60, 90, 300, k), t0, p);
  const D = CC.estado(ab('D', 120, t0 - 20 * H, 100, 450, 350, 250), t0, p);
  assert.equal(B.aguaC, 0);
  assert.equal(D.aguaC, 0);
  assert.ok(C.hAguaC > 0.6 && C.hAguaC < 1.2, 'C ' + C.hAguaC);
  assert.ok(A.hAguaC > 2.5 && A.hAguaC < 4.5, 'A ' + A.hAguaC);
});
