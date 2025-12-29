"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Github, ExternalLink, ImageOff } from "lucide-react" // 1. استيراد أيقونة للصورة المكسورة
import { AddProjectDialog } from "./add-project-dialog"
import { EditProjectDialog, DeleteProjectAlert } from "./project-actions"
import { useState } from "react" // 2. نحتاج useState

interface Project {
  id: string
  title: string
  description: string
  image_url: string
  tags: string[] | null
  github_url: string
  demo_url: string
  is_featured: boolean
}

// 3. قمنا بفصل الكارد في مكون منفصل للتحكم في حالة الصورة لكل مشروع
function ProjectCard({ project, isOwner }: { project: Project, isOwner?: boolean }) {
  const [imgSrc, setImgSrc] = useState(project.image_url || "/placeholder.svg");
  const [imgError, setImgError] = useState(false);

  return (
      <div className="group relative flex flex-col overflow-hidden rounded-xl border bg-card transition-all hover:border-primary/50 hover:shadow-xl">

        <div className="relative aspect-video w-full overflow-hidden bg-muted flex items-center justify-center">
          {/* عرض الصورة أو أيقونة الخطأ */}
          {!imgError ? (
              <img
                  src={imgSrc}
                  alt={project.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  onError={() => {
                    // 4. السحر هنا: لو الصورة باظت، بنشغل حالة الخطأ
                    setImgSrc("/placeholder.svg"); // صورة بديلة
                    setImgError(true); // أو نعرض أيقونة
                  }}
              />
          ) : (
              <div className="flex flex-col items-center justify-center text-muted-foreground bg-secondary/50 w-full h-full">
                <ImageOff className="h-10 w-10 opacity-50 mb-2" />
                <span className="text-xs">No Image</span>
              </div>
          )}

          {project.is_featured && (
              <Badge className="absolute left-2 top-2 z-10 bg-yellow-500 hover:bg-yellow-600 text-white border-none shadow-sm">
                Featured
              </Badge>
          )}

          {isOwner && (
              <div className="absolute top-2 right-2 z-20 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                <div className="bg-background/90 backdrop-blur rounded-md p-1 shadow-sm border flex gap-1">
                  <EditProjectDialog project={project} />
                  <DeleteProjectAlert projectId={project.id} />
                </div>
              </div>
          )}
        </div>

        <div className="flex flex-1 flex-col p-5">
          <h3 className="font-bold text-lg text-foreground mb-2 line-clamp-1">{project.title}</h3>
          <p className="line-clamp-2 text-sm text-muted-foreground mb-4 flex-1">
            {project.description}
          </p>

          <div className="mb-4 flex flex-wrap gap-1.5">
            {project.tags &&
                project.tags.map((tag) => (
                    <Badge key={tag} variant="secondary" className="text-[10px] px-2 py-0.5">
                      {tag}
                    </Badge>
                ))}
          </div>

          <div className="flex gap-3 mt-auto">
            {project.github_url && (
                <Button variant="outline" size="sm" className="flex-1 gap-2" asChild>
                  <a href={project.github_url} target="_blank" rel="noopener noreferrer">
                    <Github className="h-4 w-4" /> Code
                  </a>
                </Button>
            )}

            {project.demo_url && (
                <Button size="sm" className="flex-1 gap-2" asChild>
                  <a href={project.demo_url} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-4 w-4" /> Demo
                  </a>
                </Button>
            )}
          </div>
        </div>
      </div>
  )
}

// المكون الرئيسي أصبح أنظف الآن
export function ProjectGallery({ projects, isOwner }: { projects: Project[], isOwner?: boolean }) {
  return (
      <Card className="border-none shadow-none bg-transparent">
        <CardHeader className="px-0 pt-0">
          <div className="flex items-center justify-between mb-4">
            <CardTitle className="text-2xl font-bold">Projects</CardTitle>
            {isOwner && <AddProjectDialog />}
          </div>
        </CardHeader>

        <CardContent className="px-0">
          {projects.length === 0 ? (
              <div className="text-center p-12 border-2 border-dashed rounded-lg text-muted-foreground">
                <p>No projects added yet.</p>
              </div>
          ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {projects.map((project) => (
                    <ProjectCard key={project.id} project={project} isOwner={isOwner} />
                ))}
              </div>
          )}
        </CardContent>
      </Card>
  )
}