"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    // Mock authentication - frontend only
    // Accepts any email/password combination
    try {
      // Simulate API call delay
      await new Promise((resolve) => setTimeout(resolve, 500));

      // For demo purposes, accept any email/password
      if (email && password) {
        router.push("/dashboard");
      } else {
        setError("Please enter both email and password");
      }
    } catch (err) {
      setError("An error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen">
      {/* Left Side - Farm Image */}
      <div className="hidden lg:block lg:w-1/2 relative">
        <Image
          src="/cattle-herd.jpg"
          alt="Little Acres Ranch"
          fill
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/60 to-black/40 flex items-center justify-center">
          <div className="text-center text-white p-8">
            <div className="relative h-40 w-40 mx-auto mb-6">
              <Image
                src="/logo.png"
                alt="Little Acres Ranch Logo"
                fill
                className="object-contain drop-shadow-2xl"
              />
            </div>
            <h1 className="text-4xl font-bold mb-4">Little Acres Ranch</h1>
            <p className="text-xl text-gray-200">
              Farm Management System
            </p>
          </div>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center bg-gradient-to-br from-green-50 to-white p-6 sm:p-12">
        <div className="w-full max-w-md">
          {/* Mobile Logo */}
          <div className="lg:hidden mb-8 text-center">
            <div className="relative h-24 w-24 mx-auto mb-4">
              <Image
                src="/logo.png"
                alt="Little Acres Ranch"
                fill
                className="object-contain drop-shadow-lg"
              />
            </div>
            <h1 className="text-2xl font-bold">Little Acres Ranch</h1>
            <p className="text-sm text-muted-foreground">Farm Management System</p>
          </div>

          {/* Back to Home Link */}
          <Link
            href="/"
            className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>

          <Card className="shadow-xl border-2 border-green-100">
            <CardHeader className="space-y-2 pb-6">
              <CardTitle className="text-2xl font-bold text-center">
                Staff Login
              </CardTitle>
              <CardDescription className="text-center">
                Enter your credentials to access the farm management system
              </CardDescription>
            </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading}
                className="h-12"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
                className="h-12"
                required
              />
            </div>

            <Button
              type="submit"
              className="w-full h-12 bg-green-700 hover:bg-green-800"
              disabled={isLoading}
            >
              {isLoading ? "Signing in..." : "Sign in to Dashboard"}
            </Button>

            <div className="text-center text-xs text-green-700 font-medium pt-2 bg-green-50 py-2 rounded">
              Demo Mode: Enter any email and password to continue
            </div>
          </form>
        </CardContent>

        <CardFooter className="flex flex-col gap-2 text-center border-t bg-green-50/50 py-4">
          <p className="text-xs text-muted-foreground font-medium">
            Authorized staff only
          </p>
          <p className="text-xs text-muted-foreground">
            Little Acres Ranch • Kuje, Abuja, Nigeria
          </p>
        </CardFooter>
      </Card>
        </div>
      </div>
    </div>
  );
}
