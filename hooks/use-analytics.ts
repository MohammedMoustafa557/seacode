"use client"

import useSWR from "swr"
import type { Analytics } from "@/lib/db/types"

const fetcher = (url: string) => fetch(url).then((res) => res.json())

export function useAnalytics() {
  const { data, error, isLoading, mutate } = useSWR<Analytics>("/api/analytics", fetcher)

  return {
    analytics: data,
    isLoading,
    error,
    mutate,
  }
}
