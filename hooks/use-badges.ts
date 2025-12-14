"use client"

import useSWR from "swr"
import type { Badge } from "@/lib/db/types"

const fetcher = (url: string) => fetch(url).then((res) => res.json())

export function useBadges(userId?: string) {
  const url = userId ? `/api/badges?userId=${userId}` : "/api/badges"
  const { data, error, isLoading, mutate } = useSWR<{ badges: (Badge & { earnedAt?: string })[] }>(url, fetcher)

  const awardBadge = async (userId: string, badgeId: string) => {
    const res = await fetch("/api/badges", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, badgeId }),
    })
    const result = await res.json()
    mutate()
    return result
  }

  return {
    badges: data?.badges || [],
    isLoading,
    error,
    awardBadge,
    mutate,
  }
}
