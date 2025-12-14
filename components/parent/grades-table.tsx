import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

const grades = [
  {
    id: 1,
    assignment: "HTML Basics Quiz",
    course: "Web Fundamentals",
    type: "Quiz",
    score: 95,
    maxScore: 100,
    date: "Nov 15, 2025",
    status: "graded",
  },
  {
    id: 2,
    assignment: "CSS Layout Project",
    course: "Web Fundamentals",
    type: "Project",
    score: 88,
    maxScore: 100,
    date: "Nov 20, 2025",
    status: "graded",
  },
  {
    id: 3,
    assignment: "JavaScript Variables Quiz",
    course: "JavaScript Fundamentals",
    type: "Quiz",
    score: 92,
    maxScore: 100,
    date: "Nov 28, 2025",
    status: "graded",
  },
  {
    id: 4,
    assignment: "DOM Manipulation Exercise",
    course: "JavaScript Fundamentals",
    type: "Assignment",
    score: null,
    maxScore: 100,
    date: "Dec 5, 2025",
    status: "pending",
  },
  {
    id: 5,
    assignment: "Async JavaScript Quiz",
    course: "JavaScript Fundamentals",
    type: "Quiz",
    score: null,
    maxScore: 100,
    date: "Dec 10, 2025",
    status: "upcoming",
  },
]

export function GradesTable() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Quizzes & Assignments</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Assignment</TableHead>
              <TableHead>Course</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Score</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {grades.map((grade) => (
              <TableRow key={grade.id}>
                <TableCell className="font-medium">{grade.assignment}</TableCell>
                <TableCell className="text-muted-foreground">{grade.course}</TableCell>
                <TableCell>
                  <Badge variant="outline">{grade.type}</Badge>
                </TableCell>
                <TableCell>
                  {grade.score !== null ? (
                    <span
                      className={
                        grade.score >= 90 ? "text-green-500" : grade.score >= 70 ? "text-yellow-500" : "text-red-500"
                      }
                    >
                      {grade.score}/{grade.maxScore}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TableCell>
                <TableCell className="text-muted-foreground">{grade.date}</TableCell>
                <TableCell>
                  <Badge
                    variant={
                      grade.status === "graded" ? "default" : grade.status === "pending" ? "secondary" : "outline"
                    }
                  >
                    {grade.status === "graded" ? "Graded" : grade.status === "pending" ? "Pending Review" : "Upcoming"}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
