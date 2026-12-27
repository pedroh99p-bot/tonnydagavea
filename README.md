# Tonny da Gávea

Site do guia Tonny da Gávea: página de venda e montador de pacote (passeio, perfil de trilha, grupo, transfer, drone, fotos, data e sinal no Pix). Celular primeiro, em português, inglês e espanhol, com modo claro e escuro.

É um site estático, sem instalação. Para ver no computador:

```bash
python3 -m http.server 8000
```

Depois abra `http://localhost:8000`. Com `?teste` no endereço, o console confere preços, sinal, indicação de trilha e o código do Pix.

## Arquivos

| Arquivo | O que tem |
|---|---|
| `config.js` | WhatsApp, chave Pix, destino dos leads, preços, horários, dias sem vaga e vídeos |
| `index.html` | Página |
| `estilo.css` | Visual |
| `app.js` | Montador, perfil, traqueamento e animações |
| `textos.js` | Traduções |

## Para ligar de verdade (em `config.js`)

1. `whatsapp`: sem número, os botões só mostram um aviso.
2. Pix: hoje o QR Code é **simulado** e não cobra nada. O próximo passo é ligar a API de pagamento, que gera o QR real e confirma sozinha. Enquanto isso, `pix.chave` preenchida gera um copia e cola real, conferido pelo comprovante.
3. `leads`: endereço que recebe nome, WhatsApp, perfil, pacote e UTMs. Sem ele, o lead só chega pela mensagem de WhatsApp.

Este repositório é público: não coloque aqui lista de clientes nem senha.

## Traqueamento

Eventos em `dataLayer`, com as UTMs da visita: `ver_pagina`, `abrir_reserva`, `etapa`, `escolher_passeio`, `perfil`, `extra`, `lead`, `pix_gerado`, `pix_informado`, `whatsapp`.

## Créditos das fotos

Recortadas a partir do Wikimedia Commons:

- Pedra Bonita: Diego Baravelli, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- Pedra do Telégrafo: Jefferson Vieira de Melo, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- Pico da Tijuca: Halley Pacheco de Oliveira, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- Morro da Urca: Amgauna, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- Barco (ilustrativa): Marinha do Brasil, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/)

As demais imagens e vídeos são do Tonny da Gávea.
