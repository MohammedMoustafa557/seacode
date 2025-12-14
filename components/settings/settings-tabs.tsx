// components/settings/settings-tabs.tsx
"use client"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ProfileSettings } from "./profile-settings"
import { AccountSettings } from "./account-settings"
import { NotificationSettings } from "./notification-settings"
import { AppearanceSettings } from "./appearance-settings"
import { User, Shield, Bell, Palette } from "lucide-react"

// استقبال البيانات هنا
export function SettingsTabs({ profile, email }: { profile: any, email?: string }) {
  return (
    <Tabs defaultValue="profile" className="space-y-6">
      <TabsList className="grid w-full grid-cols-4 lg:w-auto lg:inline-flex">
        {/* ... (نفس الأزرار القديمة) ... */}
        <TabsTrigger value="profile" className="gap-2">
          <User className="h-4 w-4" /> <span className="hidden sm:inline">Profile</span>
        </TabsTrigger>
        <TabsTrigger value="account" className="gap-2">
          <Shield className="h-4 w-4" /> <span className="hidden sm:inline">Account</span>
        </TabsTrigger>
        {/* ... باقي التابات */}
      </TabsList>

      <TabsContent value="profile">
        <ProfileSettings profile={profile} />
      </TabsContent>
      <TabsContent value="account">
        <AccountSettings email={email} />
      </TabsContent>
      {/* ... باقي المحتوى */}
    </Tabs>
  )
}