# CAARS em 2026 — retrospectiva interativa (revisão privada)

## Como abrir
Na pasta `caars-em-2026`, rode um servidor local e abra no navegador:

    python3 -m http.server 8000
    # depois: http://localhost:8000

Abrir o `index.html` direto (file://) também funciona, mas o "Salvar cartão" sai sem o logo,
porque o navegador bloqueia imagens locais no canvas.

## Logo e trilha
- `assets/logo/caars.png`: selo "80 anos CAARS", recortado da assinatura conjunta OAB/RS | CAARS publicada no site caars.org.br.
  Para usar o arquivo vetorial oficial, salve-o como `assets/logo/caars.svg` e apague o PNG.
- `assets/audio/simon-says.mp3`: baixado de assets.mixkit.co/music/1042 (147 s). O arquivo não traz metadados de título;
  confirme pela escuta que é "Simon Says". Sem o arquivo, a apresentação roda muda e o botão de som fica desativado.

## Controles
- Toque à direita / ← → : avançar e voltar · segurar: pausa enquanto segura · deslizar: troca de história
- Espaço ou K: pausar/retomar · M: silenciar · R: rever

## Notas de produção
- Trilha: "Simon Says", de Michael Ramir C., item 1042 do catálogo Mixkit (https://mixkit.co/free-stock-music/funk/),
  sob a licença Mixkit Stock Music Free (https://mixkit.co/license/modal/musicFree/). Tocada em loop, sem download separado.
- Fontes: Barlow e Barlow Condensed (SIL Open Font License), embarcadas em `assets/fonts/`.
- Arte: gerada em SVG no próprio código (curvas, ondas, caminhos, degraus, anéis, fitas, aplicativo).
- Duração das histórias: 108,2 s (soma de `duracao_ms` em `assets/roteiro.js`).
- Uso interno. Não publicar.
