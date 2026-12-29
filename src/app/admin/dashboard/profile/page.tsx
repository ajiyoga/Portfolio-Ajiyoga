import ProfileForm from "@/components/admin/ProfileForm";
import { getProfile } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function ProfileAdminPage() {
  const profile = await getProfile();
  return <ProfileForm initialProfile={profile} />;
}
