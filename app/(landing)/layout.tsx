/**
 * Public pages (landing, online ordering). No app shell, no auth guard:
 * each page brings its own header so customers never see staff navigation.
 */
export default function LandingLayout({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-dvh flex-col bg-background text-foreground">{children}</div>;
}
