"use client"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CommunityFeed } from "./community-feed"
import { MyCohort } from "./my-cohort"
import { OfflineMap } from "./offline-map"

export function CommunityTabs() {
  return (
    <Tabs defaultValue="feed" className="space-y-6">
      <TabsList>
        <TabsTrigger value="feed">Feed</TabsTrigger>
        <TabsTrigger value="cohort">My Cohort</TabsTrigger>
        <TabsTrigger value="offline">Offline Map</TabsTrigger>
      </TabsList>

      <TabsContent value="feed">
        <CommunityFeed />
      </TabsContent>
      <TabsContent value="cohort">
        <MyCohort />
      </TabsContent>
      <TabsContent value="offline">
        <OfflineMap />
      </TabsContent>
    </Tabs>
  )
}
