import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Github, ExternalLink } from "lucide-react"
import { AddProjectDialog } from "./add-project-dialog" // 👈 تمت إضافته هنا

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

export function ProjectGallery({ projects }: { projects: Project[] }) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Projects</CardTitle>

          {/* 👇 استبدال زر الإضافة العادي بدايالوج الإضافة */}
          <AddProjectDialog />
        </div>
      </CardHeader>

      <CardContent>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <div
              key={project.id}
              className="group overflow-hidden rounded-lg border border-border bg-card transition-all hover:border-primary/50 hover:shadow-lg"
            >
              <div className="relative aspect-video overflow-hidden">
                <img
                  src={project.image_url || "/placeholder.svg"}
                  alt={project.title}
                  className="h-full w-full object-cover transition-transform group-hover:scale-105"
                />
                {project.is_featured && (
                  <Badge className="absolute left-2 top-2 bg-primary">
                    Featured
                  </Badge>
                )}
              </div>

              <div className="p-4">
                <h3 className="font-semibold text-foreground">{project.title}</h3>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                  {project.description}
                </p>

                <div className="mt-3 flex flex-wrap gap-1">
                  {project.tags &&
                    project.tags.map((tag) => (
                      <Badge key={tag} variant="secondary" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                </div>

                <div className="mt-4 flex gap-2">
                  {project.github_url && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 bg-transparent"
                      asChild
                    >
                      <a
                        href={project.github_url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Github className="mr-1 h-4 w-4" /> Code
                      </a>
                    </Button>
                  )}

                  {project.demo_url && (
                    <Button size="sm" className="flex-1" asChild>
                      <a
                        href={project.demo_url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <ExternalLink className="mr-1 h-4 w-4" /> Demo
                      </a>
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
