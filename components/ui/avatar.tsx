import Image from "next/image";
import { cn } from "@/lib/utils";

type AvatarProps = {
  src?: string | null;
  name: string;
  size?: "sm" | "md" | "lg";
  className?: string;
};

const sizeMap = { sm: 32, md: 40, lg: 64 };
const textSize = { sm: "text-xs", md: "text-sm", lg: "text-xl" };

export function Avatar({ src, name, size = "md", className }: AvatarProps) {
  const px = sizeMap[size];
  const initials = name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);

  if (src) {
    return (
      <Image
        src={src}
        alt={name}
        width={px}
        height={px}
        className={cn("rounded-full object-cover", className)}
      />
    );
  }

  return (
    <div
      className={cn(
        "rounded-full bg-primary text-white flex items-center justify-center font-heading font-bold",
        textSize[size],
        className,
      )}
      style={{ width: px, height: px }}
    >
      {initials}
    </div>
  );
}
