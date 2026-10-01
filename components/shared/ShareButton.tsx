"use client";

import { useState } from "react";
import { Share2, Check } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/providers/ToastProvider";

export function ShareButton({
  shareData,
  size = "lg",
}: {
  shareData: { title: string; text?: string };
  size?: "sm" | "md" | "lg";
}) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const share = async () => {
    const url = window.location.href;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ ...shareData, url });
        return;
      } catch {
        // user cancelled — fall through to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast("Link copied to clipboard", "success");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast("Could not copy link", "error");
    }
  };

  return (
    <Button variant="secondary" size={size} onClick={share} aria-label="Share">
      {copied ? <Check className="h-5 w-5" /> : <Share2 className="h-5 w-5" />}
      Share
    </Button>
  );
}
