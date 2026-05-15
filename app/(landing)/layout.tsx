export default function LandingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Frontend-only demo - no auth redirect needed
  return <>{children}</>;
}
