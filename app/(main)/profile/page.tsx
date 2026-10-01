import type { Metadata } from "next";
import { Suspense } from "react";
import { ProfileClient } from "./ProfileClient";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <Suspense>
      <ProfileClient />
    </Suspense>
  );
}
