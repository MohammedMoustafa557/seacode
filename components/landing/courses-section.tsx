import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { Clock, Users, Star, ArrowRight, Percent } from "lucide-react"

const courses = [
  {
    id: "html-css",
    title: "HTML & CSS Fundamentals",
    description: "Build beautiful, responsive websites from scratch. Learn semantic HTML and modern CSS.",
    image: "/html-code-editor-dark-theme.jpg",
    level: "Beginner",
    duration: "4 weeks",
    students: 3420,
    rating: 4.9,
    price: 49,
    originalPrice: 99,
    discount: 50,
    tags: ["HTML5", "CSS3", "Flexbox", "Grid"],
  },
  {
    id: "javascript",
    title: "JavaScript Mastery",
    description: "Master modern JavaScript from fundamentals to advanced concepts like async/await and ES6+.",
    image: "/javascript-code-dark-theme.jpg",
    level: "Intermediate",
    duration: "8 weeks",
    students: 2850,
    rating: 4.8,
    price: 79,
    originalPrice: 149,
    discount: 47,
    tags: ["ES6+", "DOM", "APIs", "Async"],
    featured: true,
  },
  {
    id: "react",
    title: "React Development",
    description: "Build modern web applications with React. Learn hooks, state management, and best practices.",
    image: "/react-component-code-dark-theme.jpg",
    level: "Intermediate",
    duration: "10 weeks",
    students: 2150,
    rating: 4.9,
    price: 99,
    originalPrice: 199,
    discount: 50,
    tags: ["React", "Hooks", "Redux", "Next.js"],
  },
  {
    id: "clean-code",
    title: "Clean Code Principles",
    description: "Write maintainable, readable code. Learn industry best practices and design patterns.",
    image: "/clean-code-principles-dark-theme.jpg",
    level: "Advanced",
    duration: "6 weeks",
    students: 1890,
    rating: 4.9,
    price: 69,
    originalPrice: 129,
    discount: 46,
    tags: ["SOLID", "Patterns", "Testing", "Refactoring"],
  },
]

export function CoursesSection() {
  return (
    <section id="courses" className="py-20 sm:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <div>
            <h2 className="text-base font-semibold text-primary">Popular Courses</h2>
            <p className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Start Your Learning Journey
            </p>
          </div>
          <Button variant="outline" asChild>
            <Link href="/courses">
              View All Courses
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>

        {/* Special Offer Banner */}
        <div className="mt-8 rounded-xl border border-primary/30 bg-primary/5 p-4 sm:p-6">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/20">
                <Percent className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="font-semibold text-foreground">New Year Special Offer!</p>
                <p className="text-sm text-muted-foreground">Up to 50% off on all courses. Limited time only.</p>
              </div>
            </div>
            <Badge variant="default" className="text-sm">
              Ends in 3 days
            </Badge>
          </div>
        </div>

        {/* Courses Grid */}
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {courses.map((course) => (
            <Card
              key={course.id}
              className={`group overflow-hidden transition-all hover:shadow-xl ${course.featured ? "ring-2 ring-primary" : ""}`}
            >
              <div className="relative aspect-video overflow-hidden">
                <Image
                  src={course.image || "/placeholder.svg"}
                  alt={course.title}
                  fill
                  className="object-cover transition-transform group-hover:scale-105"
                />
                {course.featured && <Badge className="absolute left-3 top-3">Most Popular</Badge>}
                {course.discount > 0 && (
                  <Badge variant="destructive" className="absolute right-3 top-3">
                    {course.discount}% OFF
                  </Badge>
                )}
              </div>
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">{course.level}</Badge>
                  <div className="flex items-center gap-1 text-sm text-muted-foreground">
                    <Star className="h-3.5 w-3.5 fill-yellow-500 text-yellow-500" />
                    {course.rating}
                  </div>
                </div>
                <h3 className="mt-3 line-clamp-1 font-semibold text-foreground">{course.title}</h3>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{course.description}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {course.tags.slice(0, 3).map((tag) => (
                    <span key={tag} className="rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                      {tag}
                    </span>
                  ))}
                </div>
                <div className="mt-4 flex items-center gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Clock className="h-4 w-4" />
                    {course.duration}
                  </div>
                  <div className="flex items-center gap-1">
                    <Users className="h-4 w-4" />
                    {course.students.toLocaleString()}
                  </div>
                </div>
              </CardContent>
              <CardFooter className="flex items-center justify-between border-t p-4">
                <div className="flex items-baseline gap-2">
                  <span className="text-xl font-bold text-foreground">${course.price}</span>
                  <span className="text-sm text-muted-foreground line-through">${course.originalPrice}</span>
                </div>
                <Button size="sm" asChild>
                  <Link href={`/courses/${course.id}`}>Enroll</Link>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}
