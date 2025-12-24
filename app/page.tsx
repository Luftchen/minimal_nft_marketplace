'use client'

import { ConnectButton } from '@rainbow-me/rainbowkit'
import { useAccount } from 'wagmi'
import { useState, useEffect } from 'react'
import { ethers } from 'ethers'
import { NFTList } from '@/components/NFTList'
import { CreateNFT } from '@/components/CreateNFT'
import { MyListings } from '@/components/MyListings'
import { MyNFTs } from '@/components/MyNFTs'

const NFT_CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_NFT_CONTRACT_ADDRESS || ''
const MARKETPLACE_CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_MARKETPLACE_CONTRACT_ADDRESS || ''

export default function Home() {
  const { isConnected, address } = useAccount()
  const [activeTab, setActiveTab] = useState<'browse' | 'create' | 'my-listings' | 'my-nfts'>('browse')

  return (
    <div className="max-w-7xl mx-auto px-5">
      <header className="border-b border-dark-border py-5 mb-10">
        <div className="flex justify-between items-center">
          <div className="text-2xl font-bold">NFT Marketplace</div>
          <ConnectButton />
        </div>
      </header>

      <nav className="mb-8 border-b border-dark-border">
        <div className="flex gap-6">
          <button
            className={`px-6 py-3 rounded-lg font-medium transition-colors ${
              activeTab === 'browse'
                ? 'bg-primary text-white hover:bg-primary-hover'
                : 'bg-dark-border text-white hover:bg-gray-700'
            }`}
            onClick={() => setActiveTab('browse')}
          >
            閲覧
          </button>
          <button
            className={`px-6 py-3 rounded-lg font-medium transition-colors ${
              activeTab === 'create'
                ? 'bg-primary text-white hover:bg-primary-hover'
                : 'bg-dark-border text-white hover:bg-gray-700'
            } ${!isConnected ? 'opacity-50 cursor-not-allowed' : ''}`}
            onClick={() => setActiveTab('create')}
            disabled={!isConnected}
          >
            作成
          </button>
          <button
            className={`px-6 py-3 rounded-lg font-medium transition-colors ${
              activeTab === 'my-listings'
                ? 'bg-primary text-white hover:bg-primary-hover'
                : 'bg-dark-border text-white hover:bg-gray-700'
            } ${!isConnected ? 'opacity-50 cursor-not-allowed' : ''}`}
            onClick={() => setActiveTab('my-listings')}
            disabled={!isConnected}
          >
            出品中
          </button>
          <button
            className={`px-6 py-3 rounded-lg font-medium transition-colors ${
              activeTab === 'my-nfts'
                ? 'bg-primary text-white hover:bg-primary-hover'
                : 'bg-dark-border text-white hover:bg-gray-700'
            } ${!isConnected ? 'opacity-50 cursor-not-allowed' : ''}`}
            onClick={() => setActiveTab('my-nfts')}
            disabled={!isConnected}
          >
            所有NFT
          </button>
        </div>
      </nav>

      <main>
        {activeTab === 'browse' && <NFTList />}
        {activeTab === 'create' && isConnected && <CreateNFT />}
        {activeTab === 'my-listings' && isConnected && <MyListings />}
        {activeTab === 'my-nfts' && isConnected && <MyNFTs />}
        {!isConnected && (activeTab === 'create' || activeTab === 'my-listings' || activeTab === 'my-nfts') && (
          <div className="bg-dark-card border border-dark-border rounded-xl p-6">
            <p>ウォレットを接続してください</p>
          </div>
        )}
      </main>
    </div>
  )
}

