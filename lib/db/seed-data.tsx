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
} from "./types"

// Helper to generate dates
const daysAgo = (days: number) => {
  const date = new Date()
  date.setDate(date.getDate() - days)
  return date.toISOString()
}

const hoursFromNow = (hours: number) => {
  const date = new Date()
  date.setHours(date.getHours() + hours)
  return date.toISOString()
}

// Seed Users
export const seedUsers: User[] = [
  {
    id: "user-1",
    email: "student@seacode.com",
    password: "password123",
    name: "Alex Johnson",
    role: "student",
    avatar: "/profile-avatar.jpg",
    bio: "Aspiring full-stack developer passionate about clean code",
    level: "Junior Developer",
    xp: 2450,
    streak: 12,
    lastActiveDate: new Date().toISOString(),
    createdAt: daysAgo(90),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "user-2",
    email: "instructor@seacode.com",
    password: "password123",
    name: "Sarah Chen",
    role: "instructor",
    avatar: "/female-developer-instructor.jpg",
    bio: "Senior Software Engineer with 10+ years of experience",
    specialty: "React & Next.js",
    rating: 4.9,
    totalStudents: 1250,
    createdAt: daysAgo(365),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "user-3",
    email: "parent@seacode.com",
    password: "password123",
    name: "Michael Johnson",
    role: "parent",
    linkedStudentIds: ["user-1"],
    createdAt: daysAgo(85),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "user-4",
    email: "admin@seacode.com",
    password: "password123",
    name: "Admin User",
    role: "admin",
    createdAt: daysAgo(400),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "user-5",
    email: "emma@student.com",
    password: "password123",
    name: "Emma Wilson",
    role: "student",
    level: "Intermediate",
    xp: 4200,
    streak: 28,
    lastActiveDate: daysAgo(1),
    createdAt: daysAgo(120),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "user-6",
    email: "james@student.com",
    password: "password123",
    name: "James Brown",
    role: "student",
    level: "Beginner",
    xp: 850,
    streak: 5,
    lastActiveDate: daysAgo(2),
    createdAt: daysAgo(30),
    updatedAt: new Date().toISOString(),
  },
  {
    id: "user-7",
    email: "instructor2@seacode.com",
    password: "password123",
    name: "David Park",
    role: "instructor",
    specialty: "Python & Data Science",
    rating: 4.7,
    totalStudents: 890,
    createdAt: daysAgo(200),
    updatedAt: new Date().toISOString(),
  },
]

// Seed Courses
export const seedCourses: Course[] = [
  {
    id: "course-1",
    title: "HTML & CSS Fundamentals",
    description: "Master the building blocks of the web with comprehensive HTML5 and CSS3 training.",
    thumbnail: "/html-code-editor-dark-theme.jpg",
    instructorId: "user-2",
    instructorName: "Sarah Chen",
    status: "published",
    price: 49.99,
    discountPrice: 24.99,
    duration: "8 hours",
    level: "Beginner",
    category: "Web Development",
    tags: ["HTML", "CSS", "Web Design"],
    totalLessons: 24,
    totalStudents: 1250,
    rating: 4.8,
    reviewCount: 324,
    createdAt: daysAgo(180),
    updatedAt: daysAgo(5),
  },
  {
    id: "course-2",
    title: "JavaScript Mastery",
    description: "From basics to advanced concepts - become a JavaScript expert.",
    thumbnail: "/javascript-code-dark-theme.jpg",
    instructorId: "user-2",
    instructorName: "Sarah Chen",
    status: "published",
    price: 79.99,
    discountPrice: 39.99,
    duration: "16 hours",
    level: "Intermediate",
    category: "Web Development",
    tags: ["JavaScript", "ES6+", "DOM"],
    totalLessons: 42,
    totalStudents: 980,
    rating: 4.9,
    reviewCount: 256,
    createdAt: daysAgo(150),
    updatedAt: daysAgo(3),
  },
  {
    id: "course-3",
    title: "React Fundamentals",
    description: "Build modern user interfaces with React and hooks.",
    thumbnail: "/react-component-code-dark-theme.jpg",
    instructorId: "user-2",
    instructorName: "Sarah Chen",
    status: "published",
    price: 89.99,
    discountPrice: 44.99,
    duration: "20 hours",
    level: "Intermediate",
    category: "Frontend",
    tags: ["React", "Hooks", "Components"],
    totalLessons: 56,
    totalStudents: 750,
    rating: 4.9,
    reviewCount: 189,
    createdAt: daysAgo(120),
    updatedAt: daysAgo(2),
  },
  {
    id: "course-4",
    title: "Next.js Full-Stack Development",
    description: "Build production-ready applications with Next.js 14.",
    thumbnail: "/nextjs-framework-code-dark-theme.jpg",
    instructorId: "user-2",
    instructorName: "Sarah Chen",
    status: "published",
    price: 99.99,
    discountPrice: 49.99,
    duration: "24 hours",
    level: "Advanced",
    category: "Full Stack",
    tags: ["Next.js", "React", "Full Stack"],
    totalLessons: 68,
    totalStudents: 520,
    rating: 4.8,
    reviewCount: 145,
    createdAt: daysAgo(90),
    updatedAt: daysAgo(1),
  },
  {
    id: "course-5",
    title: "Clean Code Principles",
    description: "Write maintainable, readable, and efficient code.",
    thumbnail: "/clean-code-principles-dark-theme.jpg",
    instructorId: "user-7",
    instructorName: "David Park",
    status: "published",
    price: 69.99,
    duration: "12 hours",
    level: "Intermediate",
    category: "Best Practices",
    tags: ["Clean Code", "Refactoring", "Best Practices"],
    totalLessons: 32,
    totalStudents: 680,
    rating: 4.7,
    reviewCount: 178,
    createdAt: daysAgo(100),
    updatedAt: daysAgo(7),
  },
  {
    id: "course-6",
    title: "CSS Advanced Techniques",
    description: "Master flexbox, grid, animations, and modern CSS features.",
    thumbnail: "/css-styling-code-dark-theme.jpg",
    instructorId: "user-2",
    instructorName: "Sarah Chen",
    status: "published",
    price: 59.99,
    discountPrice: 29.99,
    duration: "10 hours",
    level: "Intermediate",
    category: "Web Development",
    tags: ["CSS", "Flexbox", "Grid", "Animations"],
    totalLessons: 28,
    totalStudents: 420,
    rating: 4.6,
    reviewCount: 98,
    createdAt: daysAgo(60),
    updatedAt: daysAgo(10),
  },
]

// Seed Modules
export const seedModules: Module[] = [
  {
    id: "module-1",
    courseId: "course-1",
    title: "Introduction to HTML",
    description: "Learn the basics of HTML structure and elements",
    order: 1,
    lessons: [
      { id: "lesson-1", moduleId: "module-1", title: "What is HTML?", type: "video", duration: "12:30", order: 1 },
      {
        id: "lesson-2",
        moduleId: "module-1",
        title: "HTML Document Structure",
        type: "video",
        duration: "15:45",
        order: 2,
      },
      { id: "lesson-3", moduleId: "module-1", title: "Basic Tags Quiz", type: "quiz", duration: "10:00", order: 3 },
      {
        id: "lesson-4",
        moduleId: "module-1",
        title: "Build Your First Page",
        type: "assignment",
        duration: "30:00",
        order: 4,
      },
    ],
  },
  {
    id: "module-2",
    courseId: "course-1",
    title: "HTML Elements & Attributes",
    description: "Deep dive into HTML elements and their attributes",
    order: 2,
    lessons: [
      { id: "lesson-5", moduleId: "module-2", title: "Text Elements", type: "video", duration: "18:20", order: 1 },
      { id: "lesson-6", moduleId: "module-2", title: "Links and Images", type: "video", duration: "22:15", order: 2 },
      { id: "lesson-7", moduleId: "module-2", title: "Forms and Inputs", type: "video", duration: "25:00", order: 3 },
      { id: "lesson-8", moduleId: "module-2", title: "Elements Quiz", type: "quiz", duration: "15:00", order: 4 },
    ],
  },
  {
    id: "module-3",
    courseId: "course-2",
    title: "JavaScript Basics",
    description: "Fundamentals of JavaScript programming",
    order: 1,
    lessons: [
      {
        id: "lesson-9",
        moduleId: "module-3",
        title: "Variables and Data Types",
        type: "video",
        duration: "20:00",
        order: 1,
      },
      {
        id: "lesson-10",
        moduleId: "module-3",
        title: "Operators and Expressions",
        type: "video",
        duration: "18:30",
        order: 2,
      },
      { id: "lesson-11", moduleId: "module-3", title: "Control Flow", type: "video", duration: "25:15", order: 3 },
      { id: "lesson-12", moduleId: "module-3", title: "Basics Quiz", type: "quiz", duration: "15:00", order: 4 },
    ],
  },
  {
    id: "module-4",
    courseId: "course-3",
    title: "React Fundamentals",
    description: "Core concepts of React development",
    order: 1,
    lessons: [
      { id: "lesson-13", moduleId: "module-4", title: "What is React?", type: "video", duration: "15:00", order: 1 },
      {
        id: "lesson-14",
        moduleId: "module-4",
        title: "Components and JSX",
        type: "video",
        duration: "28:30",
        order: 2,
      },
      { id: "lesson-15", moduleId: "module-4", title: "Props and State", type: "video", duration: "32:00", order: 3 },
      {
        id: "lesson-16",
        moduleId: "module-4",
        title: "Build a Component",
        type: "assignment",
        duration: "45:00",
        order: 4,
      },
    ],
  },
]

// Seed Enrollments
export const seedEnrollments: Enrollment[] = [
  {
    id: "enroll-1",
    userId: "user-1",
    courseId: "course-1",
    status: "completed",
    progress: 100,
    completedLessons: ["lesson-1", "lesson-2", "lesson-3", "lesson-4", "lesson-5", "lesson-6", "lesson-7", "lesson-8"],
    startedAt: daysAgo(60),
    completedAt: daysAgo(30),
    grade: 92,
  },
  {
    id: "enroll-2",
    userId: "user-1",
    courseId: "course-2",
    status: "active",
    progress: 65,
    currentLessonId: "lesson-11",
    completedLessons: ["lesson-9", "lesson-10"],
    startedAt: daysAgo(25),
  },
  {
    id: "enroll-3",
    userId: "user-1",
    courseId: "course-3",
    status: "active",
    progress: 25,
    currentLessonId: "lesson-14",
    completedLessons: ["lesson-13"],
    startedAt: daysAgo(10),
  },
  {
    id: "enroll-4",
    userId: "user-5",
    courseId: "course-2",
    status: "completed",
    progress: 100,
    completedLessons: ["lesson-9", "lesson-10", "lesson-11", "lesson-12"],
    startedAt: daysAgo(45),
    completedAt: daysAgo(15),
    grade: 88,
  },
  {
    id: "enroll-5",
    userId: "user-5",
    courseId: "course-3",
    status: "active",
    progress: 75,
    currentLessonId: "lesson-16",
    completedLessons: ["lesson-13", "lesson-14", "lesson-15"],
    startedAt: daysAgo(20),
  },
  {
    id: "enroll-6",
    userId: "user-6",
    courseId: "course-1",
    status: "active",
    progress: 40,
    currentLessonId: "lesson-5",
    completedLessons: ["lesson-1", "lesson-2", "lesson-3", "lesson-4"],
    startedAt: daysAgo(14),
  },
]

// Seed Submissions
export const seedSubmissions: Submission[] = [
  {
    id: "sub-1",
    lessonId: "lesson-4",
    lessonTitle: "Build Your First Page",
    userId: "user-1",
    userName: "Alex Johnson",
    courseId: "course-1",
    courseName: "HTML & CSS Fundamentals",
    code: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>My First Page</title>
</head>
<body>
  <h1>Hello World!</h1>
  <p>This is my first HTML page.</p>
</body>
</html>`,
    status: "graded",
    grade: 95,
    feedback: "Excellent work! Clean structure and proper semantic HTML usage.",
    aiGrade: 92,
    aiFeedback: "Good use of semantic elements. Consider adding meta viewport for responsiveness.",
    submittedAt: daysAgo(35),
    gradedAt: daysAgo(34),
    gradedBy: "user-2",
  },
  {
    id: "sub-2",
    lessonId: "lesson-16",
    lessonTitle: "Build a Component",
    userId: "user-5",
    userName: "Emma Wilson",
    courseId: "course-3",
    courseName: "React Fundamentals",
    code: `function Counter() {
  const [count, setCount] = useState(0);
  return (
    <div>
      <p>Count: {count}</p>
      <button onClick={() => setCount(c => c + 1)}>
        Increment
      </button>
    </div>
  );
}`,
    status: "pending",
    aiGrade: 88,
    aiFeedback: "Good implementation! Consider adding PropTypes or TypeScript for type safety.",
    submittedAt: daysAgo(1),
  },
  {
    id: "sub-3",
    lessonId: "lesson-4",
    lessonTitle: "Build Your First Page",
    userId: "user-6",
    userName: "James Brown",
    courseId: "course-1",
    courseName: "HTML & CSS Fundamentals",
    code: `<html>
<body>
<h1>My Page</h1>
</body>
</html>`,
    status: "resubmit",
    grade: 60,
    feedback: "Missing DOCTYPE declaration and head section. Please review the lesson and resubmit.",
    submittedAt: daysAgo(3),
    gradedAt: daysAgo(2),
    gradedBy: "user-2",
  },
]

// Seed Live Sessions
export const seedLiveSessions: LiveSession[] = [
  {
    id: "session-1",
    courseId: "course-3",
    courseName: "React Fundamentals",
    instructorId: "user-2",
    instructorName: "Sarah Chen",
    title: "React Hooks Deep Dive",
    description: "Advanced patterns with useState, useEffect, and custom hooks",
    scheduledAt: hoursFromNow(2),
    duration: 90,
    type: "live",
    attendees: ["user-1", "user-5"],
    maxAttendees: 50,
  },
  {
    id: "session-2",
    courseId: "course-4",
    courseName: "Next.js Full-Stack Development",
    instructorId: "user-2",
    instructorName: "Sarah Chen",
    title: "Server Components Workshop",
    description: "Building efficient apps with React Server Components",
    scheduledAt: hoursFromNow(26),
    duration: 120,
    type: "workshop",
    attendees: ["user-1"],
    maxAttendees: 30,
  },
  {
    id: "session-3",
    courseId: "course-2",
    courseName: "JavaScript Mastery",
    instructorId: "user-2",
    instructorName: "Sarah Chen",
    title: "Async JavaScript Q&A",
    description: "Live Q&A session on Promises, async/await, and event loop",
    scheduledAt: hoursFromNow(50),
    duration: 60,
    type: "live",
    attendees: ["user-1", "user-5", "user-6"],
    maxAttendees: 100,
  },
]

// Seed Badges
export const seedBadges: Badge[] = [
  {
    id: "badge-1",
    name: "First Steps",
    description: "Complete your first lesson",
    icon: "🎯",
    category: "achievement",
    requirement: "Complete 1 lesson",
    xpReward: 50,
  },
  {
    id: "badge-2",
    name: "Week Warrior",
    description: "Maintain a 7-day streak",
    icon: "🔥",
    category: "streak",
    requirement: "7-day streak",
    xpReward: 100,
  },
  {
    id: "badge-3",
    name: "HTML Hero",
    description: "Complete HTML fundamentals",
    icon: "📄",
    category: "skill",
    requirement: "Complete HTML course",
    xpReward: 200,
  },
  {
    id: "badge-4",
    name: "CSS Champion",
    description: "Master CSS styling",
    icon: "🎨",
    category: "skill",
    requirement: "Complete CSS course",
    xpReward: 200,
  },
  {
    id: "badge-5",
    name: "JS Ninja",
    description: "Become a JavaScript expert",
    icon: "⚡",
    category: "skill",
    requirement: "Complete JavaScript course",
    xpReward: 300,
  },
  {
    id: "badge-6",
    name: "React Rockstar",
    description: "Build amazing React apps",
    icon: "⚛️",
    category: "skill",
    requirement: "Complete React course",
    xpReward: 300,
  },
  {
    id: "badge-7",
    name: "Community Helper",
    description: "Help 10 students",
    icon: "🤝",
    category: "community",
    requirement: "Answer 10 questions",
    xpReward: 150,
  },
  {
    id: "badge-8",
    name: "Clean Coder",
    description: "Score 90%+ on clean code review",
    icon: "✨",
    category: "achievement",
    requirement: "90%+ clean code score",
    xpReward: 250,
  },
  {
    id: "badge-9",
    name: "Month Master",
    description: "30-day learning streak",
    icon: "🏆",
    category: "streak",
    requirement: "30-day streak",
    xpReward: 500,
  },
  {
    id: "badge-10",
    name: "Project Pro",
    description: "Complete 5 projects",
    icon: "🚀",
    category: "achievement",
    requirement: "5 projects completed",
    xpReward: 300,
  },
]

// Seed User Badges
export const seedUserBadges: UserBadge[] = [
  { id: "ub-1", userId: "user-1", badgeId: "badge-1", earnedAt: daysAgo(58) },
  { id: "ub-2", userId: "user-1", badgeId: "badge-2", earnedAt: daysAgo(45) },
  { id: "ub-3", userId: "user-1", badgeId: "badge-3", earnedAt: daysAgo(30) },
  { id: "ub-4", userId: "user-5", badgeId: "badge-1", earnedAt: daysAgo(115) },
  { id: "ub-5", userId: "user-5", badgeId: "badge-2", earnedAt: daysAgo(100) },
  { id: "ub-6", userId: "user-5", badgeId: "badge-5", earnedAt: daysAgo(15) },
  { id: "ub-7", userId: "user-5", badgeId: "badge-9", earnedAt: daysAgo(5) },
]

// Seed Projects
export const seedProjects: Project[] = [
  {
    id: "proj-1",
    userId: "user-1",
    title: "Task Manager App",
    description: "A full-featured task management application with drag-and-drop",
    thumbnail: "/task-manager-app-screenshot.jpg",
    githubUrl: "https://github.com/alexj/task-manager",
    demoUrl: "https://task-manager.demo.com",
    techStack: ["React", "TypeScript", "Tailwind CSS"],
    createdAt: daysAgo(20),
  },
  {
    id: "proj-2",
    userId: "user-1",
    title: "Weather Dashboard",
    description: "Real-time weather app with location-based forecasts",
    thumbnail: "/weather-dashboard-screenshot.jpg",
    githubUrl: "https://github.com/alexj/weather-app",
    techStack: ["JavaScript", "CSS", "Weather API"],
    createdAt: daysAgo(35),
  },
  {
    id: "proj-3",
    userId: "user-5",
    title: "E-commerce Landing",
    description: "Modern e-commerce landing page with animations",
    thumbnail: "/ecommerce-landing-page-screenshot.jpg",
    githubUrl: "https://github.com/emmaw/ecommerce",
    demoUrl: "https://ecommerce.demo.com",
    techStack: ["Next.js", "Framer Motion", "Stripe"],
    createdAt: daysAgo(10),
  },
]

// Seed Posts
export const seedPosts: Post[] = [
  {
    id: "post-1",
    userId: "user-1",
    userName: "Alex Johnson",
    userAvatar: "/profile-avatar.jpg",
    userRole: "student",
    content: "Just completed the React Hooks module! The useEffect cleanup pattern finally clicked. 🎉",
    likes: ["user-5", "user-6", "user-2"],
    comments: [
      {
        id: "com-1",
        userId: "user-2",
        userName: "Sarah Chen",
        content: "Great progress! Keep it up!",
        createdAt: daysAgo(2),
      },
    ],
    createdAt: daysAgo(3),
  },
  {
    id: "post-2",
    userId: "user-5",
    userName: "Emma Wilson",
    userRole: "student",
    content: "Anyone else working through the TypeScript migration challenge? Here's my approach:",
    codeSnippet: `interface User {
  id: string;
  name: string;
  email: string;
}

function getUser(id: string): Promise<User> {
  return fetch(\`/api/users/\${id}\`)
    .then(res => res.json());
}`,
    codeLanguage: "typescript",
    likes: ["user-1", "user-2"],
    comments: [],
    createdAt: daysAgo(1),
  },
  {
    id: "post-3",
    userId: "user-2",
    userName: "Sarah Chen",
    userAvatar: "/female-developer-instructor.jpg",
    userRole: "instructor",
    content: "New workshop announcement: Server Components deep dive this Friday! Limited spots available.",
    likes: ["user-1", "user-5", "user-6"],
    comments: [
      {
        id: "com-2",
        userId: "user-1",
        userName: "Alex Johnson",
        content: "Signed up! Can't wait!",
        createdAt: daysAgo(0),
      },
    ],
    createdAt: daysAgo(1),
  },
]

// Seed Notifications
export const seedNotifications: Notification[] = [
  {
    id: "notif-1",
    userId: "user-1",
    type: "success",
    title: "Badge Earned!",
    message: "You earned the HTML Hero badge",
    read: false,
    createdAt: daysAgo(0),
  },
  {
    id: "notif-2",
    userId: "user-1",
    type: "info",
    title: "Live Session Reminder",
    message: "React Hooks Deep Dive starts in 2 hours",
    read: false,
    link: "/classroom/session-1",
    createdAt: hoursFromNow(-1),
  },
  {
    id: "notif-3",
    userId: "user-1",
    type: "success",
    title: "Assignment Graded",
    message: "Your HTML assignment received 95/100",
    read: true,
    createdAt: daysAgo(1),
  },
  {
    id: "notif-4",
    userId: "user-3",
    type: "info",
    title: "Weekly Progress Report",
    message: "Alex completed 3 lessons this week",
    read: false,
    createdAt: daysAgo(0),
  },
  {
    id: "notif-5",
    userId: "user-2",
    type: "warning",
    title: "Pending Submissions",
    message: "You have 2 assignments waiting for review",
    read: false,
    link: "/instructor/submissions",
    createdAt: daysAgo(0),
  },
]

// Seed Feedback
export const seedFeedback: Feedback[] = [
  {
    id: "fb-1",
    studentId: "user-1",
    studentName: "Alex Johnson",
    instructorId: "user-2",
    instructorName: "Sarah Chen",
    courseId: "course-1",
    courseName: "HTML & CSS Fundamentals",
    type: "progress",
    content:
      "Alex has shown excellent progress in understanding semantic HTML. Keep focusing on accessibility best practices.",
    rating: 4,
    createdAt: daysAgo(7),
  },
  {
    id: "fb-2",
    studentId: "user-1",
    studentName: "Alex Johnson",
    instructorId: "user-2",
    instructorName: "Sarah Chen",
    courseId: "course-2",
    courseName: "JavaScript Mastery",
    type: "assignment",
    content:
      "Great implementation of the DOM manipulation exercise. Consider using event delegation for better performance.",
    rating: 5,
    createdAt: daysAgo(3),
  },
  {
    id: "fb-3",
    studentId: "user-1",
    studentName: "Alex Johnson",
    instructorId: "user-2",
    instructorName: "Sarah Chen",
    courseId: "course-3",
    courseName: "React Fundamentals",
    type: "achievement",
    content: "Congratulations on completing the React basics module! Ready for advanced hooks and patterns.",
    createdAt: daysAgo(1),
  },
]

// Seed Study Circles
export const seedStudyCircles: StudyCircle[] = [
  {
    id: "circle-1",
    name: "Bay Area Coders",
    location: { lat: 37.7749, lng: -122.4194, address: "123 Tech Hub", city: "San Francisco" },
    organizer: "user-5",
    members: ["user-1", "user-5", "user-6"],
    maxMembers: 15,
    nextMeetup: hoursFromNow(72),
    description: "Weekly meetup for Sea Code students in SF",
  },
  {
    id: "circle-2",
    name: "NYC Dev Circle",
    location: { lat: 40.7128, lng: -74.006, address: "456 Code Street", city: "New York" },
    organizer: "user-6",
    members: ["user-6"],
    maxMembers: 20,
    description: "East coast coding community",
  },
]
