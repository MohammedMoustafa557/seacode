import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { getIconComponent } from "./icon-map"

interface Badge {
  id: string
  name: string
  description: string
  icon_name: string
  color_class: string
  bg_class: string
  earned: boolean
}

export function BadgesSection({ badges }: { badges: Badge[] }) {
  const earnedBadges = badges.filter((b) => b.earned)
  const unearnedBadges = badges.filter((b) => !b.earned)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Badges & Achievements</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">

          {/* ------- Earned Badges ------- */}
          <div>
            <h3 className="mb-3 text-sm font-medium text-muted-foreground">
              Earned ({earnedBadges.length})
            </h3>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {earnedBadges.map((badge) => {

                const Icon = getIconComponent(badge.icon_name || badge.name)

                // ألوان افتراضية لو قاعدة البيانات ناقصة
                const defaultColors: Record<string, string> = {
                  "Clean Coder": "text-cyan-500 bg-cyan-500/20",
                  "Bug Hunter": "text-red-500 bg-red-500/20",
                  "Helper": "text-green-500 bg-green-500/20",
                  "Code Master": "text-primary bg-primary/20",
                  "Streak Champion": "text-orange-500 bg-orange-500/20",
                  "Top Performer": "text-yellow-500 bg-yellow-500/20",
                  "Bookworm": "text-blue-500 bg-blue-500/20",
                  "Community Star": "text-pink-500 bg-pink-500/20",
                }

                const defaultPair = defaultColors[badge.name]?.split(" ")

                const colorClass =
                  badge.color_class ||
                  defaultPair?.[0] ||
                  "text-primary"

                const bgClass =
                  badge.bg_class ||
                  defaultPair?.[1] ||
                  "bg-primary/20"

                return (
                  <div
                    key={badge.id}
                    className="flex flex-col items-center rounded-lg border border-border bg-card p-4 text-center transition-colors hover:border-primary/50"
                  >
                    <div className={`rounded-full p-3 ${bgClass}`}>
                      <Icon className={`h-6 w-6 ${colorClass}`} />
                    </div>

                    <h4 className="mt-2 text-sm font-medium text-foreground">
                      {badge.name}
                    </h4>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {badge.description}
                    </p>
                  </div>
                )
              })}
            </div>
          </div>

          {/* ------- Locked Badges ------- */}
          <div>
            <h3 className="mb-3 text-sm font-medium text-muted-foreground">
              Locked ({unearnedBadges.length})
            </h3>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {unearnedBadges.map((badge) => {
                const Icon = getIconComponent(badge.icon_name)

                return (
                  <div
                    key={badge.id}
                    className="flex flex-col items-center rounded-lg border border-border bg-muted/30 p-4 text-center opacity-50"
                  >
                    <div className="rounded-full bg-muted p-3">
                      <Icon className="h-6 w-6 text-muted-foreground" />
                    </div>

                    <h4 className="mt-2 text-sm font-medium text-muted-foreground">
                      {badge.name}
                    </h4>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {badge.description}
                    </p>
                  </div>
                )
              })}
            </div>
          </div>

        </div>
      </CardContent>
    </Card>
  )
}
