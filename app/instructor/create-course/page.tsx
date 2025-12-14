"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase"
import { useAuth } from "@/contexts/auth-context"
import { AppShell } from "@/components/layout/app-shell"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Loader2, UploadCloud, Image as ImageIcon, ArrowLeft, DollarSign, BookOpen, Video, CheckCircle2, X } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import Link from "next/link"
import { Textarea } from "@/components/ui/textarea"
import { Progress } from "@/components/ui/progress"

export default function CreateCoursePage() {
  const { user } = useAuth()
  const router = useRouter()
  const { toast } = useToast()
  
  const [loading, setLoading] = useState(false)
  
  // Image State
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  // Video Upload State (Bunny.net Simulation)
  const [videoFile, setVideoFile] = useState<File | null>(null)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [isUploadingVideo, setIsUploadingVideo] = useState(false)
  const [videoUploadedUrl, setVideoUploadedUrl] = useState<string | null>(null)

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    price: "",
    discountPrice: "",
    level: "beginner",
    category: "Development",
  })

  // معالجة اختيار الصورة
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]
      setImageFile(file)
      setPreviewUrl(URL.createObjectURL(file))
    }
  }

  // معالجة اختيار الفيديو ورفعه تلقائياً
  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]
      setVideoFile(file)
      setIsUploadingVideo(true)
      setUploadProgress(0)

      // --- محاكاة عملية الرفع لـ Bunny.net ---
      // في الحقيقة هنا سنستخدم API مثل Tus أو Axios للرفع
      const totalSize = file.size
      let uploaded = 0
      
      const interval = setInterval(() => {
        uploaded += totalSize / 20 // محاكاة سرعة الرفع
        const progress = Math.min(Math.round((uploaded / totalSize) * 100), 100)
        setUploadProgress(progress)

        if (progress === 100) {
          clearInterval(interval)
          // بعد الانتهاء، نحصل على الرابط (وهمي للمحاكاة)
          // في الواقع Bunny.net سيعطيك ID للفيديو
          setVideoUploadedUrl("https://iframe.mediadelivery.net/embed/12345/67890") 
          setIsUploadingVideo(false)
          toast({ title: "Video Uploaded", description: "Video processed successfully on Bunny.net" })
        }
      }, 200)
    }
  }

  const removeVideo = () => {
    setVideoFile(null)
    setVideoUploadedUrl(null)
    setUploadProgress(0)
  }

  // إرسال البيانات النهائية
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return

    if (!formData.title || !formData.price || !formData.description) {
        toast({ variant: "destructive", title: "Missing Fields", description: "Please fill in all required fields." })
        return
    }

    setLoading(true)

    try {
      let thumbnailUrl = null

      // 1. رفع الصورة لـ Supabase
      if (imageFile) {
        const fileExt = imageFile.name.split('.').pop()
        const fileName = `${user.id}/${Date.now()}.${fileExt}`
        const { error: uploadError } = await supabase.storage.from('course-thumbnails').upload(fileName, imageFile)
        
        if (uploadError) throw uploadError
        
        const { data: { publicUrl } } = supabase.storage.from('course-thumbnails').getPublicUrl(fileName)
        thumbnailUrl = publicUrl
      }

      // 2. إدخال البيانات في الداتابيز
      // نستخدم رابط الفيديو الذي تم رفعه مسبقاً (videoUploadedUrl)
      const { error } = await supabase.from('courses').insert([{
          instructor_id: user.id,
          title: formData.title,
          description: formData.description,
          price: parseFloat(formData.price),
          discount_price: formData.discountPrice ? parseFloat(formData.discountPrice) : null,
          level: formData.level,
          category: formData.category,
          thumbnail_url: thumbnailUrl,
          intro_video_url: videoUploadedUrl, // الرابط القادم من Bunny.net
          status: 'published',
          total_students: 0,
          rating: 0
      }])

      if (error) throw error

      toast({ title: "Course Created! 🎉", description: "Your course is live." })
      router.push('/instructor/dashboard')

    } catch (error: any) {
      toast({ variant: "destructive", title: "Error", description: error.message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto p-6 space-y-6">
        <div className="flex items-center gap-4 mb-8">
            <Button variant="ghost" size="icon" asChild className="rounded-full">
                <Link href="/instructor/dashboard"><ArrowLeft className="h-5 w-5" /></Link>
            </Button>
            <div>
                <h1 className="text-2xl font-bold">Create New Course</h1>
                <p className="text-muted-foreground">Upload your content to our secure servers.</p>
            </div>
        </div>

        <form onSubmit={handleSubmit}>
            <div className="grid gap-6 md:grid-cols-3">
                <div className="md:col-span-2 space-y-6">
                    <Card>
                        <CardHeader><CardTitle>Details</CardTitle></CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <Label>Title *</Label>
                                <Input value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} placeholder="Course Title" />
                            </div>
                            <div className="space-y-2">
                                <Label>Description *</Label>
                                <Textarea value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} placeholder="Course Details" className="min-h-[120px]" />
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Course Media</CardTitle>
                            <CardDescription>We host your content securely on Bunny.net</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            {/* صورة الغلاف */}
                            <div className="space-y-2">
                                <Label>Thumbnail Image</Label>
                                <div className="border-2 border-dashed border-border rounded-xl p-4 flex flex-col items-center justify-center text-center cursor-pointer hover:bg-muted/50 transition-colors relative overflow-hidden group h-40">
                                    <input type="file" accept="image/*" className="absolute inset-0 opacity-0 cursor-pointer z-10" onChange={handleImageChange} />
                                    {previewUrl ? (
                                        <img src={previewUrl} alt="Preview" className="w-full h-full object-cover rounded-lg" />
                                    ) : (
                                        <div className="py-4">
                                            <ImageIcon className="h-8 w-8 text-primary mx-auto mb-2" />
                                            <p className="text-sm">Upload Thumbnail</p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* رفع الفيديو (الجديد) */}
                            <div className="space-y-2">
                                <Label>Intro Video</Label>
                                {!videoFile ? (
                                    <div className="border-2 border-dashed border-border rounded-xl p-8 flex flex-col items-center justify-center text-center cursor-pointer hover:bg-blue-50/50 transition-colors relative">
                                        <input type="file" accept="video/*" className="absolute inset-0 opacity-0 cursor-pointer z-10" onChange={handleVideoUpload} />
                                        <div className="h-12 w-12 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mb-3">
                                            <UploadCloud className="h-6 w-6" />
                                        </div>
                                        <p className="text-sm font-medium">Click to upload video</p>
                                        <p className="text-xs text-muted-foreground mt-1">MP4, WebM (Auto-transcoded by Bunny.net)</p>
                                    </div>
                                ) : (
                                    <div className="border rounded-xl p-4 bg-muted/20">
                                        <div className="flex items-center justify-between mb-2">
                                            <div className="flex items-center gap-3">
                                                <div className="h-10 w-10 rounded bg-blue-100 flex items-center justify-center">
                                                    <Video className="h-5 w-5 text-blue-600" />
                                                </div>
                                                <div>
                                                    <p className="text-sm font-medium truncate max-w-[200px]">{videoFile.name}</p>
                                                    <p className="text-xs text-muted-foreground">{(videoFile.size / (1024 * 1024)).toFixed(2)} MB</p>
                                                </div>
                                            </div>
                                            {!isUploadingVideo && (
                                                <Button variant="ghost" size="icon" onClick={removeVideo} className="h-8 w-8 text-muted-foreground hover:text-destructive">
                                                    <X className="h-4 w-4" />
                                                </Button>
                                            )}
                                        </div>
                                        
                                        {/* شريط التقدم */}
                                        <div className="space-y-1">
                                            <div className="flex justify-between text-xs">
                                                <span>{isUploadingVideo ? "Uploading to Bunny.net..." : "Upload Complete"}</span>
                                                <span>{uploadProgress}%</span>
                                            </div>
                                            <Progress value={uploadProgress} className="h-2" />
                                        </div>

                                        {!isUploadingVideo && (
                                            <div className="mt-3 flex items-center gap-2 text-xs text-green-600 bg-green-50 px-2 py-1 rounded w-fit">
                                                <CheckCircle2 className="h-3 w-3" />
                                                Video processed & ready
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <div className="space-y-6">
                    <Card>
                        <CardHeader><CardTitle>Settings</CardTitle></CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <Label>Category</Label>
                                <Select value={formData.category} onValueChange={val => setFormData({...formData, category: val})}>
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="Development">Development</SelectItem>
                                        <SelectItem value="Design">Design</SelectItem>
                                        <SelectItem value="Business">Business</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label>Level</Label>
                                <Select value={formData.level} onValueChange={val => setFormData({...formData, level: val})}>
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="beginner">Beginner</SelectItem>
                                        <SelectItem value="intermediate">Intermediate</SelectItem>
                                        <SelectItem value="advanced">Advanced</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader><CardTitle>Pricing</CardTitle></CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <Label>Price ($)</Label>
                                <Input type="number" placeholder="0.00" value={formData.price} onChange={e => setFormData({...formData, price: e.target.value})} />
                            </div>
                            <div className="space-y-2">
                                <Label>Discount ($)</Label>
                                <Input type="number" placeholder="Optional" value={formData.discountPrice} onChange={e => setFormData({...formData, discountPrice: e.target.value})} />
                            </div>
                        </CardContent>
                    </Card>

                    <Button type="submit" className="w-full" size="lg" disabled={loading || isUploadingVideo}>
                        {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Publishing...</> : <><BookOpen className="mr-2 h-4 w-4" /> Publish Course</>}
                    </Button>
                </div>
            </div>
        </form>
      </div>
    </AppShell>
  )
}