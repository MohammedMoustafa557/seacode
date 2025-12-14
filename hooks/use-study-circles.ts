"use client"

import useSWR from "swr"
import type { StudyCircle } from "@/lib/db/types"

const fetcher = (url: string) => fetch(url).then((res) => res.json())

export function useStudyCircles() {
  const { data, error, isLoading, mutate } = useSWR<{ circles: StudyCircle[] }>("/api/study-circles", fetcher)

  const joinCircle = async (circleId: string, userId: string) => {
    const res = await fetch(`/api/study-circles/${circleId}/join`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    })
    const result = await res.json()
    mutate()
    return result
  }

  return {
    circles: data?.circles || [],
    isLoading,
    error,
    joinCircle,
    mutate,
  }
}
