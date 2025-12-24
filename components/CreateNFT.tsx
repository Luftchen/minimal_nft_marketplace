'use client'

import { useState, useEffect } from 'react'
import { useAccount, useChainId, useWriteContract, useWaitForTransactionReceipt } from 'wagmi'
import { ethers } from 'ethers'

const NFT_ABI = [
  {
    type: 'function',
    name: 'lazyMint',
    inputs: [
      {
        name: 'voucher',
        type: 'tuple',
        components: [
          { name: 'creator', type: 'address' },
          { name: 'tokenId', type: 'uint256' },
          { name: 'supply', type: 'uint256' },
          { name: 'uri', type: 'string' },
          { name: 'nonce', type: 'uint256' },
          { name: 'deadline', type: 'uint256' },
        ],
      },
      { name: 'signature', type: 'bytes' },
      { name: 'amount', type: 'uint256' },
    ],
    outputs: [],
    stateMutability: 'nonpayable',
  },
] as const

const NFT_ADDRESS = process.env.NEXT_PUBLIC_NFT_CONTRACT_ADDRESS || ''

export function CreateNFT() {
  const { address } = useAccount()
  const chainId = useChainId()
  const [tokenId, setTokenId] = useState('')
  const [supply, setSupply] = useState('')
  const [uri, setUri] = useState('')
  const [amount, setAmount] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const { writeContract, data: hash, isPending, error: writeError } = useWriteContract()
  const { isLoading: isConfirming, isSuccess, error: txError } = useWaitForTransactionReceipt({
    hash,
  })

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!address) {
      setError('ウォレットが接続されていません')
      return
    }

    setLoading(true)
    setError(null)
    setSuccess(false)

    try {
      const provider = new ethers.BrowserProvider(window.ethereum)
      const signer = await provider.getSigner()

      // Create voucher
      const nonce = Date.now()
      const deadline = Math.floor(Date.now() / 1000) + 86400 // 24 hours

      const domain = {
        name: 'LazyNFT',
        version: '1',
        chainId: chainId, // 現在接続されているチェーンのIDを使用
        verifyingContract: NFT_ADDRESS,
      }

      const types = {
        LazyMintVoucher: [
          { name: 'creator', type: 'address' },
          { name: 'tokenId', type: 'uint256' },
          { name: 'supply', type: 'uint256' },
          { name: 'uri', type: 'string' },
          { name: 'nonce', type: 'uint256' },
          { name: 'deadline', type: 'uint256' },
        ],
      }

      const value = {
        creator: address,
        tokenId: BigInt(tokenId),
        supply: BigInt(supply),
        uri: uri,
        nonce: BigInt(nonce),
        deadline: BigInt(deadline),
      }

      const signature = await signer.signTypedData(domain, types, value)

      // Call lazyMint
      writeContract({
        address: NFT_ADDRESS as `0x${string}`,
        abi: NFT_ABI,
        functionName: 'lazyMint',
        args: [
          {
            creator: address,
            tokenId: BigInt(tokenId),
            supply: BigInt(supply),
            uri: uri,
            nonce: BigInt(nonce),
            deadline: BigInt(deadline),
          },
          signature as `0x${string}`,
          BigInt(amount),
        ],
      })
      
      // writeContractは非同期ではないので、hashが設定されるまで待つ必要はない
      // ただし、エラーが発生した場合はcatchブロックで処理される
    } catch (err: any) {
      console.error('NFT creation error:', err)
      setError(err.message || 'NFTの作成に失敗しました')
      setLoading(false)
    }
  }

  // writeContractのエラーを処理
  useEffect(() => {
    if (writeError) {
      console.error('Write contract error:', writeError)
      setError(writeError.message || 'トランザクションの送信に失敗しました')
      setLoading(false)
    }
  }, [writeError])

  // トランザクションのエラーを処理
  useEffect(() => {
    if (txError) {
      console.error('Transaction error:', txError)
      setError(txError.message || 'トランザクションの確認に失敗しました')
      setLoading(false)
    }
  }, [txError])

  // トランザクションが送信されたら、loadingをfalseに（確認中はisConfirmingで管理）
  useEffect(() => {
    if (hash) {
      setLoading(false) // トランザクション送信完了、確認待ち
    }
  }, [hash])

  // トランザクションが成功したら、フォームをリセット
  useEffect(() => {
    if (isSuccess) {
      setSuccess(true)
      setLoading(false)
      // Reset form
      setTokenId('')
      setSupply('')
      setUri('')
      setAmount('')
    }
  }, [isSuccess])

  return (
    <div className="bg-dark-card border border-dark-border rounded-xl p-6 max-w-2xl mx-auto">
      <h1 className="mb-6 text-3xl font-bold">NFTを作成</h1>
      {error && <div className="bg-red-900 text-red-200 p-4 rounded-lg mb-5">{error}</div>}
      {success && <div className="bg-green-900 text-green-200 p-4 rounded-lg mb-5">NFTが正常に作成されました！</div>}
      <form onSubmit={handleCreate}>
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
          <label className="block mb-2 font-medium">総供給量</label>
          <input
            type="text"
            className="w-full p-3 border border-dark-border rounded-lg bg-dark-card text-white focus:outline-none focus:border-primary"
            value={supply}
            onChange={(e) => setSupply(e.target.value)}
            required
            placeholder="例: 100"
          />
        </div>
        <div className="mb-5">
          <label className="block mb-2 font-medium">メタデータURI</label>
          <input
            type="text"
            className="w-full p-3 border border-dark-border rounded-lg bg-dark-card text-white focus:outline-none focus:border-primary"
            value={uri}
            onChange={(e) => setUri(e.target.value)}
            required
            placeholder="例: https://api.example.com/metadata/1"
          />
        </div>
        <div className="mb-5">
          <label className="block mb-2 font-medium">作成数量</label>
          <input
            type="text"
            className="w-full p-3 border border-dark-border rounded-lg bg-dark-card text-white focus:outline-none focus:border-primary"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
            placeholder="例: 10"
          />
        </div>
        <button
          type="submit"
          className="w-full bg-primary text-white py-3 px-6 rounded-lg font-medium hover:bg-primary-hover transition-colors disabled:bg-gray-600 disabled:cursor-not-allowed"
          disabled={loading || isPending || isConfirming}
        >
          {loading || isPending || isConfirming ? '処理中...' : 'NFTを作成'}
        </button>
      </form>
    </div>
  )
}

