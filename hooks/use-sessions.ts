"use client"

import useSWR from "swr"
import type { LiveSession } from "@/lib/db/types"

const fetcher = (url: string) => fetch(url).then((res) => res.json())

export function useSessions(filters?: { instructorId?: string; upcoming?: boolean }) {
  let url = "/api/sessions"
  const params = new URLSearchParams()
  if (filters?.instructorId) params.append("instructorId", filters.instructorId)
  if (filters?.upcoming) params.append("upcoming", "true")
  if (params.toString()) url += `?${params.toString()}`

  const { data, error, isLoading, mutate } = useSWR<{ sessions: LiveSession[] }>(url, fetcher)

  const createSession = async (sessionData: Partial<LiveSession>) => {
    const res = await fetch("/api/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(sessionData),
    })
    const result = await res.json()
    mutate()
    return result
  }

  const joinSession = async (sessionId: string, userId: string) => {
    const res = await fetch(`/api/sessions/${sessionId}/join`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    })
    const result = await res.json()
    mutate()
    return result
  }

  return {
    sessions: data?.sessions || [],
    isLoading,
    error,
    createSession,
    joinSession,
    mutate,
  }
}
