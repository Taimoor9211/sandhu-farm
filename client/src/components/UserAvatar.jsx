import { cn } from "@/lib/utils";

export function UserAvatar({ user, className }) {
  const words = user?.name?.trim().split(/\s+/).filter(Boolean) ?? [];
  const initials = words.slice(0, 2).map((word) => word[0]).join("").toUpperCase() || "?";

  return (
    <span className={cn("grid shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-wheat-300 to-wheat-500 font-bold text-white", className)}>
      {user?.avatar ? <img src={user.avatar} alt="" className="size-full object-cover" /> : initials}
    </span>
  );
}
