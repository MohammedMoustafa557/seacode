"use client"

import type {
  User,
  Course,
  Module,
  Enrollment,
  Submission,
  LiveSession,
  Badge,
  UserBadge,
  Project,
  Post,
  Notification,
  Feedback,
  StudyCircle,
  Analytics,
} from "./types"
import {
  seedUsers,
  seedCourses,
  seedModules,
  seedEnrollments,
  seedSubmissions,
  seedLiveSessions,
  seedBadges,
  seedUserBadges,
  seedProjects,
  seedPosts,
  seedNotifications,
  seedFeedback,
  seedStudyCircles,
} from "./seed-data"

const DB_KEY = "seacode_db"

interface Database {
  users: User[]
  courses: Course[]
  modules: Module[]
  enrollments: Enrollment[]
  submissions: Submission[]
  liveSessions: LiveSession[]
  badges: Badge[]
  userBadges: UserBadge[]
  projects: Project[]
  posts: Post[]
  notifications: Notification[]
  feedback: Feedback[]
  studyCircles: StudyCircle[]
  initialized: boolean
}

const initialDB: Database = {
  users: seedUsers,
  courses: seedCourses,
  modules: seedModules,
  enrollments: seedEnrollments,
  submissions: seedSubmissions,
  liveSessions: seedLiveSessions,
  badges: seedBadges,
  userBadges: seedUserBadges,
  projects: seedProjects,
  posts: seedPosts,
  notifications: seedNotifications,
  feedback: seedFeedback,
  studyCircles: seedStudyCircles,
  initialized: true,
}

class LocalDatabase {
  private db: Database

  constructor() {
    this.db = this.loadDB()
  }

  private loadDB(): Database {
    if (typeof window === "undefined") {
      return initialDB
    }

    const stored = localStorage.getItem(DB_KEY)
    if (stored) {
      try {
        const parsed = JSON.parse(stored)
        if (parsed.initialized) {
          return parsed
        }
      } catch {
        console.error("Failed to parse database")
      }
    }

    // Initialize with seed data
    localStorage.setItem(DB_KEY, JSON.stringify(initialDB))
    return initialDB
  }

  private saveDB(): void {
    if (typeof window !== "undefined") {
      localStorage.setItem(DB_KEY, JSON.stringify(this.db))
    }
  }

  // Reset database to initial state
  reset(): void {
    this.db = { ...initialDB }
    this.saveDB()
  }

  // ========== USERS ==========
  getUsers(): User[] {
    return this.db.users
  }

  getUserById(id: string): User | undefined {
    return this.db.users.find((u) => u.id === id)
  }

  getUserByEmail(email: string): User | undefined {
    return this.db.users.find((u) => u.email.toLowerCase() === email.toLowerCase())
  }

  getUsersByRole(role: string): User[] {
    return this.db.users.filter((u) => u.role === role)
  }

  createUser(user: Omit<User, "id" | "createdAt" | "updatedAt">): User {
    const newUser: User = {
      ...user,
      id: `user-${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    this.db.users.push(newUser)
    this.saveDB()
    return newUser
  }

  updateUser(id: string, updates: Partial<User>): User | undefined {
    const index = this.db.users.findIndex((u) => u.id === id)
    if (index === -1) return undefined

    this.db.users[index] = {
      ...this.db.users[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    }
    this.saveDB()
    return this.db.users[index]
  }

  deleteUser(id: string): boolean {
    const index = this.db.users.findIndex((u) => u.id === id)
    if (index === -1) return false

    this.db.users.splice(index, 1)
    this.saveDB()
    return true
  }

  // ========== COURSES ==========
  getCourses(): Course[] {
    return this.db.courses
  }

  getCourseById(id: string): Course | undefined {
    return this.db.courses.find((c) => c.id === id)
  }

  getCoursesByInstructor(instructorId: string): Course[] {
    return this.db.courses.filter((c) => c.instructorId === instructorId)
  }

  getCoursesByStatus(status: string): Course[] {
    return this.db.courses.filter((c) => c.status === status)
  }

  createCourse(course: Omit<Course, "id" | "createdAt" | "updatedAt">): Course {
    const newCourse: Course = {
      ...course,
      id: `course-${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    this.db.courses.push(newCourse)
    this.saveDB()
    return newCourse
  }

  updateCourse(id: string, updates: Partial<Course>): Course | undefined {
    const index = this.db.courses.findIndex((c) => c.id === id)
    if (index === -1) return undefined

    this.db.courses[index] = {
      ...this.db.courses[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    }
    this.saveDB()
    return this.db.courses[index]
  }

  deleteCourse(id: string): boolean {
    const index = this.db.courses.findIndex((c) => c.id === id)
    if (index === -1) return false

    this.db.courses.splice(index, 1)
    this.saveDB()
    return true
  }

  // ========== MODULES ==========
  getModules(): Module[] {
    return this.db.modules
  }

  getModulesByCourse(courseId: string): Module[] {
    return this.db.modules.filter((m) => m.courseId === courseId).sort((a, b) => a.order - b.order)
  }

  createModule(module: Omit<Module, "id">): Module {
    const newModule: Module = {
      ...module,
      id: `module-${Date.now()}`,
    }
    this.db.modules.push(newModule)
    this.saveDB()
    return newModule
  }

  updateModule(id: string, updates: Partial<Module>): Module | undefined {
    const index = this.db.modules.findIndex((m) => m.id === id)
    if (index === -1) return undefined

    this.db.modules[index] = { ...this.db.modules[index], ...updates }
    this.saveDB()
    return this.db.modules[index]
  }

  // ========== ENROLLMENTS ==========
  getEnrollments(): Enrollment[] {
    return this.db.enrollments
  }

  getEnrollmentsByUser(userId: string): Enrollment[] {
    return this.db.enrollments.filter((e) => e.userId === userId)
  }

  getEnrollmentsByCourse(courseId: string): Enrollment[] {
    return this.db.enrollments.filter((e) => e.courseId === courseId)
  }

  getEnrollment(userId: string, courseId: string): Enrollment | undefined {
    return this.db.enrollments.find((e) => e.userId === userId && e.courseId === courseId)
  }

  createEnrollment(enrollment: Omit<Enrollment, "id" | "startedAt">): Enrollment {
    const newEnrollment: Enrollment = {
      ...enrollment,
      id: `enroll-${Date.now()}`,
      startedAt: new Date().toISOString(),
    }
    this.db.enrollments.push(newEnrollment)

    // Update course student count
    const course = this.getCourseById(enrollment.courseId)
    if (course) {
      this.updateCourse(course.id, { totalStudents: course.totalStudents + 1 })
    }

    this.saveDB()
    return newEnrollment
  }

  updateEnrollment(id: string, updates: Partial<Enrollment>): Enrollment | undefined {
    const index = this.db.enrollments.findIndex((e) => e.id === id)
    if (index === -1) return undefined

    this.db.enrollments[index] = { ...this.db.enrollments[index], ...updates }
    this.saveDB()
    return this.db.enrollments[index]
  }

  // ========== SUBMISSIONS ==========
  getSubmissions(): Submission[] {
    return this.db.submissions
  }

  getSubmissionsByUser(userId: string): Submission[] {
    return this.db.submissions.filter((s) => s.userId === userId)
  }

  getSubmissionsByCourse(courseId: string): Submission[] {
    return this.db.submissions.filter((s) => s.courseId === courseId)
  }

  getSubmissionsByStatus(status: string): Submission[] {
    return this.db.submissions.filter((s) => s.status === status)
  }

  getPendingSubmissionsForInstructor(instructorId: string): Submission[] {
    const instructorCourses = this.getCoursesByInstructor(instructorId).map((c) => c.id)
    return this.db.submissions.filter((s) => instructorCourses.includes(s.courseId) && s.status === "pending")
  }

  createSubmission(submission: Omit<Submission, "id" | "submittedAt">): Submission {
    const newSubmission: Submission = {
      ...submission,
      id: `sub-${Date.now()}`,
      submittedAt: new Date().toISOString(),
    }
    this.db.submissions.push(newSubmission)
    this.saveDB()
    return newSubmission
  }

  updateSubmission(id: string, updates: Partial<Submission>): Submission | undefined {
    const index = this.db.submissions.findIndex((s) => s.id === id)
    if (index === -1) return undefined

    this.db.submissions[index] = { ...this.db.submissions[index], ...updates }
    this.saveDB()
    return this.db.submissions[index]
  }

  // ========== LIVE SESSIONS ==========
  getLiveSessions(): LiveSession[] {
    return this.db.liveSessions
  }

  getUpcomingSessions(): LiveSession[] {
    const now = new Date().toISOString()
    return this.db.liveSessions
      .filter((s) => s.scheduledAt > now)
      .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
  }

  getSessionsByInstructor(instructorId: string): LiveSession[] {
    return this.db.liveSessions.filter((s) => s.instructorId === instructorId)
  }

  createSession(session: Omit<LiveSession, "id">): LiveSession {
    const newSession: LiveSession = {
      ...session,
      id: `session-${Date.now()}`,
    }
    this.db.liveSessions.push(newSession)
    this.saveDB()
    return newSession
  }

  joinSession(sessionId: string, userId: string): LiveSession | undefined {
    const index = this.db.liveSessions.findIndex((s) => s.id === sessionId)
    if (index === -1) return undefined

    if (!this.db.liveSessions[index].attendees.includes(userId)) {
      this.db.liveSessions[index].attendees.push(userId)
      this.saveDB()
    }
    return this.db.liveSessions[index]
  }

  // ========== BADGES ==========
  getBadges(): Badge[] {
    return this.db.badges
  }

  getUserBadges(userId: string): (Badge & { earnedAt: string })[] {
    const userBadges = this.db.userBadges.filter((ub) => ub.userId === userId)
    return userBadges.map((ub) => {
      const badge = this.db.badges.find((b) => b.id === ub.badgeId)!
      return { ...badge, earnedAt: ub.earnedAt }
    })
  }

  awardBadge(userId: string, badgeId: string): UserBadge {
    const newUserBadge: UserBadge = {
      id: `ub-${Date.now()}`,
      userId,
      badgeId,
      earnedAt: new Date().toISOString(),
    }
    this.db.userBadges.push(newUserBadge)

    // Add XP to user
    const badge = this.db.badges.find((b) => b.id === badgeId)
    const user = this.getUserById(userId)
    if (badge && user && user.xp !== undefined) {
      this.updateUser(userId, { xp: user.xp + badge.xpReward })
    }

    this.saveDB()
    return newUserBadge
  }

  // ========== PROJECTS ==========
  getProjects(): Project[] {
    return this.db.projects
  }

  getProjectsByUser(userId: string): Project[] {
    return this.db.projects.filter((p) => p.userId === userId)
  }

  createProject(project: Omit<Project, "id" | "createdAt">): Project {
    const newProject: Project = {
      ...project,
      id: `proj-${Date.now()}`,
      createdAt: new Date().toISOString(),
    }
    this.db.projects.push(newProject)
    this.saveDB()
    return newProject
  }

  updateProject(id: string, updates: Partial<Project>): Project | undefined {
    const index = this.db.projects.findIndex((p) => p.id === id)
    if (index === -1) return undefined

    this.db.projects[index] = { ...this.db.projects[index], ...updates }
    this.saveDB()
    return this.db.projects[index]
  }

  deleteProject(id: string): boolean {
    const index = this.db.projects.findIndex((p) => p.id === id)
    if (index === -1) return false

    this.db.projects.splice(index, 1)
    this.saveDB()
    return true
  }

  // ========== POSTS ==========
  getPosts(): Post[] {
    return this.db.posts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  }

  createPost(post: Omit<Post, "id" | "likes" | "comments" | "createdAt">): Post {
    const newPost: Post = {
      ...post,
      id: `post-${Date.now()}`,
      likes: [],
      comments: [],
      createdAt: new Date().toISOString(),
    }
    this.db.posts.push(newPost)
    this.saveDB()
    return newPost
  }

  likePost(postId: string, userId: string): Post | undefined {
    const index = this.db.posts.findIndex((p) => p.id === postId)
    if (index === -1) return undefined

    const likes = this.db.posts[index].likes
    const likeIndex = likes.indexOf(userId)

    if (likeIndex === -1) {
      likes.push(userId)
    } else {
      likes.splice(likeIndex, 1)
    }

    this.saveDB()
    return this.db.posts[index]
  }

  addComment(postId: string, comment: Omit<Post["comments"][0], "id" | "createdAt">): Post | undefined {
    const index = this.db.posts.findIndex((p) => p.id === postId)
    if (index === -1) return undefined

    this.db.posts[index].comments.push({
      ...comment,
      id: `com-${Date.now()}`,
      createdAt: new Date().toISOString(),
    })

    this.saveDB()
    return this.db.posts[index]
  }

  // ========== NOTIFICATIONS ==========
  getNotifications(userId: string): Notification[] {
    return this.db.notifications
      .filter((n) => n.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  }

  getUnreadNotificationCount(userId: string): number {
    return this.db.notifications.filter((n) => n.userId === userId && !n.read).length
  }

  createNotification(notification: Omit<Notification, "id" | "createdAt">): Notification {
    const newNotification: Notification = {
      ...notification,
      id: `notif-${Date.now()}`,
      createdAt: new Date().toISOString(),
    }
    this.db.notifications.push(newNotification)
    this.saveDB()
    return newNotification
  }

  markNotificationRead(id: string): Notification | undefined {
    const index = this.db.notifications.findIndex((n) => n.id === id)
    if (index === -1) return undefined

    this.db.notifications[index].read = true
    this.saveDB()
    return this.db.notifications[index]
  }

  markAllNotificationsRead(userId: string): void {
    this.db.notifications.forEach((n) => {
      if (n.userId === userId) {
        n.read = true
      }
    })
    this.saveDB()
  }

  // ========== FEEDBACK ==========
  getFeedback(): Feedback[] {
    return this.db.feedback
  }

  getFeedbackForStudent(studentId: string): Feedback[] {
    return this.db.feedback
      .filter((f) => f.studentId === studentId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  }

  getFeedbackByInstructor(instructorId: string): Feedback[] {
    return this.db.feedback.filter((f) => f.instructorId === instructorId)
  }

  createFeedback(feedback: Omit<Feedback, "id" | "createdAt">): Feedback {
    const newFeedback: Feedback = {
      ...feedback,
      id: `fb-${Date.now()}`,
      createdAt: new Date().toISOString(),
    }
    this.db.feedback.push(newFeedback)
    this.saveDB()
    return newFeedback
  }

  // ========== STUDY CIRCLES ==========
  getStudyCircles(): StudyCircle[] {
    return this.db.studyCircles
  }

  joinStudyCircle(circleId: string, userId: string): StudyCircle | undefined {
    const index = this.db.studyCircles.findIndex((c) => c.id === circleId)
    if (index === -1) return undefined

    if (!this.db.studyCircles[index].members.includes(userId)) {
      this.db.studyCircles[index].members.push(userId)
      this.saveDB()
    }
    return this.db.studyCircles[index]
  }

  // ========== ANALYTICS ==========
  getAnalytics(): Analytics {
    const users = this.db.users
    const courses = this.db.courses.filter((c) => c.status === "published")
    const enrollments = this.db.enrollments

    const completedEnrollments = enrollments.filter((e) => e.status === "completed")
    const totalRevenue = enrollments.reduce((sum, e) => {
      const course = this.getCourseById(e.courseId)
      return sum + (course?.discountPrice || course?.price || 0)
    }, 0)

    // Monthly data (last 6 months)
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"]
    const monthlyRevenue = months.map((month, i) => ({
      month,
      revenue: Math.floor(5000 + Math.random() * 10000 + i * 1000),
    }))
    const enrollmentsByMonth = months.map((month, i) => ({
      month,
      count: Math.floor(50 + Math.random() * 100 + i * 10),
    }))

    return {
      totalUsers: users.length,
      totalStudents: users.filter((u) => u.role === "student").length,
      totalInstructors: users.filter((u) => u.role === "instructor").length,
      totalParents: users.filter((u) => u.role === "parent").length,
      totalCourses: courses.length,
      totalEnrollments: enrollments.length,
      totalRevenue,
      monthlyRevenue,
      enrollmentsByMonth,
      courseCompletionRate:
        enrollments.length > 0 ? Math.round((completedEnrollments.length / enrollments.length) * 100) : 0,
      averageRating: courses.length > 0 ? courses.reduce((sum, c) => sum + c.rating, 0) / courses.length : 0,
    }
  }
}

// Singleton instance
let dbInstance: LocalDatabase | null = null

export function getDatabase(): LocalDatabase {
  if (!dbInstance) {
    dbInstance = new LocalDatabase()
  }
  return dbInstance
}

export { LocalDatabase }
