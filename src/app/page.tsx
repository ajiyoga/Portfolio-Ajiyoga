import PortfolioClient from "@/components/PortfolioClient";
import { getProfile, getProjects, getSkills } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [profile, projects, skills] = await Promise.all([
    getProfile(),
    getProjects(),
    getSkills(),
  ]);

  return (
    <PortfolioClient profile={profile} projects={projects} skills={skills} />
  );
}
