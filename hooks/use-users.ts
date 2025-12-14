"use client"

import useSWR from "swr"
import type { User, UserRole } from "@/lib/db/types"

const fetcher = (url: string) => fetch(url).then((res) => res.json())

export function useUsers(role?: UserRole) {
  const url = role ? `/api/users?role=${role}` : "/api/users"
  const { data, error, isLoading, mutate } = useSWR<{ users: Omit<User, "password">[] }>(url, fetcher)

  const createUser = async (userData: Partial<User>) => {
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(userData),
    })
    const result = await res.json()
    mutate()
    return result
  }

  const updateUser = async (id: string, updates: Partial<User>) => {
    const res = await fetch(`/api/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    })
    const result = await res.json()
    mutate()
    return result
  }

  const deleteUser = async (id: string) => {
    await fetch(`/api/users/${id}`, { method: "DELETE" })
    mutate()
  }

  return {
    users: data?.users || [],
    isLoading,
    error,
    createUser,
    updateUser,
    deleteUser,
    mutate,
  }
}

export function useUser(id: string) {
  const { data, error, isLoading, mutate } = useSWR<{ user: Omit<User, "password"> }>(
    id ? `/api/users/${id}` : null,
    fetcher,
  )

  return {
    user: data?.user,
    isLoading,
    error,
    mutate,
  }
}
