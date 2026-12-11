import { redirect } from "next/navigation";
import { AppSidebar } from "@/components/app-sidebar";
import { Topbar } from "@/components/topbar";
import { requireSession } from "@/lib/session";
import { ToastProvider } from "@/components/toast";

export default async function DashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const { profile } = await requireSession();

  if (!profile) {
    redirect("/login");
  }

  return (
    <ToastProvider>
      <div className="flex min-h-screen">
        <AppSidebar profile={profile} />
        <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
          <Topbar profile={profile} />
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            {children}
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}