# Rubrica do revisor — Carga Certa (apresentação)

Nota de 0 a 10 em cada pilar. Aprovação: média ponderada ≥ 9,0 e nenhum pilar abaixo de 8,0.

| Pilar | Peso | O que olhar |
|---|---|---|
| 1. Facilidade de entender | 20% | Em cerca de 10 s dá para dizer o que o app faz e qual é o próximo toque em cada aba. O texto de abertura, os três passos do abrigo e o bloco "Receber um relato" bastam, sem manual. |
| 2. Usabilidade | 20% | Um voluntário gera o código em menos de 1 min sem treinamento: campos já preenchidos no cenário, botões altos, SMS e QR sem redigitar. A central cola o SMS, confirma o aviso e acha o manifesto antes/depois. |
| 3. Funciona de verdade | 25% | Offline com service worker. Código, QR, CRC, manifesto e recibo batem com o motor. Código errado, `0` no fim, A60→A600 e número absurdo (A, R, M, P, K) não entram calados: ou recusa, ou pede **Confirmo** antes do manifesto. P = 0 não quebra a conta. |
| 4. Pronto pra demo | 20% | O roteiro de 3 min (`ROTEIRO_DEMO.md`) corre no iPhone (Safari, PWA, modo avião) e no Chrome do Ubuntu, incluindo **Enviar por SMS** e colar o SMS na central. As duas falas do roteiro estão escritas por extenso. |
| 5. Visual e confiança | 15% | Parece ferramenta de operação, não um protótipo cinza. Texto grande para projetor e para sol: contraste de papel e verde escuro, botões de 52 px, código monoespaçado, faixa de água com ponta pessimista e marca central, manifesto lado a lado com a linha que mudou destacada. |

## Conta

Média = 0,20·P1 + 0,20·P2 + 0,25·P3 + 0,20·P4 + 0,15·P5.

Anote a nota de cada pilar e uma frase do que impediu 10. Se um pilar ficar abaixo de 8, a rodada não passa, mesmo com a média alta.

## Fora desta rubrica

Originalidade não entra nesta nota. O ensaio em aparelho físico (iPhone 16 Pro Max, webcam, Brave, rede do evento) está descrito no README e ainda depende de quem apresenta.
