# Ensaio de 1 h (iPhone 16 Pro Max + Ubuntu 24.04)

Isto não foi executado num aparelho real neste repositório. Anote PASSOU ou FALHOU.

## 0. Em casa, antes de sair

- Pages publicado (plano A) ou `./servir_https.sh` ensaiado uma vez.
- `gh auth login` feito na conta que publica o Pages.
- Proteção de Dispositivo Roubado conferida no iPhone, se a conta do Pages for sua.
- Certificado da CA instalado se for usar o HTTPS local: perfil **Perfil Baixado**, depois Ajustes → Geral → Sobre → Certificados Confiáveis.

No começo da hora, anote o modelo e a resolução da webcam:

```bash
v4l2-ctl --list-devices
```

## Casos que têm de aparecer

- Código com um `0` a mais no fim: a central recusa.
- `A60` virando `A600`: recusado. No campo do visto, o controle também recusa zero a mais; não há correção silenciosa.
- Relato da demo, com o aviso de plausibilidade e o toque em **Confirmo**.

## Brave

Abra o app no Brave do Ubuntu (localhost já é contexto seguro) e leia o QR em tela cheia. Se a câmera não abrir, anote e siga no Chrome.

## Metas internas

Relato ditado em até 45 s e visto em até 25 s. São metas do ensaio, não um resultado já medido.

## O que dizer se perguntarem dos antecessores

O formato curto tem parentes: tráfego de mensagem dos radioamadores (ARES/RACES), o 9-line MEDEVAC, a mensagem de desastre do DTM e a ficha de ponto de distribuição da FEMA (POD). O que este app acrescenta é o CRC ditável, a faixa pela idade do dado e o manifesto com o limite de receber e guardar de cada abrigo.
