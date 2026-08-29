import { redirect } from "next/navigation";
import { StaffRecoverPasswordForm } from "@/components/StaffRecoverPasswordForm";

export default async function StaffRecoverPage({
  searchParams,
}: {
  searchParams: Promise<{ rol?: string }>;
}) {
  const { rol } = await searchParams;
  if (rol !== "director" && rol !== "teacher") {
    redirect("/");
  }
  return <StaffRecoverPasswordForm role={rol} />;
}
