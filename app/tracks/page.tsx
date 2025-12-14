import { AppShell } from "@/components/layout/app-shell";
import { TrackCatalog } from "@/components/tracks/track-catalog";

export default function TracksCatalogPage() {
  return (
    <AppShell>
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8 text-center">
          <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            Explore Learning Tracks
          </h1>
          <p className="mt-3 text-xl text-muted-foreground sm:mt-4">
            Choose your path and start your journey from zero to hero.
          </p>
        </div>
        <TrackCatalog />
      </div>
    </AppShell>
  );
}
