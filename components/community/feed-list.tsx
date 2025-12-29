"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { PostCard } from "@/components/community/post-card";
import { CreatePostBox } from "@/components/community/create-post-box";

export function FeedList({ initialPosts, user }: { initialPosts: any[], user: any }) {
    const [posts, setPosts] = useState<any[]>(initialPosts);
    const supabase = createClient();

    // ✅ تحسين استخراج الاسم (المنطق الجديد):
    // 1. الاسم الكامل من البيانات
    // 2. أو الاسم العادي
    // 3. أو (المهم جداً) الجزء الأول من الإيميل (مثلاً ahmed من ahmed@gmail.com)
    // 4. لو كل ده مش موجود، يكتب Guest
    const userName =
        user?.user_metadata?.full_name ||
        user?.user_metadata?.name ||
        user?.email?.split("@")[0] ||
        "Guest";

    const userAvatar = user?.user_metadata?.avatar_url || user?.avatar_url;

    // دالة لإضافة البوست الجديد يدوياً
    const handlePostCreated = async () => {
        // مش محتاجين نعمل حاجة هنا، الـ Realtime هيقوم بالواجب
    };

    useEffect(() => {
        // تحديث القائمة بالبيانات الأولية عند التحميل
        setPosts(initialPosts);

        // 🔬 تشغيل الرادار (Realtime Subscription)
        const channel = supabase
            .channel('realtime-posts')
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'community_posts'
                },
                async (payload) => {
                    // 1. وصل بوست جديد
                    console.log("🔥 New Post Detected!", payload);

                    // 2. لازم نجيب بيانات الكاتب (الاسم والصورة) واللايكات بسرعة
                    const { data: newPostData } = await supabase
                        .from("community_posts")
                        .select(`
                            *,
                            profiles:user_id ( full_name, avatar_url, role ),
                            likes:community_likes ( count ),
                            comments:community_comments ( count ),
                            user_likes:community_likes ( user_id )
                        `)
                        .eq("id", payload.new.id)
                        .single();

                    if (newPostData) {
                        // 3. نظبط شكل البيانات عشان يتوافق مع PostCard
                        const formattedPost = {
                            ...newPostData,
                            likesCount: newPostData.likes?.[0]?.count || 0,
                            commentsCount: newPostData.comments?.[0]?.count || 0,
                            isLiked: false
                        };

                        // 4. ضيفه في أول القائمة
                        setPosts((prevPosts) => {
                            if (prevPosts.some(p => p.id === formattedPost.id)) return prevPosts;
                            return [formattedPost, ...prevPosts];
                        });
                    }
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [initialPosts, supabase]);

    return (
        <div className="space-y-6">
            <CreatePostBox user={user} onPostCreated={handlePostCreated} />

            <div className="space-y-6">
                {posts.map((post) => (
                    <PostCard
                        key={post.id}
                        post={post}
                        currentUserId={user?.id}
                        currentUserAvatar={userAvatar}
                        currentUserName={userName} // ✅ تمرير الاسم المحسن
                    />
                ))}
            </div>
        </div>
    );
}