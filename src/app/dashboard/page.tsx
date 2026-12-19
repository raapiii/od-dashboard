import { getDashboardBootstrap } from "@/lib/db-mappers";
import KcgDashboard from "@/components/KcgDashboard";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const initialData = await getDashboardBootstrap();
  return <KcgDashboard initialData={initialData} />;
}
