"use client"

import useSWR from "swr"
import type { Notification } from "@/lib/db/types"

const fetcher = (url: string) => fetch(url).then((res) => res.json())

export function useNotifications(userId: string) {
  const { data, error, isLoading, mutate } = useSWR<{ notifications: Notification[]; unreadCount: number }>(
    userId ? `/api/notifications?userId=${userId}` : null,
    fetcher,
    { refreshInterval: 30000 }, // Refresh every 30 seconds
  )

  const markAsRead = async (notificationId: string) => {
    await fetch(`/api/notifications/${notificationId}/read`, { method: "POST" })
    mutate()
  }

  const markAllAsRead = async () => {
    await fetch("/api/notifications/read-all", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    })
    mutate()
  }

  const createNotification = async (notificationData: Partial<Notification>) => {
    const res = await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(notificationData),
    })
    const result = await res.json()
    mutate()
    return result
  }

  return {
    notifications: data?.notifications || [],
    unreadCount: data?.unreadCount || 0,
    isLoading,
    error,
    markAsRead,
    markAllAsRead,
    createNotification,
    mutate,
  }
}
