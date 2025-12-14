"use client"

import useSWR from "swr"
import type { Feedback } from "@/lib/db/types"

const fetcher = (url: string) => fetch(url).then((res) => res.json())

export function useFeedback(filters?: { studentId?: string; instructorId?: string }) {
  let url = "/api/feedback"
  const params = new URLSearchParams()
  if (filters?.studentId) params.append("studentId", filters.studentId)
  if (filters?.instructorId) params.append("instructorId", filters.instructorId)
  if (params.toString()) url += `?${params.toString()}`

  const { data, error, isLoading, mutate } = useSWR<{ feedback: Feedback[] }>(url, fetcher)

  const createFeedback = async (feedbackData: Partial<Feedback>) => {
    const res = await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(feedbackData),
    })
    const result = await res.json()
    mutate()
    return result
  }

  return {
    feedback: data?.feedback || [],
    isLoading,
    error,
    createFeedback,
    mutate,
  }
}
