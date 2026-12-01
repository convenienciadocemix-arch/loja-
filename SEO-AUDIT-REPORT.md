# Auditoria de SEO — Conveniência Doce Mix

Domínio oficial: https://docemixconveniencia.com.br/
Data da auditoria: 01/12/2026
Responsável pela implementação: Claude Code (commit no repositório `convenienciadocemix-arch/loja-`)

---

## 1. Diagnóstico inicial

| Item | Situação encontrada |
| --- | --- |
| Plataforma | Next.js 16.4 (App Router) exportado como site estático (`output: "export"`, `trailingSlash: true`) + API em PHP 8 (`public/api`) para hospedagem compartilhada Hostinger (Apache/LiteSpeed). |
| E-commerce | Próprio: vitrine, carrinho, checkout (Pix copia e cola, WhatsApp, retirada), conta do cliente e painel `/admin`. Dados em JSON (`loja-dados/loja.json`, fora do `public_html`). |
| Banco/APIs | Sem banco SQL. API PHP: `/api/loja`, `/api/loja/calcular`, `/api/loja/pedido`, `/api/loja/pix`, `/api/conta`, `/api/newsletter`, `/api/rastrear`, `/api/loja/admin/*`, `/api/upload`, `/api/arquivo/*`. |
| Catálogo | 238 produtos publicados, 9 categorias (Sorvetes, Doces, Balas, Bebidas, Chocolates, Salgadinhos, Pastilhas, Chicletes, Mercearia). |
| URLs | Já amigáveis: `/produto/<slug>/`, `/categoria/<slug>/`, `/produtos/`, `/ofertas/`, `/mais-vendidos/`, páginas institucionais. Sem rotas com `#` na loja pública (o `#` só existe dentro do painel, que é privado). |
| Indexação | `sitemap.xml` e `robots.txt` gerados por PHP; páginas privadas com `noindex`. |
| Analytics | Não há Google Analytics 4, Google Tag Manager nem Google Ads instalados. |

## 2. Problemas encontrados

**Críticos (indexação e canonical)**

1. **Canonical e links internos sem barra final.** O site exportado responde em `/produtos/`, mas a canonical e ~120 links internos apontavam para `/produtos` (sem barra), que o servidor redireciona (301). Resultado: canonical apontando para uma URL que redireciona e um redirecionamento a cada clique interno.
2. **Soft 404.** Qualquer `/produto/<qualquer-coisa>/` ou `/categoria/<qualquer-coisa>/` respondia **HTTP 200** (página-modelo com "Produto não encontrado").
3. **Produtos novos do painel sem SEO.** Produtos criados depois do build abriam pela página-modelo, com título genérico e `noindex`.
4. **`robots.txt` bloqueando `/carrinho` e `/conta`.** Com o bloqueio, o Google não consegue ler o `noindex` dessas páginas.
5. **Sitemap com dados não verdadeiros.** Incluía `/ofertas/` mesmo sem promoções e não tinha datas confiáveis.

**Altos (dados estruturados e SEO local)**

6. **Marca errada em todos os produtos.** O JSON-LD Product declarava `brand: "Conveniência Doce Mix"` (a loja) como marca de todos os produtos.
7. **Preço do JSON-LD fixado no build.** Como o site é estático, preço e estoque do Product/Offer ficavam com os valores da data do build.
8. **Loja como `Organization` genérica**, com o endereço em uma única linha de texto. Sem tipo de comércio local, sem mapa, sem área atendida e sem formas de pagamento.
9. **Títulos genéricos**: produtos com só o nome; categorias com só o nome ("Chocolates"); página inicial só com o nome da loja.
10. **Categorias sem texto próprio** (texto automático igual em todas).

**Performance**

11. Logo do cabeçalho com **412 KB** (PNG 1254 px exibido a 72 px), sem `width`/`height` (causa CLS).
12. Favicon com 124 KB; banner da faixa com 286 KB; imagens sem uso publicadas (`banner-logo.webp`, `banner-sobremesas.webp`, `moto-entrega.webp`).
13. Sem cache de longo prazo declarado para imagens e arquivos versionados.

**Conversão / navegação**

14. Página 404 só com dois botões (sem busca, sem categorias, sem WhatsApp).
15. Endereço sem link para o mapa (rodapé e Fale conosco).

## 3. Correções realizadas

| # | Correção | Onde |
| --- | --- | --- |
| 1 | Todas as canonicals absolutas com `https://docemixconveniencia.com.br` e barra final; 122 links internos corrigidos; `urlProduto`/`urlCategoria` com barra; `linkAmigavel` normaliza links digitados no painel. | `src/lib/urls.ts`, páginas em `src/app/**`, componentes em `src/components/loja/**`, `src/modelo/*.json` |
| 2 | **404 real**: `.htaccess` envia produto/categoria sem página pronta para `api/rota.php`, que confere na loja; se não existe, responde **HTTP 404** com a página 404 da loja. | `public/.htaccess`, `public/api/rota.php` |
| 3 | Produtos/categorias criados depois no painel ganham título, meta description, canonical e Open Graph próprios (injetados pelo PHP) e deixam de ter `noindex`. | `public/api/rota.php` |
| 4 | `robots.txt`: só a API (`/api/`) fica fora do rastreamento; carrinho, conta e painel continuam com `noindex` e agora o Google consegue ler a diretiva. | `public/api/robots.php` |
| 5 | `sitemap.xml`: só URLs canônicas e indexáveis, com barra final; `/ofertas/` só quando há promoção ativa; `<lastmod>` só quando é verdadeiro (data em que o produto foi salvo no painel). | `public/api/sitemap.php` |
| 6 | Campo **marca** nos produtos, só quando escrita no nome ou na linha do fabricante (Coca-Cola, Pepsi, Nestlé, Lacta, Garoto, Keleck, Romanato, Fofura, Torcida, Mentos, Trident, Halls, Kibon etc.). Sem marca quando não dá para afirmar (gelinho, sorvete de massa, copo de açaí). | `src/lib/catalogo-inicial.ts`, `src/lib/loja-dados.ts`, `src/lib/loja-tipos.ts`, `public/api/_base.php` |
| 7 | JSON-LD Product/Offer montado com os **dados ao vivo** da loja (preço, preço promocional dentro do período, estoque) ao abrir a página. | `src/lib/seo.ts` (`produtoJsonLd`), `src/components/loja/ProdutoPagina.tsx` |
| 8 | Loja como **`ConvenienceStore`** com endereço estruturado (rua, bairro, cidade, UF, CEP), telefone, `hasMap` (Google Maps), área atendida (Francisco Morato), moedas e formas de pagamento, logo, imagem e Instagram (`sameAs`). | `src/lib/seo.ts` |
| 9 | Títulos únicos: produto = "Nome: preço e disponibilidade \| Conveniência Doce Mix"; categorias com títulos locais; início = "Conveniência Doce Mix \| Doces, sorvetes e conveniência em Francisco Morato"; produtos, Fale conosco e Mais vendidos revisados. | `src/app/**/page.tsx` |
| 10 | Texto de abertura próprio para cada uma das 9 categorias (aparece na página e é editável no painel em Categorias). | `src/lib/catalogo-inicial.ts` (`SEO_CATEGORIAS`) |
| 11 | Logo 412 KB → **25 KB** (256 px, mesma aparência); `width`, `height` e `fetchPriority="high"` no cabeçalho. Favicon 124 KB → **6,5 KB**. Banner da faixa 286 KB → **117 KB**. Imagens sem uso removidas. | `public/marca/*`, `src/components/loja/Cabecalho.tsx` |
| 12 | Cache: imagens 30 dias; CSS/JS versionados 1 ano; HTML sempre revalidado. Cabeçalhos de segurança `X-Frame-Options`, `Permissions-Policy`, `Referrer-Policy`, `nosniff`. | `public/.htaccess` |
| 13 | Redirecionamentos 301: `www` → sem `www`; `/promocoes` → `/ofertas/`; `/contato` → `/fale-conosco/`. | `public/.htaccess` |
| 14 | **Feed do Google Merchant Center** em `/feed.xml` (id, título, descrição, link, imagem, preço, preço promocional, disponibilidade, marca, condição, categoria; sem GTIN inventado: `identifier_exists=no`). | `public/api/feed.php` |
| 15 | Página 404 com busca, atalhos das 9 categorias, link para o início e WhatsApp. | `src/app/not-found.tsx`, `src/app/institucional.css` |
| 16 | Link "Como chegar" (Google Maps) no rodapé de todas as páginas e "Ver no Google Maps" no Fale conosco; endereço marcado com `<address>`. | `src/components/loja/Rodape.tsx`, `src/app/fale-conosco/Conteudo.tsx` |
| 17 | H1 da página inicial descritivo (marca + o que vende + bairro e cidade). | `src/components/loja/LojaApp.tsx` |
| 18 | Imagem de prévia de links (WhatsApp/redes) refeita a partir da arte oficial em 1200×630, sem cortar o banner. | `public/marca/previa.jpg` |
| 19 | Validador automático de SEO (`npm run validar-seo`), que também roda antes de cada `npm run publicar`. | `scripts/validar-seo.mjs`, `package.json` |

## 4. Arquivos modificados

- **Configuração e servidor:** `public/.htaccess`, `public/api/_base.php`, `public/api/robots.php`, `public/api/sitemap.php`, `public/api/rota.php` (novo), `public/api/feed.php` (novo), `package.json`.
- **SEO e dados:** `src/lib/seo.ts`, `src/lib/urls.ts`, `src/lib/catalogo-inicial.ts`, `src/lib/loja-dados.ts`, `src/lib/loja-tipos.ts`, `src/lib/redes.ts`, `src/lib/rastreio.ts`, `src/modelo/marca-padrao.json`, `src/modelo/vitrine-padrao.json`.
- **Páginas:** `src/app/page.tsx`, `src/app/not-found.tsx`, `src/app/produto/[slug]/page.tsx`, `src/app/categoria/[slug]/page.tsx`, `src/app/produtos/page.tsx`, `src/app/fale-conosco/*`, `src/app/mais-vendidos/page.tsx`, demais páginas institucionais (canonical com barra).
- **Componentes:** `ProdutoPagina.tsx`, `LojaApp.tsx`, `Cabecalho.tsx`, `Rodape.tsx`, `BarraApp.tsx`, `SecoesLoja.tsx`, `ProdutosApp.tsx` e outros com links internos.
- **Imagens:** `public/marca/logo.png`, `favicon.png`, `banner-principal.webp`, `previa.jpg`; `public/banners/entregador-delivery.webp` (novo).
- **Ferramentas:** `scripts/validar-seo.mjs` (novo).

## 5. SEO local

- Dados de endereço, telefone e WhatsApp iguais em todo o site (cabeçalho, rodapé, Fale conosco, Quem somos, JSON-LD): **Av. Jorge Amado, 475 - Jardim São João, Francisco Morato - SP, CEP 07934-360 · (11) 94778-0740**.
- `ConvenienceStore` com `hasMap`, `areaServed: Francisco Morato` e formas de pagamento reais (Pix, débito, crédito).
- Títulos e textos de categoria com termos locais naturais ("em Francisco Morato", "no Jardim São João"), sem repetição forçada.
- **Horário fora do JSON-LD de propósito:** o horário confirmado é "9h às 13h, fechado para almoço, retorna às 15h", sem o horário de fechamento. Publicar `openingHours` sem o fechamento seria dado falso. Assim que o horário de fechamento for confirmado, ele deve ser incluído (ver pendências).
- Coordenadas geográficas (`geo`) não incluídas: não foram verificadas.

## 6. Produtos

- 238 páginas de produto com título exclusivo, meta description própria (descrição + retirada no Jardim São João / WhatsApp), canonical absoluta, Open Graph com a foto do produto, trilha (BreadcrumbList) e Product/Offer (preço em BRL, disponibilidade, condição nova, SKU = id interno, marca quando conhecida).
- Nenhum GTIN, avaliação ou nota foi inventado. Produtos sem marca confirmada ficam sem `brand`.
- As descrições atuais são curtas e factuais (nome, marca, sabor, peso). Não foram acrescentados ingredientes, informações nutricionais ou alegações de saúde.

## 7. Sitemap e robots

- `https://docemixconveniencia.com.br/sitemap.xml` — gerado na hora pelo PHP a partir dos dados da loja (atualiza sozinho a cada produto salvo no painel).
- `https://docemixconveniencia.com.br/robots.txt` — `Allow: /`, `Disallow: /api/`, com o endereço do sitemap.
- `https://docemixconveniencia.com.br/feed.xml` — feed para o Merchant Center.

## 8. Dados estruturados

| Tipo | Onde |
| --- | --- |
| ConvenienceStore (Organization/LocalBusiness) + WebSite com SearchAction | Todas as páginas (layout) |
| Product + Offer | Páginas de produto (dados ao vivo) |
| BreadcrumbList | Páginas de produto e de categoria |
| AboutPage | Quem somos |

## 9. Performance

| Arquivo | Antes | Depois |
| --- | --- | --- |
| Logo do cabeçalho (carregada em todas as páginas) | 412 KB | 25 KB |
| Favicon | 124 KB | 6,5 KB |
| Banner da faixa "Venha nos visitar" | 286 KB | 117 KB |
| Fotos de produto | WebP 640 px, fundo transparente, `width`/`height`, `loading="lazy"` | mantido |

Fontes via `next/font` (auto-hospedadas, `display: swap`); JS e CSS com nome versionado e cache de 1 ano; a primeira imagem do banner principal não é *lazy*.

## 10. Testes realizados (01/12/2026)

| Teste | Resultado |
| --- | --- |
| `npm run build` (exportação estática) | 267 páginas geradas, sem erros |
| `npx tsc --noEmit` | sem erros |
| `npm run validar-seo` (266 páginas): canonical absoluta e igual à URL, título, description, noindex só em páginas privadas, JSON-LD válido, links internos sem redirecionamento, `alt` em todas as imagens | **0 erros, 0 avisos**; 259 títulos únicos; 238 produtos com Product/Offer em BRL; ConvenienceStore presente |
| JSON-LD de amostra (Coca-Cola 2 L, Fofura Queijo 47 g, Gelinho Uva) | marca correta (ou ausente quando desconhecida), preço e disponibilidade corretos, trilha correta |
| Endereço inexistente no servidor de teste | **HTTP 404** com a página 404 nova |
| Visual (navegador): página 404, cartão de entrega com o entregador, página Produtos | OK |

**Não testado aqui (depende do servidor da Hostinger):** os arquivos PHP (`rota.php`, `sitemap.php`, `robots.php`, `feed.php`) e as regras do `.htaccess`, porque não há PHP nem Apache nesta máquina. Testar depois da implantação com os comandos da seção 12. Também não foi rodado Lighthouse/PageSpeed (não há medição de LCP, INP e CLS reais): medir no site publicado.

## 11. Pendências externas (dependem de acesso ou de informação da loja)

1. **Horário de fechamento** — informar para publicar `openingHoursSpecification` e o horário no Google Business Profile.
2. **SSL/HTTPS** — confirmar que o SSL está ativo no hPanel e então tirar o `#` das duas linhas "HTTPS obrigatório" no `.htaccess`.
3. **Google Search Console** — criar a propriedade de domínio `docemixconveniencia.com.br` (verificação por DNS no hPanel), enviar `https://docemixconveniencia.com.br/sitemap.xml`, inspecionar a página inicial, as categorias principais e alguns produtos e pedir indexação. Pedir indexação não garante que o Google indexe.
4. **Google Business Profile** — conferir nome "Conveniência Doce Mix", endereço, telefone, categoria (Loja de conveniência), site, horário completo e fotos reais da loja. Não criar avaliações.
5. **Google Merchant Center** — criar a conta, verificar o site e cadastrar o feed `https://docemixconveniencia.com.br/feed.xml` (busca programada diária). Configurar envio e retirada na loja no Merchant Center. Os produtos não têm GTIN; se a loja tiver os códigos de barras, cadastrar para melhorar a aprovação.
6. **Google Analytics 4** — não instalado. Para medir `view_item`, `add_to_cart`, `begin_checkout`, `purchase` e cliques no WhatsApp, criar a propriedade GA4 e informar o ID de medição (G-XXXX); os eventos podem então ser ligados ao carrinho sem duplicar conversões.
7. **Preços do HTML estático** — preços alterados no painel aparecem na hora para o cliente e no JSON-LD (montado no navegador). O HTML inicial de cada produto, porém, guarda o preço do último build. Depois de mudanças grandes de preço, rodar `npm run publicar` e implantar, para o HTML inicial ficar igual.
8. **Conteúdo** — os textos de categoria estão prontos; artigos (ex.: "Como escolher chocolates para presentear", "Doces para festas") só devem ser publicados com informação real da loja. Sugestão de pauta na seção 14.

## 12. Como testar depois da implantação

```bash
curl -I https://docemixconveniencia.com.br/produto/nao-existe/      # esperado: 404
curl -I https://docemixconveniencia.com.br/produtos                 # esperado: 301 -> /produtos/
curl -I https://www.docemixconveniencia.com.br/                     # esperado: 301 -> sem www
curl https://docemixconveniencia.com.br/robots.txt
curl https://docemixconveniencia.com.br/sitemap.xml | head
curl https://docemixconveniencia.com.br/feed.xml | head
```

Validar também em https://search.google.com/test/rich-results (página inicial e um produto) e em https://pagespeed.web.dev/ (celular).

## 13. Antes e depois

| Indicador | Antes | Depois |
| --- | --- | --- |
| Canonical apontando para URL que redireciona | todas as páginas | nenhuma |
| Links internos que redirecionam | ~120 | 0 |
| Produto/categoria inexistente | HTTP 200 (soft 404) | HTTP 404 |
| Produto novo do painel | `noindex`, título genérico | indexável, título e canonical próprios |
| Marca no JSON-LD dos produtos | nome da loja (errado) | marca real ou ausente |
| Tipo da loja no JSON-LD | Organization | ConvenienceStore com endereço estruturado e mapa |
| Títulos repetidos | categorias e produtos genéricos | 259 títulos únicos |
| Feed Google Shopping | inexistente | `/feed.xml` |
| Peso da logo em todas as páginas | 412 KB | 25 KB |

## 14. Checklist dos próximos 30 dias

**Semana 1**
- [ ] Implantar o branch `hostinger` no hPanel e rodar os testes da seção 12.
- [ ] Ativar o SSL e o redirecionamento HTTPS no `.htaccess`.
- [ ] Criar a propriedade no Search Console e enviar o sitemap.
- [ ] Conferir/atualizar o Google Business Profile (com horário completo) e informar o horário de fechamento para atualizar o site.
- [ ] Validar página inicial e 3 produtos no Teste de pesquisa aprimorada.

**Semana 2**
- [ ] Criar a conta do Merchant Center e cadastrar `/feed.xml`; corrigir os itens reprovados.
- [ ] Criar o GA4 e enviar o ID de medição para ligar os eventos de compra.
- [ ] Tirar fotos reais da fachada e do balcão (Google Business Profile e página Quem somos).

**Semana 3**
- [ ] Ver no Search Console: páginas indexadas, páginas excluídas e motivos, erros 404.
- [ ] Rodar o PageSpeed (celular) na página inicial, em uma categoria e em um produto; anotar LCP, INP e CLS.
- [ ] Revisar as descrições dos produtos mais vendidos com informações reais (peso, sabor, embalagem).

**Semana 4**
- [ ] Ver no Search Console as consultas com impressões ("doces Francisco Morato", "conveniência Jardim São João"...) e ajustar títulos das páginas com mais impressões e poucos cliques.
- [ ] Publicar o primeiro conteúdo útil (ex.: "Caixas de bombom para presentear: Nestlé, Lacta e Garoto"), com produtos e preços reais da loja.
- [ ] Pedir avaliações reais no Google Business Profile aos clientes da loja (sem incentivo em troca de nota).
