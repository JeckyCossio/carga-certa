# Carga Certa

App estático, em português, para abrigo sem internet durante apagão ou enchente. O abrigo codifica estoque, pessoas e remoções num código curto com CRC. O código sai por voz, rádio, SMS ou QR. A central decodifica offline, mostra a faixa de água pela idade do dado, monta o manifesto do caminhão (peso e o que o abrigo consegue receber e guardar) e devolve um recibo curto.

Os números do cenário da demo são fictícios. O controle é CRC-10 com valor inicial diferente de zero, XOR final e o comprimento da mensagem. Troca de um símbolo e inversão de vizinhos são recusadas. Inserção no meio não tem garantia algébrica; o teste cobre 3 mil inserções, e qualquer símbolo extra no fim é recusado.

## Rodar

```bash
npm install
npm start
```

Abra [http://127.0.0.1:43123](http://127.0.0.1:43123). Aba **Abrigo** no celular, aba **Central** no notebook.

O código do cenário tem **30 símbolos** no QR (9 grupos na fala; os hífens não entram no QR). Com o seletor em 3 L, depois do relato do C, o caminhão leva 300 L para o C, 300 L para o B, 100 L para o D e 0 L para o A. Em 15 L por pessoa/dia a fila passa a ser B 300 L, D 250 L, C 150 L e A 0 L. O recibo de 300 L só é gerado com o seletor de volta em 3 L. O relógio da central está marcado como cenário fictício.

```bash
npm test          # motor, node:test
npm run test:e2e  # Playwright: Chromium e WebKit com iPhone emulado, fluxo offline
```

Na primeira vez do navegador: `npx playwright install chromium webkit`.

## PWA no iPhone (Safari)

O service worker só registra em contexto seguro (HTTPS ou localhost).

**Plano A — GitHub Pages**, com HTTPS de verdade. O hotspot do iPhone fica de reserva se a rede do evento isolar os clientes.

```bash
# em casa, antes do evento
gh auth login
mkdir -p ~/carga-certa-pages && cp -r app/* ~/carga-certa-pages/ && cd ~/carga-certa-pages
git init -b main && git add . && git commit -m "Carga Certa (demo)"
gh repo create carga-certa --public --source=. --push
gh api -X POST repos/{owner}/carga-certa/pages -f "source[branch]=main" -f "source[path]=/"
```

No iPhone: Safari → a URL `https://<usuario>.github.io/carga-certa/index.html` → Compartilhar → **Adicionar à Tela de Início**. Abra pelo ícone ainda com rede, espere o topo marcar online, depois ligue o modo avião.

**Plano B — HTTPS local no Ubuntu 24.04**, mesma rede Wi-Fi.

```bash
./servir_https.sh
```

O script usa mkcert (pacote do universe), grava a CA e um certificado para o IP do notebook, serve a CA em `http://IP:8000/carga-certa-ca.crt` e o app em `https://IP:8443/index.html`.

No iPhone, só na primeira vez:

1. Abra `http://IP:8000/carga-certa-ca.crt` no Safari e toque em Permitir.
2. Ajustes → **Perfil Baixado** → Instalar.
3. Ajustes → Geral → Sobre → **Certificados Confiáveis** e ligue a CA mkcert.

Se o Safari abrir o app sem aviso de certificado, o service worker consegue registrar. Sem essa confiança, a página até abre, mas não fica disponível no modo avião.

No iPhone, ligue também a Proteção de Dispositivo Roubado só se você for publicar o Pages numa conta sua; não é passo do app.

## O que não entra no código

Nome e ano ficam no aparelho do abrigo (CSV e PFIF). A central só busca em listas coladas neste notebook. Sem nome no ar é escolha do desenho, não uma leitura de que a LGPD proibiria o nome em emergência. Apagar a lista pede PIN (art. 46). Menor de idade é marcado na lista (art. 14).

## Limitações

- Não houve ensaio neste repositório num iPhone 16 Pro Max físico nem na webcam do Ubuntu. O fluxo offline foi exercido no Chromium e no WebKit com iPhone emulado.
- A frase de impacto do modelo sintético (limite de descarga de 150–600 kg, falta de 4% a 17%) não foi remedida aqui. O app continua na regra já testada: ordem pela autonomia central, quantidade se o abrigo encher até a capacidade, teto no que ele consegue receber e guardar.
- O PIN da lista é local. Quem tem o aparelho desbloqueado lê a lista.
- O link `sms:` usa `&body=` no iPhone e `?body=` nos outros. O número da central é o campo ao lado do botão.
