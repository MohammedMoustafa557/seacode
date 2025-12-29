"use server";

import { createClient } from "@/utils/supabase/server";
import { revalidatePath } from "next/cache";

// ✅ دالة مساعدة لإنشاء إشعار (للجدول الجديد community_notifications)
async function createNotification(supabase: any, recipientId: string, resourceId: string, type: 'like' | 'comment') {
    const { data: { user } } = await supabase.auth.getUser();
    // نتأكد إننا مش بنبعت إشعار لنفسنا
    if (!user || user.id === recipientId) return;

    await supabase.from("community_notifications").insert({
        recipient_id: recipientId,
        actor_id: user.id,
        resource_id: resourceId,
        type: type
    });
}

// 1. جلب المنشورات (Get Posts)
export async function getFeedPosts() {
    const supabase = await createClient();

    // نجيب اليوزر الحالي عشان نعرف هو عمل لايك ولا لأ
    const { data: { user } } = await supabase.auth.getUser();
    const currentUserId = user?.id;

    const { data, error } = await supabase
        .from("community_posts")
        .select(`
            *,
            profiles:user_id ( full_name, avatar_url, role ),
            likes:community_likes ( count ),
            comments:community_comments ( count ),
            user_likes:community_likes ( user_id )
        `)
        .order("created_at", { ascending: false });

    if (error) {
        console.error("❌ Error fetching posts:", error);
        return [];
    }

    return data.map((post: any) => ({
        ...post,
        likesCount: post.likes?.[0]?.count || 0,
        commentsCount: post.comments?.[0]?.count || 0,
        isLiked: currentUserId ? post.user_likes?.some((like: any) => like.user_id === currentUserId) : false
    }));
}

// 2. إنشاء منشور جديد (Create Post) - مع رفع الصور
export async function createPost(formData: FormData) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return { error: "Unauthorized" };

    const content = formData.get("content") as string;
    let mediaUrl = formData.get("mediaUrl") as string;
    const mediaType = formData.get("mediaType") as "image" | "video" | "none";
    const codeSnippet = formData.get("codeSnippet") as string;
    const codeLanguage = formData.get("codeLanguage") as string;
    const imageFile = formData.get("imageFile") as File;

    // ✅ منطق رفع الصورة لـ Supabase Storage
    if (mediaType === "image" && imageFile && imageFile.size > 0) {
        const fileExt = imageFile.name.split('.').pop();
        const fileName = `${user.id}-${Date.now()}.${fileExt}`;

        const { error: uploadError } = await supabase
            .storage
            .from('community_media')
            .upload(fileName, imageFile);

        if (uploadError) {
            console.error("Upload Error:", uploadError);
            return { error: "Failed to upload image" };
        }

        const { data: { publicUrl } } = supabase
            .storage
            .from('community_media')
            .getPublicUrl(fileName);

        mediaUrl = publicUrl;
    }

    const { error } = await supabase.from("community_posts").insert({
        user_id: user.id,
        content,
        media_url: mediaUrl,
        media_type: mediaType,
        code_snippet: codeSnippet,
        code_language: codeLanguage,
    });

    if (error) {
        console.error("❌ Error creating post:", error);
        return { error: error.message };
    }

    revalidatePath("/community");
    return { success: true };
}

// 3. التفاعل (Like/Unlike) - ✅ تم التحديث لإرسال إشعار
export async function toggleLike(postId: string) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // نجيب صاحب البوست عشان نبعتله إشعار
    const { data: post } = await supabase.from("community_posts").select("user_id").eq("id", postId).single();

    const { data: existingLike } = await supabase
        .from("community_likes")
        .select("id")
        .eq("post_id", postId)
        .eq("user_id", user.id)
        .single();

    if (existingLike) {
        // حذف اللايك
        await supabase.from("community_likes").delete().eq("id", existingLike.id);
    } else {
        // إضافة لايك
        await supabase.from("community_likes").insert({ post_id: postId, user_id: user.id });

        // 🔔 إرسال إشعار
        if (post) {
            await createNotification(supabase, post.user_id, postId, 'like');
        }
    }

    revalidatePath("/community");
}

// 4. إضافة تعليق (Add Comment) - ✅ جديد
export async function addComment(postId: string, content: string) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase.from("community_comments").insert({
        post_id: postId,
        user_id: user.id,
        content: content
    });

    if (error) return { error: error.message };

    // 🔔 إرسال إشعار لصاحب البوست
    const { data: post } = await supabase.from("community_posts").select("user_id").eq("id", postId).single();
    if (post) {
        await createNotification(supabase, post.user_id, postId, 'comment');
    }

    revalidatePath("/community");
    return { success: true };
}

// 5. جلب التعليقات (Get Comments) - ✅ جديد
export async function getComments(postId: string) {
    const supabase = await createClient();
    const { data, error } = await supabase
        .from("community_comments")
        .select(`
            *,
            profiles:user_id ( full_name, avatar_url )
        `)
        .eq("post_id", postId)
        .order("created_at", { ascending: true });

    if (error) {
        console.error("❌ Error fetching comments:", error);
        return [];
    }
    return data || [];
}