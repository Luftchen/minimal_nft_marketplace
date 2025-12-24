# デプロイガイド

このガイドでは、NFTマーケットプレイスをPolygonネットワークにデプロイし、Xserverにホスティングする手順を説明します。

## 前提条件

- Node.js 18以上がインストールされていること
- pnpmがインストールされていること（`npm install -g pnpm`または`corepack enable`）
- Polygonネットワーク用のウォレットとMATICトークンがあること
- Xserverアカウントがあること

## ステップ1: 環境変数の設定

`.env`ファイルを作成し、以下の変数を設定してください：

```env
# Polygon Network (メインネット)
POLYGON_RPC_URL=https://polygon-rpc.com

# Polygon Amoy Testnet (テストネット)
AMOY_RPC_URL=https://rpc-amoy.polygon.technology/

# Private Key (0xで始まる66文字の形式)
PRIVATE_KEY=your_private_key_here

# Contract Addresses (デプロイ後に設定)
NEXT_PUBLIC_NFT_CONTRACT_ADDRESS=
NEXT_PUBLIC_MARKETPLACE_CONTRACT_ADDRESS=

# Marketplace Settings
NEXT_PUBLIC_PLATFORM_FEE_PERCENTAGE=250
NEXT_PUBLIC_PLATFORM_FEE_RECIPIENT=your_fee_recipient_address

# WalletConnect (オプション)
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your_walletconnect_project_id

# メインネットを使用する場合（デフォルトはテストネット）
NEXT_PUBLIC_USE_MAINNET=false
```

## ステップ2: 依存関係のインストール

```bash
pnpm install
```

## ステップ3: コントラクトのコンパイル

```bash
pnpm run compile
```

## ステップ4: コントラクトのデプロイ

**Polygon Amoyテストネットにデプロイする場合（推奨）:**

```bash
pnpm run deploy:amoy
```

**Polygonメインネットにデプロイする場合:**

```bash
pnpm run deploy:polygon
```

デプロイが成功すると、以下のような出力が表示されます：

```
LazyNFT deployed to: 0x...
Marketplace deployed to: 0x...
```

これらのアドレスを`.env`ファイルに設定してください。

### Polygon Amoyテストネット情報

- **Network Name**: Polygon Amoy Testnet
- **RPC URL**: https://rpc-amoy.polygon.technology/
- **Chain ID**: 80002
- **Currency Symbol**: MATIC
- **Block Explorer**: https://amoy.polygonscan.com/
- **Faucet**: https://faucet.polygon.technology/

ウォレットにPolygon Amoyテストネットを追加する場合は、上記の情報を使用してください。

## ステップ5: フロントエンドのビルド

環境変数が設定された状態で、フロントエンドをビルドします：

```bash
pnpm run build
```

## ステップ6: 静的エクスポート

Xserver用に静的ファイルをエクスポート：

```bash
pnpm run export
```

これにより、`out`ディレクトリに静的ファイルが生成されます。

## ステップ7: Xserverへのアップロード

1. XserverのファイルマネージャーまたはFTPクライアントを使用して、`out`ディレクトリの内容をアップロードします
2. 公開ディレクトリ（通常は`public_html`）にアップロードしてください
3. アップロード後、ブラウザでサイトにアクセスして動作を確認してください

## トラブルシューティング

### コントラクトのデプロイが失敗する

- ウォレットに十分なMATICトークンがあることを確認してください
- RPC URLが正しいことを確認してください
- プライベートキーが正しく設定されていることを確認してください

### フロントエンドがコントラクトに接続できない

- 環境変数が正しく設定されていることを確認してください
- ブラウザのコンソールでエラーメッセージを確認してください
- MetaMaskなどのウォレットが正しいネットワーク（PolygonメインネットまたはAmoyテストネット）に接続されていることを確認してください
- アプリケーションはデフォルトでAmoyテストネットを使用します。メインネットを使用する場合は、`.env`ファイルに`NEXT_PUBLIC_USE_MAINNET=true`を設定してください

### 静的エクスポートが失敗する

- Next.jsのバージョンが14以上であることを確認してください
- `next.config.js`の設定を確認してください

## セキュリティに関する注意事項

- `.env`ファイルには機密情報が含まれているため、Gitにコミットしないでください
- プライベートキーは絶対に公開しないでください
- 本番環境では、適切なセキュリティ対策を実施してください

