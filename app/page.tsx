import LandingPage from "@/app/(landing)/page";

export default function RootPage() {
  // Frontend-only mode: always show landing page
  // Login page redirects to dashboard after mock auth
  return <LandingPage />;
}
