# NFT Marketplace

Polygonネットワーク上で動作する最小構成のNFTマーケットプレイスです。ERC-1155 Lazy Mint、固定価格取引、プラットフォーム手数料機能を備えています。

## 特徴

- **ERC-1155 Lazy Mint**: オンチェーンガス代を削減するLazy Mint機能
- **固定価格取引**: シンプルな固定価格での売買
- **プラットフォーム手数料**: 設定可能な手数料システム
- **Next.js Static Export**: バックエンド不要で静的ホスティングに対応
- **Polygon対応**: PolygonメインネットおよびPolygon Amoyテストネットで動作

## 技術スタック

- **フロントエンド**: Next.js 14, React, TypeScript, Tailwind CSS
- **Web3**: wagmi, viem, RainbowKit
- **スマートコントラクト**: Solidity, Hardhat
- **ネットワーク**: Polygon (メインネット、Amoyテストネット)

## セットアップ

### 0. pnpmのインストール

このプロジェクトはpnpmを使用します。まだインストールしていない場合は、以下のコマンドでインストールしてください：

```bash
# npm経由でインストール
npm install -g pnpm

# または、Corepackを使用（Node.js 16.13+）
corepack enable
corepack prepare pnpm@latest --activate
```

### 1. 依存関係のインストール

```bash
pnpm install
```

### 2. 環境変数の設定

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
NEXT_PUBLIC_PLATFORM_FEE_RECIPIENT=

# WalletConnect (オプション)
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your_project_id

# メインネットを使用する場合（デフォルトはテストネット）
NEXT_PUBLIC_USE_MAINNET=false
```

### 3. コントラクトのコンパイル

```bash
pnpm run compile
```

### 4. コントラクトのデプロイ

**Polygon Amoyテストネットにデプロイする場合（推奨）:**

```bash
pnpm run deploy:amoy
```

**Polygonメインネットにデプロイする場合:**

```bash
pnpm run deploy:polygon
```

デプロイ後、出力されたコントラクトアドレスを`.env`ファイルに設定してください。

#### ネットワーク設定

アプリケーションはデフォルトでPolygon Amoyテストネットを使用します。メインネットを使用する場合は、`.env`ファイルに以下を追加してください：

```env
NEXT_PUBLIC_USE_MAINNET=true
```

#### Polygon Amoyテストネット情報

- **Network Name**: Polygon Amoy Testnet
- **RPC URL**: https://rpc-amoy.polygon.technology/
- **Chain ID**: 80002
- **Currency Symbol**: MATIC
- **Block Explorer**: https://amoy.polygonscan.com/
- **Faucet**: https://faucet.polygon.technology/

ウォレットにPolygon Amoyテストネットを追加する場合は、上記の情報を使用してください。

### 5. フロントエンドのビルド

```bash
pnpm run build
```

### 6. 静的エクスポート

静的ホスティング用にエクスポート：

```bash
pnpm run export
```

`out`ディレクトリに静的ファイルが生成されます（Next.js 14では`output: 'export'`が設定されている場合、`next build`で自動的に静的エクスポートされます）。このディレクトリの内容をサーバーにアップロードしてください。

## 開発

開発サーバーを起動：

```bash
pnpm run dev
```

## pnpmについて

このプロジェクトはpnpmを使用しています。pnpmの主な利点：

- **厳格な依存関係管理**: より安全な依存関係の解決
- **ディスク容量の節約**: パッケージを1つの場所に保存し、ハードリンクで共有
- **高速なインストール**: 効率的なキャッシュシステム
- **セキュリティ**: より厳格なピア依存関係の管理

### よく使うpnpmコマンド

```bash
# 依存関係のインストール
pnpm install

# 依存関係の更新
pnpm update

# セキュリティ監査
pnpm audit

# パッケージの追加
pnpm add <package-name>

# 開発依存関係の追加
pnpm add -D <package-name>
```

ブラウザで [http://localhost:3000](http://localhost:3000) を開きます。

## コントラクト

### LazyNFT

ERC-1155 NFTコントラクト。Lazy Mint機能により、クリエイターはオフチェーンでメタデータに署名し、オンデマンドでミントできます。

### Marketplace

固定価格マーケットプレイスコントラクト。以下の機能を提供します：

- NFTの出品
- NFTの購入
- 出品のキャンセル
- プラットフォーム手数料の自動分配

## 使用方法

### NFTの作成

1. ウォレットを接続
2. 「作成」タブを選択
3. Token ID、総供給量、メタデータURI、作成数量を入力
4. 「NFTを作成」をクリック

### NFTの出品

1. 「マイリスト」タブを選択
2. 「新規出品」をクリック
3. マーケットプレイスの承認（初回のみ）
4. Token ID、数量、価格を入力
5. 「出品する」をクリック

### NFTの購入

1. 「閲覧」タブでNFTを確認
2. ウォレットを接続
3. 「購入」ボタンをクリック
4. トランザクションを承認

## デプロイ

### サーバーへのデプロイ

1. `npm run export`を実行
2. `out`ディレクトリの内容をサーバーの公開ディレクトリにアップロード
3. `.env`ファイルの環境変数を適切に設定（ビルド時に使用）

### 注意事項

- 静的エクスポートでは、環境変数はビルド時に埋め込まれます
- コントラクトアドレスはデプロイ後に`.env`ファイルに設定してください
- 本番環境では、適切なセキュリティ対策を実施してください

## ライセンス

MIT License

## 著作権

Copyright (c) Hiroki Tanaka ([@Luftchen](https://github.com/Luftchen))

## 貢献

プルリクエストを歓迎します。大きな変更の場合は、まずイシューを開いて変更内容を議論してください。

