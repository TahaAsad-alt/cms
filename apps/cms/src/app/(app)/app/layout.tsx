'use client'
import React, { Suspense } from 'react'
import { AppProvider } from '../../../mobile/AppProvider'
import { Spinner } from '../../../mobile/ui'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppProvider>
      <Suspense fallback={<Spinner />}>{children}</Suspense>
    </AppProvider>
  )
}
