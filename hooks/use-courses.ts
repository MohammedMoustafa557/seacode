"use client"

import useSWR from "swr"
import type { Course, Module } from "@/lib/db/types"

const fetcher = (url: string) => fetch(url).then((res) => res.json())

export function useCourses(filters?: { instructorId?: string; status?: string }) {
  let url = "/api/courses"
  const params = new URLSearchParams()
  if (filters?.instructorId) params.append("instructorId", filters.instructorId)
  if (filters?.status) params.append("status", filters.status)
  if (params.toString()) url += `?${params.toString()}`

  const { data, error, isLoading, mutate } = useSWR<{ courses: Course[] }>(url, fetcher)

  const createCourse = async (courseData: Partial<Course>) => {
    const res = await fetch("/api/courses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(courseData),
    })
    const result = await res.json()
    mutate()
    return result
  }

  const updateCourse = async (id: string, updates: Partial<Course>) => {
    const res = await fetch(`/api/courses/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    })
    const result = await res.json()
    mutate()
    return result
  }

  const deleteCourse = async (id: string) => {
    await fetch(`/api/courses/${id}`, { method: "DELETE" })
    mutate()
  }

  return {
    courses: data?.courses || [],
    isLoading,
    error,
    createCourse,
    updateCourse,
    deleteCourse,
    mutate,
  }
}

export function useCourse(id: string) {
  const { data, error, isLoading, mutate } = useSWR<{ course: Course; modules: Module[] }>(
    id ? `/api/courses/${id}` : null,
    fetcher,
  )

  return {
    course: data?.course,
    modules: data?.modules || [],
    isLoading,
    error,
    mutate,
  }
}
