"use client"

import useSWR from "swr"
import type { Project } from "@/lib/db/types"

const fetcher = (url: string) => fetch(url).then((res) => res.json())

export function useProjects(userId?: string) {
  const url = userId ? `/api/projects?userId=${userId}` : "/api/projects"
  const { data, error, isLoading, mutate } = useSWR<{ projects: Project[] }>(url, fetcher)

  const createProject = async (projectData: Partial<Project>) => {
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(projectData),
    })
    const result = await res.json()
    mutate()
    return result
  }

  const updateProject = async (id: string, updates: Partial<Project>) => {
    const res = await fetch(`/api/projects/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    })
    const result = await res.json()
    mutate()
    return result
  }

  const deleteProject = async (id: string) => {
    await fetch(`/api/projects/${id}`, { method: "DELETE" })
    mutate()
  }

  return {
    projects: data?.projects || [],
    isLoading,
    error,
    createProject,
    updateProject,
    deleteProject,
    mutate,
  }
}
