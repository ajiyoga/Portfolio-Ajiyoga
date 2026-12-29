import SkillsManager from "@/components/admin/SkillsManager";
import { getSkills } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function SkillsAdminPage() {
  const skills = await getSkills();
  return <SkillsManager initialSkills={skills} />;
}
