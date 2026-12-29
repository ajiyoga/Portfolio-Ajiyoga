import ProjectsManager from "@/components/admin/ProjectsManager";
import { getProjects } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function ProjectsAdminPage() {
  const projects = await getProjects();
  return <ProjectsManager initialProjects={projects} />;
}
