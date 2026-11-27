# Demo de 3 minutos

Dois aparelhos já com a PWA: iPhone 16 Pro Max em modo avião (aba Abrigo) e notebook Ubuntu no Chrome (aba Central). Os campos já vêm no cenário fictício. Fale as duas frases marcadas, sem trocar os números.

Metas internas de ditado, se alguém pedir para medir: relato em 45 s, visto em 25 s. Não são o relógio da demo de 3 min.

## 0:00 — O que é

Mostre o iPhone. O relógio da central diz **cenário fictício**.

> O abrigo sem rede vira o estoque num código de 30 símbolos, com controle. A central monta a carga do caminhão e devolve um recibo curto. Dois caracteres de eco conferem o relato. Nada disso precisa de internet.

## 0:25 — O abrigo gera o código

Os números já estão certos: abrigo C, relato 17, 120 pessoas, 60 L, 90 refeições, 300 kg que consegue receber e guardar, 2 remoções, 21:45 do dia 6.

1. Toque em **Gerar código do abrigo**.
2. Aponte a linha de baixo: **QR com 30 símbolos**. São 9 grupos falados. Os hífens não entram no QR e não se falam. O último grupo se diz **controle M 4** (é o controle, não o campo M 2 das remoções).
3. Toque em **Mostrar QR em tela cheia**. Brilho no máximo. Fale: "v2 neste cenário; um abrigo grande vira v3."
4. Feche o QR. Toque em **Enviar por SMS**. O app de mensagens abre com o código e o número da central. Não precisa enviar se a sala não tiver sinal: volte e siga com o código já na tela.

## 1:10 — A central recebe

No notebook, aba **Central**. O seletor de água está em **3 L**. O manifesto da esquerda é o plano com o dado velho do C (a tela diz dado de 30,0 h). Nesse plano, antes do relato novo, o C leva 190 L.

1. Cole no campo **SMS recebido** o texto do botão **Enviar por SMS** (`Carga Certa` e o código). Um símbolo a mais no fim, no SMS ou no código ditado, mostra na tela: "Recusado: controle não confere, peça para repetir". Não confirme um aviso se a mensagem for essa.
2. Toque em **Extrair código do SMS**.
3. Aparece o aviso: a água e as refeições caíram mais que 2×. Toque em **Confirmo estes números**. Sem esse toque o código não entra no manifesto.
4. Aponte a coluna **Depois**, em verde, ainda em 3 L: o C passa à frente e **leva 300 L** (limite do que consegue receber e guardar). O B **leva 300 L**, também no limite. O D **leva 100 L** e o A **leva 0 L**, os dois com caminhão cheio.

A faixa de água do C fecha em 60 L dos dois lados. A barra mostra a ponta pessimista e a marca central. O cartão do C diz 332 L pela lotação informada e 429 L se encher.

## 2:00 — Os 15 litros e o recibo

1. Abra **Detalhes / parâmetros** e troque a água para **15 L**. A coluna **Depois** muda. Não diga que o caminhão continua igual.
2. Fale só o que os cartões mostram:

> Com 15 L por pessoa por dia, B e D estão em 0,0 h. O C fica entre 0,6 h e 1,3 h. O A fica entre 2,8 h e 3,8 h.

3. Aponte o manifesto **Depois**, agora nesta ordem: **B leva 300 L, D leva 250 L, C leva 150 L, A leva 0 L**.
4. Volte o seletor para **3 L**. Confira na tela que o C volta a **levar 300 L**. O recibo abaixo só vale com esse seletor.
5. Saída 22:15, remoções 2. Toque em **Gerar recibo**. O código traz **A300**: 300 L no caminhão para o C.
6. Fale:

> O visto traz litros, saída e remoções, e 2 caracteres de eco dispensam ler o relato de volta.

7. No iPhone, digite o visto e toque em **Conferir recibo**. A frase verde confirma o mesmo controle.

## 2:40 — Fecho

> Troca e inversão de símbolos: o controle garante a recusa. Inserção no meio: sem garantia algébrica, testada em 3 mil casos. Um zero a mais no fim é recusado.
>
> Num modelo sintético nosso, com limite de descarga suposto de 150–600 kg, planejar sabendo o limite reduziu a falta de 4% a 17%; com limites altos, o ganho some.

Se sobrar um fôlego: um caractere errado no campo da central é recusado, e a lista de nomes não sai do iPhone.

## Se a câmera falhar

Digitar ou colar o SMS é o caminho da demo. A câmera é extra: **Ler QR pela câmera**, iPhone com o QR em tela cheia, brilho no máximo, sem reflexo forte na lente.

## Frase pronta

"Por que planejar o enchimento mesmo com dado novo?" Porque o caminhão demora, e a lotação pode subir até a capacidade antes dele chegar. A quantidade pessimista é esse teto. A ordem da fila usa a autonomia do número informado, que é o que o abrigo disse que está lá agora.
