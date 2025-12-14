"use client"

import useSWR from "swr"
import type { Submission } from "@/lib/db/types"

const fetcher = (url: string) => fetch(url).then((res) => res.json())

export function useSubmissions(filters?: {
  userId?: string
  courseId?: string
  status?: string
  instructorId?: string
}) {
  let url = "/api/submissions"
  const params = new URLSearchParams()
  if (filters?.userId) params.append("userId", filters.userId)
  if (filters?.courseId) params.append("courseId", filters.courseId)
  if (filters?.status) params.append("status", filters.status)
  if (filters?.instructorId) params.append("instructorId", filters.instructorId)
  if (params.toString()) url += `?${params.toString()}`

  const { data, error, isLoading, mutate } = useSWR<{ submissions: Submission[] }>(url, fetcher)

  const submitCode = async (submissionData: Partial<Submission>) => {
    const res = await fetch("/api/submissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(submissionData),
    })
    const result = await res.json()
    mutate()
    return result
  }

  const gradeSubmission = async (id: string, grade: number, feedback: string, gradedBy: string) => {
    const res = await fetch(`/api/submissions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ grade, feedback, gradedBy, status: "graded" }),
    })
    const result = await res.json()
    mutate()
    return result
  }

  return {
    submissions: data?.submissions || [],
    isLoading,
    error,
    submitCode,
    gradeSubmission,
    mutate,
  }
}
