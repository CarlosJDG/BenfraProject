import { Suspense } from "react";
import { StudentLoginForm } from "@/components/estudiante/StudentLoginForm";

export default function EstudianteLoginPage() {
  return (
    <Suspense fallback={null}>
      <StudentLoginForm />
    </Suspense>
  );
}
