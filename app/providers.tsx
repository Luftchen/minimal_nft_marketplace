'use client'

import { useEffect, useState, useMemo } from 'react'
import { WagmiProvider } from 'wagmi'
import { polygon } from 'wagmi/chains'
import { defineChain } from 'viem'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RainbowKitProvider, getDefaultConfig } from '@rainbow-me/rainbowkit'
import '@rainbow-me/rainbowkit/styles.css'
import { ErrorHandler } from './error-handler'

// Polygon Amoy Testnet
const polygonAmoy = defineChain({
  id: 80002,
  name: 'Polygon Amoy',
  nativeCurrency: {
    decimals: 18,
    name: 'MATIC',
    symbol: 'MATIC',
  },
  rpcUrls: {
    default: {
      http: ['https://rpc-amoy.polygon.technology/'],
    },
  },
  blockExplorers: {
    default: {
      name: 'PolygonScan',
      url: 'https://amoy.polygonscan.com',
    },
  },
  testnet: true,
})

export function Providers({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false)
  const [config, setConfig] = useState<any>(null)

  // QueryClientをuseMemoで管理（再レンダリング時に再作成されないように）
  const queryClient = useMemo(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            refetchOnWindowFocus: false,
          },
        },
      }),
    []
  )

  useEffect(() => {
    // クライアントサイドでのみ設定を初期化
    if (typeof window !== 'undefined') {
      try {
        // 開発環境ではAmoyテストネット、本番環境ではPolygonメインネットを使用
        const isDevelopment = process.env.NODE_ENV === 'development' || !process.env.NEXT_PUBLIC_USE_MAINNET
        const selectedChain = isDevelopment ? polygonAmoy : polygon
        
        const wagmiConfig = getDefaultConfig({
          appName: 'NFT Marketplace',
          projectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || '00000000000000000000000000000000',
          chains: [selectedChain],
          ssr: false,
        })
        setConfig(wagmiConfig)
        setMounted(true)
      } catch (error) {
        console.error('Failed to initialize wagmi config:', error)
      }
    }
  }, [])

  if (!mounted || !config) {
    return (
      <>
        <ErrorHandler />
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <p className="text-gray-400">読み込み中...</p>
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      <ErrorHandler />
      <WagmiProvider config={config}>
        <QueryClientProvider client={queryClient}>
          <RainbowKitProvider>
            {children}
          </RainbowKitProvider>
        </QueryClientProvider>
      </WagmiProvider>
    </>
  )
}

