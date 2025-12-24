'use client'

import { useState, useEffect } from 'react'
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi'
import { ethers } from 'ethers'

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
    name: 'listItem',
    inputs: [
      { name: 'nftContract', type: 'address' },
      { name: 'tokenId', type: 'uint256' },
      { name: 'amount', type: 'uint256' },
      { name: 'price', type: 'uint256' },
    ],
    outputs: [{ type: 'uint256' }],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'cancelListing',
    inputs: [{ name: 'listingId', type: 'uint256' }],
    outputs: [],
    stateMutability: 'nonpayable',
  },
] as const

const ERC1155_ABI = [
  {
    type: 'function',
    name: 'setApprovalForAll',
    inputs: [
      { name: 'operator', type: 'address' },
      { name: 'approved', type: 'bool' },
    ],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'isApprovedForAll',
    inputs: [
      { name: 'account', type: 'address' },
      { name: 'operator', type: 'address' },
    ],
    outputs: [{ type: 'bool' }],
    stateMutability: 'view',
  },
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
}

export function MyListings() {
  const { address } = useAccount()
  const [listings, setListings] = useState<Listing[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showListForm, setShowListForm] = useState(false)

  const { data: totalListings } = useReadContract({
    address: MARKETPLACE_ADDRESS as `0x${string}`,
    abi: MARKETPLACE_ABI,
    functionName: 'getTotalListings',
    query: {
      enabled: !!MARKETPLACE_ADDRESS,
    },
  })

  useEffect(() => {
    async function fetchMyListings() {
      if (!totalListings || !MARKETPLACE_ADDRESS || !address) {
        setLoading(false)
        return
      }

      try {
        const provider = new ethers.BrowserProvider(window.ethereum)
        // ethers.Contract用に文字列形式のABIを使用
        const marketplaceABI = [
          'function getTotalListings() external view returns (uint256)',
          'function getListing(uint256 listingId) external view returns (address seller, address nftContract, uint256 tokenId, uint256 amount, uint256 price, bool active)',
          'function listItem(address nftContract, uint256 tokenId, uint256 amount, uint256 price) external returns (uint256)',
          'function cancelListing(uint256 listingId) external',
        ]
        const marketplace = new ethers.Contract(MARKETPLACE_ADDRESS, marketplaceABI, provider)

        const listingPromises: Promise<Listing | null>[] = []
        const total = Number(totalListings)

        for (let i = 1; i <= total; i++) {
          const listingPromise = marketplace.getListing(i).then((listing: any) => {
            if (listing.seller.toLowerCase() === address.toLowerCase()) {
              return {
                id: i,
                seller: listing.seller,
                nftContract: listing.nftContract,
                tokenId: listing.tokenId,
                amount: listing.amount,
                price: listing.price,
                active: listing.active,
              }
            }
            return null
          })

          listingPromises.push(listingPromise)
        }

        const fetchedListings = await Promise.all(listingPromises)
        setListings(fetchedListings.filter((l): l is Listing => l !== null))
        setLoading(false)
      } catch (err: any) {
        setError(err.message || 'リストの取得に失敗しました')
        setLoading(false)
      }
    }

    fetchMyListings()
  }, [totalListings, address])

  if (loading) {
    return <div className="text-center py-10 text-gray-400">読み込み中...</div>
  }

  if (error) {
    return <div className="bg-red-900 text-red-200 p-4 rounded-lg mb-5">エラー: {error}</div>
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">出品中</h1>
        <button 
          className="bg-primary text-white py-3 px-6 rounded-lg font-medium hover:bg-primary-hover transition-colors"
          onClick={() => setShowListForm(!showListForm)}
        >
          {showListForm ? 'キャンセル' : '新規出品'}
        </button>
      </div>

      {showListForm && <ListNFTForm onClose={() => setShowListForm(false)} />}

      {listings.length === 0 ? (
        <div className="bg-dark-card border border-dark-border rounded-xl p-6">
          <p>出品中のNFTはありません</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
          {listings.map((listing) => (
            <MyListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      )}
    </div>
  )
}

function MyListingCard({ listing }: { listing: Listing }) {
  const { writeContract, data: hash, isPending } = useWriteContract()
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  })

  const handleCancel = async () => {
    if (!confirm('この出品をキャンセルしますか？')) return

    try {
      writeContract({
        address: MARKETPLACE_ADDRESS as `0x${string}`,
        abi: MARKETPLACE_ABI,
        functionName: 'cancelListing',
        args: [BigInt(listing.id)],
      })
    } catch (err: any) {
      console.error('Cancel failed:', err)
    }
  }

  const priceInEth = ethers.formatEther(listing.price)

  return (
    <div className="bg-dark-card border border-dark-border rounded-xl overflow-hidden transition-transform hover:-translate-y-1 hover:shadow-lg hover:shadow-primary/20">
      <div className="p-4">
        <div className="text-lg font-semibold mb-2">Token ID: {listing.tokenId.toString()}</div>
        <div className="text-sm text-gray-400 mb-2">
          数量: {listing.amount.toString()}
        </div>
        <div className="text-xl font-bold text-primary mb-4">{priceInEth} MATIC</div>
        <div className={`text-sm mb-3 ${listing.active ? 'text-green-300' : 'text-red-300'}`}>
          {listing.active ? '出品中' : 'キャンセル済み'}
        </div>
        {listing.active && (
          <button
            className="w-full bg-dark-border text-white py-3 px-6 rounded-lg font-medium hover:bg-gray-700 transition-colors disabled:bg-gray-600 disabled:cursor-not-allowed"
            onClick={handleCancel}
            disabled={isPending || isConfirming}
          >
            {isPending || isConfirming ? '処理中...' : 'キャンセル'}
          </button>
        )}
        {isSuccess && (
          <div className="bg-green-900 text-green-200 p-3 rounded-lg mt-3 text-sm">
            キャンセルが完了しました
          </div>
        )}
      </div>
    </div>
  )
}

function ListNFTForm({ onClose }: { onClose: () => void }) {
  const { address } = useAccount()
  const [tokenId, setTokenId] = useState('')
  const [amount, setAmount] = useState('')
  const [price, setPrice] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const { writeContract, data: hash } = useWriteContract()
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  })

  const { writeContract: approveContract, data: approveHash, isPending: isApproving, error: approveError } = useWriteContract()
  const { isLoading: isApprovingConfirming, isSuccess: isApproveSuccess, error: approveTxError } = useWaitForTransactionReceipt({
    hash: approveHash,
  })

  const { data: isApproved, refetch: refetchApproval } = useReadContract({
    address: NFT_ADDRESS as `0x${string}`,
    abi: ERC1155_ABI,
    functionName: 'isApprovedForAll',
    args: [address as `0x${string}`, MARKETPLACE_ADDRESS as `0x${string}`],
    query: {
      enabled: !!address && !!NFT_ADDRESS && !!MARKETPLACE_ADDRESS,
    },
  })

  const handleApprove = async () => {
    if (!address) {
      setError('ウォレットが接続されていません')
      return
    }

    if (!NFT_ADDRESS) {
      setError('NFTコントラクトアドレスが設定されていません。環境変数NEXT_PUBLIC_NFT_CONTRACT_ADDRESSを設定してください。')
      return
    }

    if (!MARKETPLACE_ADDRESS) {
      setError('マーケットプレイスコントラクトアドレスが設定されていません。環境変数NEXT_PUBLIC_MARKETPLACE_CONTRACT_ADDRESSを設定してください。')
      return
    }

    // コントラクトアドレスの検証
    if (!/^0x[a-fA-F0-9]{40}$/.test(NFT_ADDRESS)) {
      setError(`無効なNFTコントラクトアドレス: ${NFT_ADDRESS}`)
      return
    }

    if (!/^0x[a-fA-F0-9]{40}$/.test(MARKETPLACE_ADDRESS)) {
      setError(`無効なマーケットプレイスコントラクトアドレス: ${MARKETPLACE_ADDRESS}`)
      return
    }

    try {
      setError(null)
      console.log('Approving marketplace:', {
        nftAddress: NFT_ADDRESS,
        marketplaceAddress: MARKETPLACE_ADDRESS,
        userAddress: address,
      })
      
      approveContract({
        address: NFT_ADDRESS as `0x${string}`,
        abi: ERC1155_ABI,
        functionName: 'setApprovalForAll',
        args: [MARKETPLACE_ADDRESS as `0x${string}`, true],
      })
    } catch (err: any) {
      console.error('Approval error:', err)
      setError(err.message || '承認に失敗しました')
    }
  }

  // 承認のエラーを処理
  useEffect(() => {
    if (approveError) {
      console.error('Approval write error:', approveError)
      let errorMessage = '承認の送信に失敗しました'
      
      if (approveError instanceof Error) {
        errorMessage = approveError.message
      } else if (typeof approveError === 'object' && approveError !== null) {
        const err = approveError as any
        if (err.message) {
          errorMessage = err.message
        } else if (err.cause) {
          errorMessage = String(err.cause)
        } else if (err.details) {
          errorMessage = String(err.details)
        }
      }
      
      setError(errorMessage)
    }
  }, [approveError])

  useEffect(() => {
    if (approveTxError) {
      console.error('Approval transaction error:', approveTxError)
      let errorMessage = '承認の確認に失敗しました'
      
      if (approveTxError instanceof Error) {
        errorMessage = approveTxError.message
      } else if (typeof approveTxError === 'object' && approveTxError !== null) {
        const err = approveTxError as any
        if (err.message) {
          errorMessage = err.message
        } else if (err.cause) {
          errorMessage = String(err.cause)
        } else if (err.details) {
          errorMessage = String(err.details)
        }
      }
      
      setError(errorMessage)
    }
  }, [approveTxError])

  // 承認が成功したら、承認状態を再取得
  useEffect(() => {
    if (isApproveSuccess) {
      refetchApproval()
      setError(null) // エラーをクリア
    }
  }, [isApproveSuccess, refetchApproval])

  const handleList = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!address) {
      setError('ウォレットが接続されていません')
      return
    }

    if (!isApproved) {
      setError('まずマーケットプレイスの承認が必要です')
      return
    }

    setLoading(true)
    setError(null)

    try {
      writeContract({
        address: MARKETPLACE_ADDRESS as `0x${string}`,
        abi: MARKETPLACE_ABI,
        functionName: 'listItem',
        args: [
          NFT_ADDRESS as `0x${string}`,
          BigInt(tokenId),
          BigInt(amount),
          ethers.parseEther(price),
        ],
      })
    } catch (err: any) {
      setError(err.message || '出品に失敗しました')
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isSuccess) {
      setLoading(false)
      setTokenId('')
      setAmount('')
      setPrice('')
      onClose()
    }
  }, [isSuccess, onClose])

  return (
    <div className="bg-dark-card border border-dark-border rounded-xl p-6 max-w-2xl mb-6">
      <h2 className="mb-6 text-2xl font-bold">NFTを出品</h2>
      {error && <div className="bg-red-900 text-red-200 p-4 rounded-lg mb-5">{error}</div>}
      {!isApproved && (
        <div className="bg-blue-900 border border-blue-700 rounded-xl p-6 mb-6">
          <p className="mb-4">
            マーケットプレイスがあなたのNFTを転送できるように承認が必要です
          </p>
          {(!NFT_ADDRESS || !MARKETPLACE_ADDRESS) && (
            <div className="bg-yellow-900 text-yellow-200 p-3 rounded-lg mb-4 text-sm">
              <p className="font-semibold mb-2">⚠️ 設定が必要です</p>
              <p className="text-xs">
                {!NFT_ADDRESS && '• NEXT_PUBLIC_NFT_CONTRACT_ADDRESS が設定されていません\n'}
                {!MARKETPLACE_ADDRESS && '• NEXT_PUBLIC_MARKETPLACE_CONTRACT_ADDRESS が設定されていません\n'}
                <br />
                コントラクトをデプロイ後、.envファイルにこれらのアドレスを設定してください。
              </p>
            </div>
          )}
          <button 
            className="bg-primary text-white py-3 px-6 rounded-lg font-medium hover:bg-primary-hover transition-colors disabled:bg-gray-600 disabled:cursor-not-allowed"
            onClick={handleApprove}
            disabled={isApproving || isApprovingConfirming || !NFT_ADDRESS || !MARKETPLACE_ADDRESS}
          >
            {isApproving || isApprovingConfirming ? '処理中...' : '承認する'}
          </button>
          {isApproving && (
            <div className="bg-blue-900 text-blue-200 p-3 rounded-lg mt-4 text-sm">
              トランザクションを送信しています...
            </div>
          )}
          {isApprovingConfirming && (
            <div className="bg-blue-900 text-blue-200 p-3 rounded-lg mt-4 text-sm">
              トランザクションを確認中...
            </div>
          )}
          {isApproveSuccess && (
            <div className="bg-green-900 text-green-200 p-3 rounded-lg mt-4 text-sm">
              承認が完了しました！
            </div>
          )}
          {(approveError || approveTxError) && (
            <div className="bg-red-900 text-red-200 p-3 rounded-lg mt-4 text-sm">
              エラー: {approveError?.message || approveTxError?.message || '承認に失敗しました'}
            </div>
          )}
        </div>
      )}
      <form onSubmit={handleList}>
        <div className="mb-5">
          <label className="block mb-2 font-medium">Token ID</label>
          <input
            type="text"
            className="w-full p-3 border border-dark-border rounded-lg bg-dark-card text-white focus:outline-none focus:border-primary"
            value={tokenId}
            onChange={(e) => setTokenId(e.target.value)}
            required
            placeholder="例: 1"
          />
        </div>
        <div className="mb-5">
          <label className="block mb-2 font-medium">数量</label>
          <input
            type="text"
            className="w-full p-3 border border-dark-border rounded-lg bg-dark-card text-white focus:outline-none focus:border-primary"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
            placeholder="例: 10"
          />
        </div>
        <div className="mb-5">
          <label className="block mb-2 font-medium">価格 (MATIC)</label>
          <input
            type="text"
            className="w-full p-3 border border-dark-border rounded-lg bg-dark-card text-white focus:outline-none focus:border-primary"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            required
            placeholder="例: 0.1"
          />
        </div>
        <div className="flex gap-3">
          <button
            type="submit"
            className="flex-1 bg-primary text-white py-3 px-6 rounded-lg font-medium hover:bg-primary-hover transition-colors disabled:bg-gray-600 disabled:cursor-not-allowed"
            disabled={loading || isConfirming || !isApproved}
          >
            {loading || isConfirming ? '処理中...' : '出品する'}
          </button>
          <button
            type="button"
            className="flex-1 bg-dark-border text-white py-3 px-6 rounded-lg font-medium hover:bg-gray-700 transition-colors"
            onClick={onClose}
          >
            キャンセル
          </button>
        </div>
      </form>
    </div>
  )
}

