import { redirect } from "next/navigation";

export default async function ImprimirPlantillaRedirect({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  redirect(`/api/courses/${courseId}/pdf/plantilla`);
}
