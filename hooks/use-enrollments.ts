"use client"

import useSWR from "swr"
import type { Enrollment } from "@/lib/db/types"

const fetcher = (url: string) => fetch(url).then((res) => res.json())

export function useEnrollments(filters?: { userId?: string; courseId?: string }) {
  let url = "/api/enrollments"
  const params = new URLSearchParams()
  if (filters?.userId) params.append("userId", filters.userId)
  if (filters?.courseId) params.append("courseId", filters.courseId)
  if (params.toString()) url += `?${params.toString()}`

  const { data, error, isLoading, mutate } = useSWR<{ enrollments: Enrollment[] }>(url, fetcher)

  const enroll = async (userId: string, courseId: string) => {
    const res = await fetch("/api/enrollments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, courseId }),
    })
    const result = await res.json()
    mutate()
    return result
  }

  const updateProgress = async (enrollmentId: string, updates: Partial<Enrollment>) => {
    const res = await fetch(`/api/enrollments/${enrollmentId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    })
    const result = await res.json()
    mutate()
    return result
  }

  return {
    enrollments: data?.enrollments || [],
    isLoading,
    error,
    enroll,
    updateProgress,
    mutate,
  }
}

export function useEnrollment(userId: string, courseId: string) {
  const { data, error, isLoading, mutate } = useSWR<{ enrollment: Enrollment | null }>(
    userId && courseId ? `/api/enrollments?userId=${userId}&courseId=${courseId}` : null,
    fetcher,
  )

  return {
    enrollment: data?.enrollment,
    isLoading,
    error,
    mutate,
  }
}
