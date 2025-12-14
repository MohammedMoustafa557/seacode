"use client"

import { ParentLayout } from "@/components/parent/parent-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export default function ParentSettingsPage() {
  return (
    <ParentLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Parent Settings</h1>
          <p className="text-muted-foreground">Manage your account and notification preferences</p>
        </div>

        <Tabs defaultValue="profile" className="space-y-6">
          <TabsList className="bg-muted/50">
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="notifications">Notifications</TabsTrigger>
            <TabsTrigger value="linked">Linked Student</TabsTrigger>
          </TabsList>

          <TabsContent value="profile">
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-foreground">Profile Information</CardTitle>
                <CardDescription>Update your personal information</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center gap-6">
                  <Avatar className="h-20 w-20">
                    <AvatarImage src="/placeholder.svg?key=ckl2g" />
                    <AvatarFallback>MJ</AvatarFallback>
                  </Avatar>
                  <Button variant="outline" className="bg-transparent">
                    Change Photo
                  </Button>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Full Name</Label>
                    <Input defaultValue="Michael Johnson" />
                  </div>
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input type="email" defaultValue="michael@example.com" />
                  </div>
                  <div className="space-y-2">
                    <Label>Phone</Label>
                    <Input type="tel" defaultValue="+1 (555) 123-4567" />
                  </div>
                  <div className="space-y-2">
                    <Label>Timezone</Label>
                    <Select defaultValue="est">
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="est">Eastern Time (EST)</SelectItem>
                        <SelectItem value="cst">Central Time (CST)</SelectItem>
                        <SelectItem value="mst">Mountain Time (MST)</SelectItem>
                        <SelectItem value="pst">Pacific Time (PST)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <Button>Save Changes</Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="notifications">
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-foreground">Notification Preferences</CardTitle>
                <CardDescription>Choose what updates you want to receive</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {[
                  { title: "Progress Updates", desc: "Weekly summary of your child's progress" },
                  { title: "Assignment Submissions", desc: "When your child submits an assignment" },
                  { title: "Grade Notifications", desc: "When grades are posted" },
                  { title: "Instructor Feedback", desc: "When instructors leave feedback" },
                  { title: "Attendance Alerts", desc: "When your child misses a session" },
                  { title: "Achievement Badges", desc: "When your child earns a new badge" },
                ].map((item) => (
                  <div key={item.title} className="flex items-center justify-between rounded-lg bg-muted/30 p-4">
                    <div>
                      <p className="font-medium text-foreground">{item.title}</p>
                      <p className="text-sm text-muted-foreground">{item.desc}</p>
                    </div>
                    <Switch defaultChecked />
                  </div>
                ))}
                <Button>Save Preferences</Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="linked">
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="text-foreground">Linked Student Account</CardTitle>
                <CardDescription>Manage your linked student account</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center gap-4 p-4 rounded-lg bg-muted/30">
                  <Avatar className="h-16 w-16">
                    <AvatarImage src="/profile-avatar.jpg" />
                    <AvatarFallback>AJ</AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <p className="font-semibold text-foreground">Alex Johnson</p>
                    <p className="text-sm text-muted-foreground">alex@example.com</p>
                    <p className="text-sm text-primary">Level: Junior Developer</p>
                  </div>
                  <Button variant="outline" className="bg-transparent">
                    Unlink
                  </Button>
                </div>

                <div className="space-y-2">
                  <Label>Link Another Student</Label>
                  <div className="flex gap-2">
                    <Input placeholder="Enter student email or code" className="flex-1" />
                    <Button>Send Request</Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    The student will receive a request to link their account with yours.
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </ParentLayout>
  )
}
