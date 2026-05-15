import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";
import { mockUser } from "@/lib/mockData";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Using mock user for frontend-only development
  const user = mockUser;

  return (
    <div className="flex min-h-screen">
      <Sidebar userRole={user.role} userName={user.name} />

      <main className="flex-1 lg:ml-0">
        {/* Mobile top padding to account for fixed mobile menu */}
        <div className="lg:hidden h-14" />

        {/* Top header with user profile */}
        <Header userName={user.name} userRole={user.role} />

        {/* Main content */}
        <div className="h-full">{children}</div>
      </main>
    </div>
  );
}
