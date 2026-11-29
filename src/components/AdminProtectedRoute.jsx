import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { apiFetch } from '../lib/apiClient'

export default function AdminProtectedRoute({ children }) {
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    apiFetch('/api/admin/verify').then((result) => {
      setStatus(result?.data?.ok ? 'authenticated' : 'unauthenticated')
    }).catch(() => {
      setStatus('unauthenticated')
    })
  }, [])

  if (status === 'loading') return null
  if (status === 'unauthenticated') return <Navigate to="/admin" replace />
  return children
}
