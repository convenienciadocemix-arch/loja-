# Conveniência Doce Mix — loja virtual + painel administrativo

Loja da **Conveniência Doce Mix** (Av. Jorge Amado, 475 - Jardim São João, Francisco Morato - SP, CEP 07934-360 · WhatsApp (11) 94778-0740 · Instagram [@docemix_conveniencia](https://www.instagram.com/docemix_conveniencia/)), feita a partir do modelo de loja abaixo.

- **Cores da marca:** azul royal `#0142c2` e laranja `#fe8900` (variáveis `--manto-2` e `--ouro` em `src/app/globals.css`).
- **Fontes:** Lobster para a logo em texto (script arredondado como o "Doce mix") e Nunito 900 nos títulos.
- **Marca:** logo, favicon, prévia e banners em `public/marca/`; textos e contatos padrão em `src/modelo/marca-padrao.json` e `src/modelo/vitrine-padrao.json`.
- **Produtos de exemplo** (açaí, sorvetes, chocolates, balas, chicletes, salgadinhos, bebidas, biscoitos, presentes) em `src/lib/catalogo-inicial.ts`, com ilustrações em `public/produtos/`. Somem quando o primeiro produto real é salvo no painel.
- **Entrega:** retirada na loja e entrega fixa em Francisco Morato (CEP 07900-07999), grátis acima de R$ 60 — ajuste no painel em Configurações > Entrega.

```bash
npm install
npm run hostinger  # gera hostinger.zip para enviar ao public_html (veja "Publicar na Hostinger")
```

---

# Modelo de loja virtual + painel administrativo

Loja completa em Next.js 16 para reaproveitar com qualquer cliente: mesmo tema, mesmas abas e funções, e a marca do cliente (logos, favicon, banners, mini banners, rodapé, contatos e redes) trocada **pelo painel** ou **por comando**.

- **Loja:** vitrine com seções (banner principal, mini banners, categorias, promoções, produtos em abas, ofertas com contagem regressiva, faixa larga, benefícios, destaques, mais vendidos), página de produtos com filtros, página do produto, carrinho, cupom, frete pelo CEP (Frenet ou zonas), Pix com QR Code, conta do cliente (login com e-mail, Google ou Microsoft), rastreio, páginas institucionais e aviso de privacidade (LGPD).
- **Painel `/admin`:** pedidos, produtos (variações, estoque, fotos), categorias, tags, clientes, cupons, relatórios, **Aparência da loja** (cada seção e banner), **Marca e rodapé** (nome, logos, favicon, prévia do WhatsApp, contatos, redes, faixa do topo, rodapé, “Quem somos”) e configurações (pagamentos, entrega, e-mails, privacidade…).

## Nova loja para um cliente

```bash
npm run novo-cliente -- "E:\Clientes\doceria" --nome "Doceria Bella" --email contato@doceria.com.br
cd "E:\Clientes\doceria"
npm install
# coloque logo, favicon e banners em marca/ e preencha o cliente.json
npm run marca -- cliente.json
npm run hostinger  # gera hostinger.zip para enviar ao public_html (veja "Publicar na Hostinger")
```

O `novo-cliente` copia este modelo (sem `node_modules`, `.next`, `.git`, `.env` e dados), cria a pasta de dados ao lado (`doceria-dados`), o `.env.local` e um `cliente.json` já com o nome da loja.

## Trocar a marca por comando

| Comando | O que faz |
| --- | --- |
| `npm run marca -- cliente.json` | Aplica nome, logos, favicon, prévia, contatos, redes, rodapé, banners e mini banners do arquivo. |
| `npm run exportar -- arquivo.json` | Salva a marca e os banners atuais (com as imagens) num arquivo que pode ser aplicado em outra loja. |
| `npm run novo-cliente -- <pasta> --nome "..."` | Cria a loja de um novo cliente a partir do modelo. |

Todos aceitam `--dados <pasta>` para apontar outra pasta de dados.

O formato completo está em [`cliente.exemplo.json`](cliente.exemplo.json):

- `marca`: mesmos campos da aba **Marca e rodapé**. Imagens (`logo.imagem`, `logoRodape`, `favicon`, `previa`) podem ser caminhos de arquivo (`marca/logo.png`) — o comando copia para a pasta de dados — ou endereços (`/api/arquivo/...`, `https://...`). Imagem vazia mantém a atual.
- `vitrine`: `aviso`, `slides` (banner principal), `miniBanners` (ao lado do banner principal), `promocoes`, `bannerAbas`, `bannerDestaques`, `faixa`, `beneficios` e `lateralProdutos` (mini banners da página Produtos). Cada banner: `selo`, `titulo`, `texto` (só slides), `botao`, `link`, `imagem`, `cor` (`navy`, `azul`, `ouro`, `nevoa`, `creme`, `vinho`).
- `config` (opcional): qualquer outra configuração do painel, por exemplo `{ "pagamentos": { "pix": { "chave": "..." } } }`.

Campos que não estão no arquivo ficam como estão. Antes de gravar, o comando guarda uma cópia do `loja.json` em `<dados>/backups/`. A loja não precisa reiniciar.

Formatos de imagem: JPG, PNG, WEBP, GIF e ICO (SVG não é aceito, por segurança).

## Onde ficam os dados

Produtos, pedidos, clientes, configurações, fotos enviadas e a senha do painel ficam **fora da pasta do site**:

- no computador: `../<nome-da-pasta-do-site>-dados` (ex.: `doceria` → `doceria-dados`);
- na Hostinger: `…/domains/<dominio>/loja-dados`, que não é apagada a cada publicação;
- ou onde a variável `DADOS_DIR` indicar.

Enquanto a loja não tem produtos cadastrados, aparecem 8 produtos de exemplo. Ao salvar o primeiro produto no painel, o catálogo passa a ser o da loja.

## Acesso ao painel

Entre em `/admin`. **No primeiro acesso, o e-mail e a senha digitados passam a ser os do painel** (senha com no mínimo 8 caracteres). Pelo servidor, dá para fixar o e-mail com `ADMIN_EMAIL` e a senha com `ADMIN_SENHA`. Nenhuma senha ou chave fica no código; veja `.env.example`.

## Tema

As cores do tema ficam em `src/app/globals.css` (variáveis `--manto`, `--ouro`, `--noite`…) e as cores dos banners em `CORES_BLOCO` (`src/lib/loja-tipos.ts`). Os textos e a vitrine iniciais de uma loja nova estão em `src/modelo/marca-padrao.json` e `src/modelo/vitrine-padrao.json`.

## Publicar na Hostinger (hospedagem PHP / HTML)

A loja roda em qualquer hospedagem com PHP 8+ e Apache/LiteSpeed (planos Single/Premium da Hostinger), sem Node.js no servidor:
as páginas são HTML estático gerado no computador e a API (`/api/...`) é feita em PHP (`public/api/`).

1. No computador: `npm install` e depois `npm run hostinger`. Isso gera a pasta `out/` e o arquivo **`hostinger.zip`**.
2. No hPanel: **Gerenciador de Arquivos → public_html**. Apague o que estiver lá (inclusive arquivos de tentativas anteriores),
   envie o `hostinger.zip` e use **Extrair** dentro do `public_html`. Confira que o `.htaccess` ficou no `public_html`
   (ative "mostrar arquivos ocultos").
3. Abra `https://seu-dominio/admin`: no primeiro acesso, o e-mail e a senha digitados (mínimo 8 caracteres) viram os do painel.
4. Depois de ativar o SSL, tire o `#` das duas linhas de "HTTPS obrigatório" no `.htaccess`.

**Onde ficam os dados:** `domains/<seu-dominio>/loja-dados` (ao lado do `public_html`, fora do alcance da web), criada sozinha.
Lá ficam `loja.json` (produtos, pedidos, cupons, configurações), `clientes.json`, `senha.json` e as fotos enviadas
(`arquivos/`). Publicar uma versão nova do site **não apaga** essa pasta. Faça backup dela de vez em quando.

**Publicar pelo Git do hPanel (recomendado):** em **Avançado → Git**, use o repositório
`https://github.com/convenienciadocemix-arch/loja-.git`, **branch `hostinger`** e diretório vazio (raiz do `public_html`).
O branch `hostinger` contém só o site pronto. Para atualizar: `npm run publicar` e depois **Implantar** no hPanel.
Não use o branch `main` (ele tem o código-fonte e daria erro 403).

**Atualizar o site (pelo zip):** rode `npm run hostinger` de novo e extraia o novo `hostinger.zip` por cima no `public_html`.

**Diferenças da versão PHP:** o QR Code do Pix é desenhado no navegador; o rastreio identifica a transportadora e abre o site
oficial dela (sem consulta automática aos Correios); a cotação em tempo real da Frenet e o login com Google/Microsoft não
estão disponíveis (o frete usa as zonas configuradas no painel).
