# Tonny da Gávea

Site do guia Tonny da Gávea: página de venda e reserva em 3 etapas (passeio, pessoas e dia, reserva no Pix). Versões próprias para celular, tablet e computador, em português, inglês e espanhol, com modo claro e escuro. Em aparelhos com "Reduzir movimento" ligado, as transições viram fade.

É um site estático, sem instalação. Para ver no computador:

```bash
python3 -m http.server 8000
```

Depois abra `http://localhost:8000`. Com `?teste` no endereço, o console confere preços, valor da reserva, ordem dos passeios e o código do Pix.

## Arquivos

| Arquivo | O que tem |
|---|---|
| `config.js` | WhatsApp, chave Pix, destino dos leads, preços, transporte, horários, dias sem vaga, vídeos, fotos de cada passeio e créditos |
| `index.html` | Página, com o CSS mínimo da abertura embutido (a tela já nasce verde) |
| `estilo.css` | Visual da página |
| `montador.css` | Visual do montador |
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

## Painel (`/painel`)

Site e painel rodam juntos em `painel/server.mjs` (Node 24, sem pacotes). Sem o servidor, por exemplo na Vercel, o site funciona igual com os valores de `config.js`, mas sem painel.

- **Hoje**: quem está no site agora, contatos para responder e próximos passeios.
- **Subidas**: a Pedra pergunta, o Tonny toca em Subir quatro vezes, o boneco chega ao topo e a subida fica no diário. Cada uma soma nos números do site.
- **Clientes**: pedidos que chegam do site, com origem, pacote e conversa no WhatsApp.
- **Visitas**: origem, etapa em que pararam, aparelho e links para divulgar.
- **Site**: preços, fotos, vídeos, textos, agenda e versões anteriores.

### Colocar no Coolify

1. Novo recurso, repositório público, este endereço, tipo **Docker Compose**.
2. Domínio do serviço `site`: `https://seu-dominio:3000` (o `:3000` é a porta interna, não aparece para quem visita).
3. Deploy. A senha do painel está em Environment Variables, em `SERVICE_PASSWORD_PAINEL`. Entre em `/painel` e troque em Ajustes.
4. Faça cópia do volume `dados`: ele guarda clientes, subidas, fotos e o conteúdo editado.

Esqueceu a senha? Mude `SERVICE_PASSWORD_PAINEL` e faça o deploy de novo: a senha volta a ser a da variável.

### Rodar no computador

`PAINEL_SENHA=uma-senha-de-teste PORT=4321 node painel/server.mjs` e abrir `http://localhost:4321/painel`. Teste: `node --test painel/teste.mjs`.

Este repositório é público: não coloque aqui lista de clientes nem senha.

## Traqueamento

Eventos em `dataLayer`, com as UTMs da visita: `ver_pagina`, `abrir_reserva`, `etapa`, `escolher_passeio`, `preferencia`, `extra`, `lead`, `pix_gerado`, `pix_informado`, `whatsapp`.

## Fotos

- `img/c_*.webp`: capa do cartão. `img/g_*.webp`: prévia em carrossel (900 x 1125), listada em `fotos` de cada passeio.
- Para trocar uma foto, substitua o arquivo com o mesmo nome. Se a foto nova for do Tonny, tire o autor antigo de `CREDITOS`.
- `img/p_hero*.webp` precisa ser o primeiro quadro de `img/hero*.mp4`: é o que evita o pulo quando o vídeo entra.
- `img/l_morro.webp`, `l_pedra.webp` e `l_casas.webp`: a logo aprovada separada em camadas, usada na cena do guia. O `data-p` de cada uma no `index.html` diz quantos pixels ela anda na rolagem.

## Créditos das fotos

Autor, licença e link de cada foto ficam em `CREDITOS` (`config.js`) e aparecem no rodapé do site. São fotos do Wikimedia Commons e do Flickr com licença Creative Commons, recortadas, e fotos de apoio do Pexels. As demais imagens e vídeos são do Tonny da Gávea.
