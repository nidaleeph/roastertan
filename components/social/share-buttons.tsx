"use client";

import { Button } from "@/components/ui/button";
import toast from "react-hot-toast";

type ShareButtonsProps = {
  title: string;
  url: string;
};

export function ShareButtons({ title, url }: ShareButtonsProps) {
  const fullUrl = typeof window !== "undefined" ? `${window.location.origin}${url}` : url;
  const encodedUrl = encodeURIComponent(fullUrl);
  const encodedTitle = encodeURIComponent(title);

  function copyLink() {
    navigator.clipboard.writeText(fullUrl);
    toast.success("Link copied!");
  }

  return (
    <div className="flex gap-2">
      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        <Button variant="outline" size="sm">📘 Facebook</Button>
      </a>
      <a
        href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        <Button variant="outline" size="sm">🐦 Twitter</Button>
      </a>
      <Button variant="outline" size="sm" onClick={copyLink}>🔗 Copy Link</Button>
    </div>
  );
}
