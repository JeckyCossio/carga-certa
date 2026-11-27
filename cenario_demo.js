// Cenário FICTÍCIO da demo. Muçum foi uma das 12 cidades sem nenhuma operadora em 03/05/2024
// (Anatel, via TeleSíntese). Muçum e Encantado não estão no retrato UFRGS/Zenodo.
// "agora" = dia 06, 21h45 (mês e ano vêm do relógio da máquina).
(function (raiz) {
  const cenario = {
    agora: { dia: 6, hora: 21, min: 45 },
    caminhaoKg: 700,
    horizonteH: 24,
    abrigos: [
      { id: 'A', nome: 'Abrigo A · Canoas', cap: 300, relatos: ['A3-T061945-P250-A900-R800-K400-D0-M0'] },
      { id: 'B', nome: 'Abrigo B · São Leopoldo', cap: 200, relatos: ['B5-T061145-P180-A520-R420-K300-D0-M0'] },
      { id: 'C', nome: 'Abrigo C · Muçum, sem rede', cap: 150, relatos: ['C16-T051545-P80-A500-R300-K300-D0-M0'] },
      { id: 'D', nome: 'Abrigo D · Encantado', cap: 120, relatos: ['D2-T060145-P100-A450-R350-K250-D0-M0'] },
    ],
    novoRelatoC: { abrigo: 'C', n: 17, dia: 6, hora: 21, min: 45, P: 120, A: 60, R: 90, K: 300, D: 0, M: 2 },
  };
  if (typeof module !== 'undefined') module.exports = cenario; else raiz.CENARIO = cenario;
})(this);
