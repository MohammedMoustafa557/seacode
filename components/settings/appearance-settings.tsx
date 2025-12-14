"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Button } from "@/components/ui/button"
import { Moon, Sun, Monitor, Type } from "lucide-react"

export function AppearanceSettings() {
  return (
    <div className="space-y-6">
      <Card className="border-border/50 bg-card/50">
        <CardHeader>
          <CardTitle>Theme</CardTitle>
          <CardDescription>Select your preferred color theme</CardDescription>
        </CardHeader>
        <CardContent>
          <RadioGroup defaultValue="dark" className="grid grid-cols-3 gap-4">
            <div>
              <RadioGroupItem value="light" id="light" className="peer sr-only" />
              <Label
                htmlFor="light"
                className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-border bg-secondary/30 p-4 transition-all peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/10"
              >
                <Sun className="mb-2 h-6 w-6" />
                <span className="text-sm font-medium">Light</span>
              </Label>
            </div>
            <div>
              <RadioGroupItem value="dark" id="dark" className="peer sr-only" />
              <Label
                htmlFor="dark"
                className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-border bg-secondary/30 p-4 transition-all peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/10"
              >
                <Moon className="mb-2 h-6 w-6" />
                <span className="text-sm font-medium">Dark</span>
              </Label>
            </div>
            <div>
              <RadioGroupItem value="system" id="system" className="peer sr-only" />
              <Label
                htmlFor="system"
                className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-border bg-secondary/30 p-4 transition-all peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/10"
              >
                <Monitor className="mb-2 h-6 w-6" />
                <span className="text-sm font-medium">System</span>
              </Label>
            </div>
          </RadioGroup>
        </CardContent>
      </Card>

      <Card className="border-border/50 bg-card/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Type className="h-5 w-5" /> Code Editor
          </CardTitle>
          <CardDescription>Customize your coding environment</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="font">Editor Font</Label>
            <Select defaultValue="jetbrains">
              <SelectTrigger id="font">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="jetbrains">JetBrains Mono</SelectItem>
                <SelectItem value="fira">Fira Code</SelectItem>
                <SelectItem value="source">Source Code Pro</SelectItem>
                <SelectItem value="monaco">Monaco</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="fontSize">Font Size</Label>
            <Select defaultValue="14">
              <SelectTrigger id="fontSize">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="12">12px</SelectItem>
                <SelectItem value="14">14px</SelectItem>
                <SelectItem value="16">16px</SelectItem>
                <SelectItem value="18">18px</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="editorTheme">Editor Theme</Label>
            <Select defaultValue="ocean">
              <SelectTrigger id="editorTheme">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ocean">Ocean Deep (Default)</SelectItem>
                <SelectItem value="dracula">Dracula</SelectItem>
                <SelectItem value="monokai">Monokai</SelectItem>
                <SelectItem value="github">GitHub Dark</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-foreground">Line Numbers</p>
              <p className="text-sm text-muted-foreground">Show line numbers in editor</p>
            </div>
            <Switch defaultChecked />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-foreground">Minimap</p>
              <p className="text-sm text-muted-foreground">Show code minimap</p>
            </div>
            <Switch />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-foreground">Auto-save</p>
              <p className="text-sm text-muted-foreground">Automatically save your code</p>
            </div>
            <Switch defaultChecked />
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/50 bg-card/50">
        <CardHeader>
          <CardTitle>Accessibility</CardTitle>
          <CardDescription>Make the platform work better for you</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-foreground">Reduce Motion</p>
              <p className="text-sm text-muted-foreground">Minimize animations and transitions</p>
            </div>
            <Switch />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-foreground">High Contrast</p>
              <p className="text-sm text-muted-foreground">Increase color contrast for better visibility</p>
            </div>
            <Switch />
          </div>
        </CardContent>
      </Card>

      <Button>Save Appearance</Button>
    </div>
  )
}
