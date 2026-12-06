import { QuizClient } from './quiz-client';
export default async function QuizPage({ params, searchParams }: { params: Promise<{quizId: string}>; searchParams: Promise<{courseSlug?: string}> }) {
  const { quizId } = await params;
  const { courseSlug } = await searchParams;
  return <QuizClient quizId={quizId} courseSlug={courseSlug} />;
}
