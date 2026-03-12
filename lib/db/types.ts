// Database entity types for Sea Code Academy

export type UserRole = "student" | "instructor" | "parent" | "admin"
export type CourseStatus = "draft" | "published" | "archived"
export type EnrollmentStatus = "active" | "completed" | "dropped"
export type SubmissionStatus = "pending" | "graded" | "resubmit"
export type SessionType = "live" | "recorded" | "workshop"

export interface User {
  id: string
  email: string
  password: string // In production, this would be hashed
  name: string
  role: UserRole
  avatar?: string
  bio?: string
  createdAt: string
  updatedAt: string
  // Student fields
  level?: string
  xp?: number
  streak?: number
  lastActiveDate?: string
  // Instructor fields
  specialty?: string
  rating?: number
  totalStudents?: number
  // Parent fields
  linkedStudentIds?: string[]
}

export interface Course {
  id: string
  title: string
  description: string
  thumbnail: string
  instructorId: string
  instructorName: string
  status: CourseStatus
  price: number
  discountPrice?: number
  duration: string
  level: "Beginner" | "Intermediate" | "Advanced"
  category: string
  tags: string[]
  totalLessons: number
  totalStudents: number
  rating: number
  reviewCount: number
  createdAt: string
  updatedAt: string
}

export interface Module {
  id: string
  courseId: string
  title: string
  description: string
  order: number
  lessons: Lesson[]
}

export interface Lesson {
  id: string
  moduleId: string
  title: string
  type: "video" | "quiz" | "assignment" | "live"
  duration: string
  videoUrl?: string
  content?: string
  order: number
}

export interface Enrollment {
  id: string
  userId: string
  courseId: string
  status: EnrollmentStatus
  progress: number
  currentLessonId?: string
  completedLessons: string[]
  startedAt: string
  completedAt?: string
  grade?: number
}

export interface Submission {
  id: string
  lessonId: string
  lessonTitle: string
  userId: string
  userName: string
  courseId: string
  courseName: string
  code: string
  status: SubmissionStatus
  grade?: number
  feedback?: string
  aiGrade?: number
  aiFeedback?: string
  submittedAt: string
  gradedAt?: string
  gradedBy?: string
}

export interface Event {
  id: string
  instructor_id: string
  title: string
  description: string
  cover_image: string
  scheduled_at: string
  level: "Beginner" | "Intermediate" | "Advanced"
  max_attendees: number
  status: "upcoming" | "live" | "completed"
  livekit_room_id?: string | null
  created_at: string

  // Joined fields
  instructor?: {
    id: string
    full_name: string
    avatar_url?: string
  }
  _count?: {
    registrations: number
  }
}

export interface EventRegistration {
  id: string
  event_id: string
  user_id?: string | null
  guest_name: string
  guest_email: string
  guest_phone?: string | null
  attended: boolean
  created_at: string
}

export interface LiveSession {
  id: string
  courseId: string
  courseName: string
  instructorId: string
  instructorName: string
  title: string
  description: string
  scheduledAt: string
  duration: number // in minutes
  type: SessionType
  attendees: string[]
  maxAttendees: number
  streamUrl?: string
  recordingUrl?: string
}

export interface Badge {
  id: string
  name: string
  description: string
  icon: string
  category: "achievement" | "skill" | "streak" | "community"
  requirement: string
  xpReward: number
}

export interface UserBadge {
  id: string
  userId: string
  badgeId: string
  earnedAt: string
}

export interface Project {
  id: string
  userId: string
  title: string
  description: string
  thumbnail: string
  githubUrl?: string
  demoUrl?: string
  techStack: string[]
  createdAt: string
}

export interface Post {
  id: string
  userId: string
  userName: string
  userAvatar?: string
  userRole: UserRole
  content: string
  codeSnippet?: string
  codeLanguage?: string
  likes: string[] // user IDs
  comments: Comment[]
  createdAt: string
}

export interface Comment {
  id: string
  userId: string
  userName: string
  content: string
  createdAt: string
}

export interface Notification {
  id: string
  userId: string
  type: "info" | "success" | "warning" | "error"
  title: string
  message: string
  read: boolean
  link?: string
  createdAt: string
}

export interface Feedback {
  id: string
  studentId: string
  studentName: string
  instructorId: string
  instructorName: string
  courseId: string
  courseName: string
  type: "progress" | "assignment" | "behavior" | "achievement"
  content: string
  rating?: number
  createdAt: string
}

export interface StudyCircle {
  id: string
  name: string
  location: {
    lat: number
    lng: number
    address: string
    city: string
  }
  organizer: string
  members: string[]
  maxMembers: number
  nextMeetup?: string
  description: string
}

export interface AttendanceRecord {
  id: string
  userId: string
  sessionId: string
  sessionType: "live" | "meetup"
  attendedAt: string
  duration: number // minutes
}

export interface Analytics {
  totalUsers: number
  totalStudents: number
  totalInstructors: number
  totalParents: number
  totalCourses: number
  totalEnrollments: number
  totalRevenue: number
  monthlyRevenue: { month: string; revenue: number }[]
  enrollmentsByMonth: { month: string; count: number }[]
  courseCompletionRate: number
  averageRating: number
}
