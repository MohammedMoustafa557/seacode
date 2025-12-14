import { ClassroomLayout } from "@/components/classroom/classroom-layout";

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function ClassroomPage({ params, searchParams }: PageProps) {
  // 👈 لازم await للاتنين
  const { id: courseId } = await params;
  const search = await searchParams;

  // استخراج lessonId بشكل آمن
  const lesson = search.lesson;
  const lessonId = Array.isArray(lesson) ? lesson[0] : lesson ?? undefined;

  return <ClassroomLayout courseId={courseId} lessonId={lessonId} />;
}
