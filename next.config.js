/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  images: {
    unoptimized: true,
  },
  trailingSlash: true,
  reactStrictMode: true,
  webpack: (config, { isServer, webpack }) => {
    // pino-prettyの警告を無視
    config.resolve.fallback = {
      ...config.resolve.fallback,
      'pino-pretty': false,
    }
    
    // indexedDBなどのブラウザ専用APIをサーバーサイドで無視
    if (isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
      }
      
      // indexedDBをグローバルにモック（空のオブジェクトとして定義）
      config.plugins.push(
        new webpack.DefinePlugin({
          'globalThis.indexedDB': '{}',
          'window.indexedDB': '{}',
        })
      )
    }
    
    return config
  },
}

module.exports = nextConfig

