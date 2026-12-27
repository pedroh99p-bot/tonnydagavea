# Tonny da Gávea

Site do guia Tonny da Gávea: página de venda e montador de pacote em 5 etapas (passeio, pessoas, dia, extras e reserva no Pix). Versões próprias para celular, tablet e computador, em português, inglês e espanhol, com modo claro e escuro. Em aparelhos com "Reduzir movimento" ligado, as transições viram fade.

É um site estático, sem instalação. Para ver no computador:

```bash
python3 -m http.server 8000
```

Depois abra `http://localhost:8000`. Com `?teste` no endereço, o console confere preços, valor da reserva, ordem dos passeios e o código do Pix.

## Arquivos

| Arquivo | O que tem |
|---|---|
| `config.js` | WhatsApp, chave Pix, destino dos leads, preços, transporte, horários, dias sem vaga e vídeos |
| `index.html` | Página |
| `estilo.css` | Visual da página |
| `montador.css` | Visual do montador, da abertura e do card de ajuda |
| `app.js` | Montador, traqueamento e animações |
| `textos.js` | Traduções |

## Regras do montador

- As perguntas de ajuda são opcionais e só mudam a **ordem** dos passeios. Nenhum passeio é escondido.
- O que a pessoa escolheu aparece sempre na tela, com "trocar" em cada item. O botão voltar do celular volta uma etapa.
- `esf`, `alt` e `bom` em `config.js` (esforço, altura e tema de cada passeio) servem só para essa ordem.
- Transporte: preço por trecho e por carro de até 4 pessoas, em `TRANSPORTE`.
- Campos de texto com 16px ou mais: abaixo disso o iPhone dá zoom sozinho.

## Para ligar de verdade (em `config.js`)

1. `whatsapp`: sem número, os botões só mostram um aviso.
2. Pix: hoje o QR Code é **simulado** e não cobra nada. O próximo passo é ligar a API de pagamento, que gera o QR real e confirma sozinha. Enquanto isso, `pix.chave` preenchida gera um copia e cola real, conferido pelo comprovante.
3. `leads`: endereço que recebe nome, WhatsApp, respostas, pacote e UTMs. Sem ele, o lead só chega pela mensagem de WhatsApp.

4. `og:image` em `index.html`: a imagem que aparece ao mandar o link no WhatsApp. Aponta para este repositório; troque pelo domínio final se o repositório virar privado.

Este repositório é público: não coloque aqui lista de clientes nem senha.

## Traqueamento

Eventos em `dataLayer`, com as UTMs da visita: `ver_pagina`, `abrir_reserva`, `etapa`, `escolher_passeio`, `preferencia`, `extra`, `lead`, `pix_gerado`, `pix_informado`, `whatsapp`.

## Créditos das fotos

Recortadas a partir do Wikimedia Commons:

- Pedra Bonita: Diego Baravelli, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- Pedra do Telégrafo: Jefferson Vieira de Melo, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- Pico da Tijuca: Halley Pacheco de Oliveira, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- Morro da Urca: Amgauna, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- Barco (ilustrativa): Marinha do Brasil, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/)

As demais imagens e vídeos são do Tonny da Gávea.
