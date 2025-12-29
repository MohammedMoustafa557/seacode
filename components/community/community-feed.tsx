"use client";

import { useEffect, useState, useCallback } from "react"; // ✅ أضفنا useCallback
import { CreatePostBox } from "./create-post-box";
import { PostCard } from "./post-card";
import { getFeedPosts } from "@/actions/community";
import { createClient } from "@/utils/supabase/client";
import { Loader2 } from "lucide-react";

export function CommunityFeed() {
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);

  // ✅ 1. فصلنا عملية جلب البيانات في دالة مستقلة
  const fetchPosts = useCallback(async () => {
    try {
      // لا نجعلها Loading كاملة عشان الصفحة متعملش ومضة بيضاء، ممكن نكتفي بتحديث القائمة
      const feedData = await getFeedPosts();
      setPosts(feedData || []);
    } catch (error) {
      console.error("Failed to fetch posts", error);
    }
  }, []);

  // ✅ 2. الـ useEffect يستدعي الدالة دي أول مرة
  useEffect(() => {
    async function init() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);

      await fetchPosts(); // استدعاء الدالة
      setLoading(false);
    }
    init();
  }, [fetchPosts]);

  if (loading) {
    return (
        <div className="flex justify-center py-10">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
    );
  }

  return (
      <div className="space-y-6 max-w-3xl mx-auto">
        {/* ✅ 3. تمرير الدالة لـ CreatePostBox
          بمجرد ما البوست يترفع، الصندوق هينادي على الدالة دي، فالصفحة تحدث نفسها
      */}
        <CreatePostBox user={user} onPostCreated={fetchPosts} />

        <div className="space-y-4">
          {posts.length > 0 ? (
              posts.map((post) => (
                  <PostCard key={post.id} post={post} currentUserId={user?.id} />
              ))
          ) : (
              <div className="text-center py-10 text-muted-foreground">
                No posts yet. Be the first to share something! 🚀
              </div>
          )}
        </div>
      </div>
  );
}