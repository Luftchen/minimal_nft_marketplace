'use client'

import { useState, useEffect } from 'react'
import { useAccount, useReadContract } from 'wagmi'
import { ethers } from 'ethers'

const ERC1155_ABI = [
  {
    type: 'function',
    name: 'balanceOf',
    inputs: [
      { name: 'account', type: 'address' },
      { name: 'id', type: 'uint256' },
    ],
    outputs: [{ type: 'uint256' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'uri',
    inputs: [{ name: 'tokenId', type: 'uint256' }],
    outputs: [{ type: 'string' }],
    stateMutability: 'view',
  },
] as const

const NFT_ADDRESS = process.env.NEXT_PUBLIC_NFT_CONTRACT_ADDRESS || ''

interface OwnedNFT {
  tokenId: bigint
  balance: bigint
  uri?: string
}

export function MyNFTs() {
  const { address } = useAccount()
  const [ownedNFTs, setOwnedNFTs] = useState<OwnedNFT[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [maxTokenId, setMaxTokenId] = useState(100) // 確認する最大Token ID

  useEffect(() => {
    async function fetchOwnedNFTs() {
      if (!address || !NFT_ADDRESS) {
        setLoading(false)
        return
      }

      try {
        const provider = new ethers.BrowserProvider(window.ethereum)
        // ethers.Contract用に文字列形式のABIを使用
        const erc1155ABI = [
          'function balanceOf(address account, uint256 id) external view returns (uint256)',
          'function uri(uint256 tokenId) external view returns (string memory)',
        ]
        const nftContract = new ethers.Contract(NFT_ADDRESS, erc1155ABI, provider)

        const owned: OwnedNFT[] = []

        // Token ID 1からmaxTokenIdまで確認
        for (let i = 1; i <= maxTokenId; i++) {
          try {
            const balance = await nftContract.balanceOf(address, i)
            if (balance > 0n) {
              let uri = ''
              try {
                uri = await nftContract.uri(i)
              } catch (e) {
                console.error(`Failed to fetch URI for token ${i}:`, e)
              }

              owned.push({
                tokenId: BigInt(i),
                balance: balance,
                uri: uri || undefined,
              })
            }
          } catch (e) {
            // そのToken IDが存在しない場合はスキップ
            continue
          }
        }

        setOwnedNFTs(owned)
        setLoading(false)
      } catch (err: any) {
        setError(err.message || 'NFTの取得に失敗しました')
        setLoading(false)
      }
    }

    fetchOwnedNFTs()
  }, [address, maxTokenId])

  if (loading) {
    return <div className="text-center py-10 text-gray-400">読み込み中...</div>
  }

  if (error) {
    return <div className="bg-red-900 text-red-200 p-4 rounded-lg mb-5">エラー: {error}</div>
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">所有NFT</h1>
        <div className="flex items-center gap-4">
          <label className="text-sm text-gray-400">
            最大Token ID:
            <input
              type="number"
              min="1"
              max="1000"
              value={maxTokenId}
              onChange={(e) => setMaxTokenId(Number(e.target.value))}
              className="ml-2 px-3 py-1 border border-dark-border rounded-lg bg-dark-card text-white w-20"
            />
          </label>
          <button
            className="bg-primary text-white py-2 px-4 rounded-lg font-medium hover:bg-primary-hover transition-colors text-sm"
            onClick={() => {
              setLoading(true)
              setOwnedNFTs([])
            }}
          >
            再読み込み
          </button>
        </div>
      </div>

      {ownedNFTs.length === 0 ? (
        <div className="bg-dark-card border border-dark-border rounded-xl p-6">
          <p>所有しているNFTはありません</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {ownedNFTs.map((nft) => (
            <div
              key={nft.tokenId.toString()}
              className="bg-dark-card border border-dark-border rounded-xl overflow-hidden transition-transform hover:-translate-y-1 hover:shadow-lg hover:shadow-primary/20"
            >
              {nft.uri ? (
                <img
                  src={nft.uri}
                  alt={`Token ${nft.tokenId}`}
                  className="w-full h-72 object-cover bg-dark"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement
                    target.style.display = 'none'
                    const parent = target.parentElement
                    if (parent) {
                      const fallback = document.createElement('div')
                      fallback.className = 'w-full h-72 bg-dark flex items-center justify-center'
                      fallback.innerHTML = '<span class="text-gray-500">画像なし</span>'
                      parent.appendChild(fallback)
                    }
                  }}
                />
              ) : (
                <div className="w-full h-72 bg-dark flex items-center justify-center">
                  <span className="text-gray-500">画像なし</span>
                </div>
              )}
              <div className="p-4">
                <div className="text-lg font-semibold mb-2">Token ID: {nft.tokenId.toString()}</div>
                <div className="text-sm text-gray-400 mb-2">所有数量: {nft.balance.toString()}</div>
                {nft.uri && (
                  <a
                    href={nft.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline text-sm"
                  >
                    メタデータを表示
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

