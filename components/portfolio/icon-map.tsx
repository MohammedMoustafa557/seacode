import { Code2, Bug, HandHelping, Sparkles, Flame, Trophy, BookOpen, Users, LucideIcon } from "lucide-react"

export const iconMap: Record<string, LucideIcon> = {
  "Clean Coder": Sparkles,
  "Bug Hunter": Bug,
  "Helper": HandHelping,
  "Code Master": Code2,
  "Streak Champion": Flame,
  "Top Performer": Trophy,
  "Bookworm": BookOpen,
  "Community Star": Users,
  // Fallbacks
  Sparkles: Sparkles,
  Bug: Bug,
  HandHelping: HandHelping,
  Code2: Code2,
  Flame: Flame,
  Trophy: Trophy,
  BookOpen: BookOpen,
  Users: Users,
};

export const getIconComponent = (iconName: string | null) => {
  if (!iconName) return Sparkles;
  return iconMap[iconName] || Sparkles;
}