'use client'

import { useEffect } from 'react'

// 未処理のPromise拒否をキャッチしてエラーを抑制
export function ErrorHandler() {
  useEffect(() => {
    // クライアントサイドでのみ実行
    if (typeof window === 'undefined') return

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason
      const reasonString = reason?.toString() || ''
      const reasonMessage = reason?.message || ''
      
      // indexedDB関連のエラーを無視
      if (
        reasonString.includes('indexedDB') ||
        reasonMessage.includes('indexedDB') ||
        reasonString.includes('Cannot read properties of undefined') ||
        reasonMessage.includes('Cannot read properties of undefined')
      ) {
        event.preventDefault()
        // エラーを無視（ログに出力しない）
      }
    }

    window.addEventListener('unhandledrejection', handleUnhandledRejection)

    return () => {
      window.removeEventListener('unhandledrejection', handleUnhandledRejection)
    }
  }, [])

  return null
}

