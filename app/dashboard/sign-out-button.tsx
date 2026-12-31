"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function SignOutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function signOut() {
    setLoading(true);

    const supabase = createClient();
    await supabase.auth.signOut();

    router.replace("/login");
    router.refresh();
  }

  return (
    <button
      onClick={signOut}
      disabled={loading}
      style={{
        background: "#246bfe",
        color: "white",
        border: 0,
        borderRadius: 9,
        padding: "12px 22px",
        cursor: "pointer"
      }}
    >
      {loading ? "Signing out..." : "Sign out"}
    </button>
  );
}
