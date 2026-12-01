# App Android e iOS — Conveniência Doce Mix

O app **não embute a loja**. Ele abre o site ao vivo (`https://docemixconveniencia.com.br`) com Capacitor, então login, carrinho, checkout, Pix e pedidos são os mesmos da loja. Mudanças publicadas no site chegam ao app sem nova versão nas lojas.

## Arquitetura

| Peça | Tecnologia |
| --- | --- |
| Shell nativo | Capacitor 9 (`android/` e `ios/`) |
| Conteúdo | Site Next.js em produção (Hostinger) |
| Offline | `www/offline.html` (quando não há internet) |
| ID Android / Bundle iOS | `br.com.docemixconveniencia.app` |
| Nome | Doce Mix |

Integração no site (`src/lib/app-nativo.ts`): botão voltar do Android, links externos (WhatsApp, Instagram, mapas), compartilhar nativo, esconde o convite de instalação PWA dentro do app.

## Pré-requisitos

- Node.js 20+
- Android: [Android Studio](https://developer.android.com/studio) + JDK 21
- iOS: macOS + Xcode 16+ (assinatura Apple Developer)
- Chave de assinatura Android em `assinatura/` (fora do Git)

## Comandos

```bash
cd mobile-build
npm install
npx cap sync                 # sincroniza plugins Android/iOS
npm run android:abrir        # abre o projeto no Android Studio
npm run ios:abrir            # abre no Xcode (só no Mac)
npm run android:apk          # APK assinado → saida/doce-mix.apk
npm run android:aab          # AAB assinado → saida/doce-mix.aab
npm run versao -- 1.0.1      # atualiza versionName / versionCode
npm run assets               # regenera ícones e splash a partir de resources/
```

## Assinatura Android (obrigatória para APK/AAB de produção)

1. Crie a pasta `mobile-build/assinatura/` (já ignorada pelo Git).
2. Gere a keystore uma vez e guarde o arquivo e as senhas com segurança:

```bash
keytool -genkeypair -v -keystore assinatura/doce-mix.jks -alias docemix -keyalg RSA -keysize 2048 -validity 10000
```

3. Crie `assinatura/keystore.properties`:

```properties
storeFile=doce-mix.jks
storePassword=SUA_SENHA
keyAlias=docemix
keyPassword=SUA_SENHA
```

Sem esse arquivo, `npm run android:apk` / `android:aab` param com erro de propósito (não geramos APK sem assinatura real).

## Distribuição

1. **Google Play** — envie `saida/doce-mix.aab` no Play Console.
2. **Download direto do APK** — hospede `doce-mix.apk` no site (HTTPS) e linke na página de instalação; o APK precisa estar assinado com a mesma chave de produção.
3. **Privada** — envie o APK assinado por canal interno (e-mail, drive, MDM).

Não use APK modificado, assinatura falsa nem truques para desativar o Play Protect.

## iOS

1. No Mac: `npm run ios:abrir`.
2. Em Xcode: escolha o Team (Apple Developer), confirme o Bundle ID `br.com.docemixconveniencia.app`.
3. Archive → TestFlight / App Store.
4. Não existe IPA “universal” instalável em qualquer iPhone sem assinatura, provisionamento e autorização da Apple.

## PWA (site)

O site já tem manifest, service worker, ícones e página offline. No Android o cliente pode instalar o PWA pelo navegador **ou** o APK nativo. No iPhone, “Adicionar à Tela de Início” pelo Safari.

## Situação da assinatura

A keystore de produção já foi gerada em `assinatura/doce-mix.jks` (fora do Git). A senha está só em `assinatura/keystore.properties` neste computador — faça backup seguro dos dois arquivos. Sem eles, não dá para atualizar o app na Play Store no futuro.

## O que falta

- [ ] Instalar Android Studio + SDK e rodar `npm run android:apk` / `android:aab`.
- [ ] Testar o APK em aparelhos reais.
- [ ] Conta Google Play / Apple Developer e publicação.
- [ ] Notificações push (só depois de Firebase / APNs configurados; hoje não há infraestrutura).
- [ ] Link de download do APK na loja (depois do primeiro APK pronto).

## Segurança

- Nenhuma chave, senha ou segredo fica no app nem no Git.
- O app só navega no domínio da loja; WhatsApp, Instagram e mapas abrem fora.
- Preços e checkout continuam validados no servidor (PHP da Hostinger), como no site.
