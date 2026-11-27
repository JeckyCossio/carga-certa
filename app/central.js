// Monta o estado da central a partir dos códigos recebidos (com controle) e das entregas.
(function (raiz) {
  const CC = raiz.CC || (typeof require !== 'undefined' ? require('./motor.js') : null);
  function montar(abrigosCad, codigosPorAbrigo, agora, entregasPorAbrigo, p) {
    return abrigosCad.map(a => {
      const rs = (codigosPorAbrigo[a.id] || []).map(c => {
        const r = CC.lerRelato(c);
        r.t = CC.instanteDoRelato(r, agora);
        return r;
      }).sort((x, y) => x.t - y.t);
      const ents = (entregasPorAbrigo && entregasPorAbrigo[a.id]) || [];
      const obs = [];
      for (let i = 1; i < rs.length; i++) {
        const noIntervalo = ents.filter(e => e.t > rs[i - 1].t && e.t <= rs[i].t).reduce((s, e) => s + e.L, 0);
        obs.push(CC.kObs(rs[i - 1], rs[i], noIntervalo, p));
      }
      const { k, n, noTeto } = CC.kAbrigo(obs);
      return { id: a.id, nome: a.nome, cap: a.cap, ultimo: rs[rs.length - 1], k, nk: n, kNoTeto: noTeto, entregas: ents };
    });
  }
  const api = { montar };
  if (typeof module !== 'undefined') module.exports = api; else raiz.CENTRAL = api;
})(this);
