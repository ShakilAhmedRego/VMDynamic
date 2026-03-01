// @ts-nocheck
'use client'

import dynamic from 'next/dynamic'
import type { VerticalConfig } from '@/lib/verticals'
import type { ProjectConnection } from '@/lib/types'

const DASHBOARDS: Record<string, any> = {
  dealflow:          dynamic(() => import('./dealflow/Dashboard')),
  salesintel:        dynamic(() => import('./salesintel/Dashboard')),
  supplyintel:       dynamic(() => import('./supplyintel/Dashboard')),
  clinicalintel:     dynamic(() => import('./clinicalintel/Dashboard')),
  legalintel:        dynamic(() => import('./legalintel/Dashboard')),
  marketresearch:    dynamic(() => import('./marketresearch/Dashboard')),
  academicintel:     dynamic(() => import('./academicintel/Dashboard')),
  creatorintel:      dynamic(() => import('./creatorintel/Dashboard')),
  gamingintel:       dynamic(() => import('./gamingintel/Dashboard')),
  realestateintel:   dynamic(() => import('./realestateintel/Dashboard')),
  privatecreditintel:dynamic(() => import('./privatecreditintel/Dashboard')),
  cyberintel:        dynamic(() => import('./cyberintel/Dashboard')),
  biopharmintel:     dynamic(() => import('./biopharmintel/Dashboard')),
  industrialintel:   dynamic(() => import('./industrialintel/Dashboard')),
  govintel:          dynamic(() => import('./govintel/Dashboard')),
  insuranceintel:    dynamic(() => import('./insuranceintel/Dashboard')),
}

interface VerticalRendererProps {
  vertical: VerticalConfig
  userId: string
  connection: ProjectConnection
}

export default function VerticalRenderer({ vertical, userId, connection }: VerticalRendererProps) {
  const Dashboard = DASHBOARDS[vertical.key]
  if (!Dashboard) {
    return (
      <div className="flex items-center justify-center h-96">
        <p className="text-gray-400">Unknown vertical: {vertical.key}</p>
      </div>
    )
  }
  return <Dashboard vertical={vertical} userId={userId} connection={connection} />
}
