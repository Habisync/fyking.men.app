"use client";

import { MockAuthProvider } from "@/lib/auth";

export function ClientAuthProvider({ children }: { children: React.ReactNode }) {
  return <MockAuthProvider>{children}</MockAuthProvider>;
}