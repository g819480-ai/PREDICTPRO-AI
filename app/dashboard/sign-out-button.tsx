
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SignOutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function signOut() {
    setLoading(true);

    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("Sign out failed.");
      }

      router.replace("/login");
      router.refresh();
    } catch {
      setLoading(false);
      alert("Unable to sign out. Please try again.");
    }
  }

  return (
    <button
      className="lux-signout"
      onClick={signOut}
      disabled={loading}
    >
      {loading ? "Signing out..." : "Sign out ↗"}
    </button>
  );
}
