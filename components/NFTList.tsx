'use client'

import { useState, useEffect } from 'react'
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi'
import { ethers } from 'ethers'
import { ConnectButton } from '@rainbow-me/rainbowkit'

const MARKETPLACE_ABI = [
  {
    type: 'function',
    name: 'getTotalListings',
    inputs: [],
    outputs: [{ type: 'uint256' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'getListing',
    inputs: [{ name: 'listingId', type: 'uint256' }],
    outputs: [
      { name: 'seller', type: 'address' },
      { name: 'nftContract', type: 'address' },
      { name: 'tokenId', type: 'uint256' },
      { name: 'amount', type: 'uint256' },
      { name: 'price', type: 'uint256' },
      { name: 'active', type: 'bool' },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'buyItem',
    inputs: [{ name: 'listingId', type: 'uint256' }],
    outputs: [],
    stateMutability: 'payable',
  },
] as const

const ERC1155_ABI = [
  {
    type: 'function',
    name: 'uri',
    inputs: [{ name: 'tokenId', type: 'uint256' }],
    outputs: [{ type: 'string' }],
    stateMutability: 'view',
  },
] as const

const MARKETPLACE_ADDRESS = process.env.NEXT_PUBLIC_MARKETPLACE_CONTRACT_ADDRESS || ''
const NFT_ADDRESS = process.env.NEXT_PUBLIC_NFT_CONTRACT_ADDRESS || ''

interface Listing {
  id: number
  seller: string
  nftContract: string
  tokenId: bigint
  amount: bigint
  price: bigint
  active: boolean
  uri?: string
}

export function NFTList() {
  const { isConnected } = useAccount()
  const [listings, setListings] = useState<Listing[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const { data: totalListings } = useReadContract({
    address: MARKETPLACE_ADDRESS as `0x${string}`,
    abi: MARKETPLACE_ABI,
    functionName: 'getTotalListings',
    query: {
      enabled: !!MARKETPLACE_ADDRESS,
    },
  })

  useEffect(() => {
    async function fetchListings() {
      if (!totalListings || !MARKETPLACE_ADDRESS) {
        setLoading(false)
        return
      }

      try {
        const provider = new ethers.BrowserProvider(window.ethereum)
        // ethers.Contract用に文字列形式のABIを使用
        const marketplaceABI = [
          'function getTotalListings() external view returns (uint256)',
          'function getListing(uint256 listingId) external view returns (address seller, address nftContract, uint256 tokenId, uint256 amount, uint256 price, bool active)',
          'function buyItem(uint256 listingId) external payable',
        ]
        const erc1155ABI = [
          'function uri(uint256 tokenId) external view returns (string memory)',
        ]
        const marketplace = new ethers.Contract(MARKETPLACE_ADDRESS, marketplaceABI, provider)
        const nftContract = new ethers.Contract(NFT_ADDRESS, erc1155ABI, provider)

        const listingPromises: Promise<Listing>[] = []
        const total = Number(totalListings)

        for (let i = 1; i <= total; i++) {
          const listingPromise = marketplace.getListing(i).then(async (listing: any) => {
            let uri = ''
            try {
              if (NFT_ADDRESS && listing.nftContract.toLowerCase() === NFT_ADDRESS.toLowerCase()) {
                uri = await nftContract.uri(listing.tokenId)
              }
            } catch (e) {
              console.error('Failed to fetch URI:', e)
            }

            return {
              id: i,
              seller: listing.seller,
              nftContract: listing.nftContract,
              tokenId: listing.tokenId,
              amount: listing.amount,
              price: listing.price,
              active: listing.active,
              uri,
            }
          })

          listingPromises.push(listingPromise)
        }

        const fetchedListings = await Promise.all(listingPromises)
        setListings(fetchedListings.filter((l) => l.active))
        setLoading(false)
      } catch (err: any) {
        setError(err.message || 'リストの取得に失敗しました')
        setLoading(false)
      }
    }

    fetchListings()
  }, [totalListings])

  if (loading) {
    return <div className="text-center py-10 text-gray-400">読み込み中...</div>
  }

  if (error) {
    return <div className="bg-red-900 text-red-200 p-4 rounded-lg mb-5">エラー: {error}</div>
  }

  return (
    <div>
      <h1 className="mb-6 text-3xl font-bold">NFT一覧</h1>
      {!isConnected && (
        <div className="bg-dark-card border border-dark-border rounded-xl p-6 mb-6">
          <p className="mb-4">購入するにはウォレットを接続してください</p>
          <ConnectButton />
        </div>
      )}
      {listings.length === 0 ? (
        <div className="bg-dark-card border border-dark-border rounded-xl p-6">
          <p>現在、出品されているNFTはありません</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
          {listings.map((listing) => (
            <NFTCard key={listing.id} listing={listing} />
          ))}
        </div>
      )}
    </div>
  )
}

function NFTCard({ listing }: { listing: Listing }) {
  const { writeContract, data: hash, isPending } = useWriteContract()
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  })

  const handleBuy = async () => {
    try {
      writeContract({
        address: MARKETPLACE_ADDRESS as `0x${string}`,
        abi: MARKETPLACE_ABI,
        functionName: 'buyItem',
        args: [BigInt(listing.id)],
        value: listing.price,
      })
    } catch (err: any) {
      console.error('Purchase failed:', err)
    }
  }

  const priceInEth = ethers.formatEther(listing.price)

  return (
    <div className="bg-dark-card border border-dark-border rounded-xl overflow-hidden transition-transform hover:-translate-y-1 hover:shadow-lg hover:shadow-primary/20">
      {listing.uri ? (
        <img 
          src={listing.uri} 
          alt={`Token ${listing.tokenId}`} 
          className="w-full h-72 object-cover bg-dark" 
        />
      ) : (
        <div className="w-full h-72 bg-dark flex items-center justify-center">
          <span className="text-gray-500">画像なし</span>
        </div>
      )}
      <div className="p-4">
        <div className="text-lg font-semibold mb-2">Token ID: {listing.tokenId.toString()}</div>
        <div className="text-sm text-gray-400 mb-2">
          数量: {listing.amount.toString()}
        </div>
        <div className="text-xl font-bold text-primary mb-4">{priceInEth} MATIC</div>
        <button
          className="w-full bg-primary text-white py-3 px-6 rounded-lg font-medium hover:bg-primary-hover transition-colors disabled:bg-gray-600 disabled:cursor-not-allowed"
          onClick={handleBuy}
          disabled={isPending || isConfirming}
        >
          {isPending || isConfirming ? '処理中...' : '購入'}
        </button>
        {isSuccess && (
          <div className="bg-green-900 text-green-200 p-3 rounded-lg mt-3 text-sm">
            購入が完了しました！
          </div>
        )}
      </div>
    </div>
  )
}

