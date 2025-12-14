"use client"

import useSWR from "swr"
import type { Post } from "@/lib/db/types"

const fetcher = (url: string) => fetch(url).then((res) => res.json())

export function usePosts() {
  const { data, error, isLoading, mutate } = useSWR<{ posts: Post[] }>("/api/posts", fetcher)

  const createPost = async (postData: Partial<Post>) => {
    const res = await fetch("/api/posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(postData),
    })
    const result = await res.json()
    mutate()
    return result
  }

  const likePost = async (postId: string, userId: string) => {
    const res = await fetch(`/api/posts/${postId}/like`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    })
    const result = await res.json()
    mutate()
    return result
  }

  const addComment = async (postId: string, comment: { userId: string; userName: string; content: string }) => {
    const res = await fetch(`/api/posts/${postId}/comment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(comment),
    })
    const result = await res.json()
    mutate()
    return result
  }

  return {
    posts: data?.posts || [],
    isLoading,
    error,
    createPost,
    likePost,
    addComment,
    mutate,
  }
}
