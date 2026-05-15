import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Login - Little Acres Farm",
  description: "Login to Little Acres Farm Management System",
};

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
