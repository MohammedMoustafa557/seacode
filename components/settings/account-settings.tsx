"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { AlertTriangle, Key, Shield, Smartphone, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { updatePassword } from "@/app/settings/actions"
import { getMFAStatus, unenrollMFA } from "@/app/settings/mfa-actions"
import { MFASetupDialog } from "@/components/settings/mfa-setup-dialog"

export function AccountSettings({ email }: { email?: string }) {
  // 1. حالات الـ Password
  const [passLoading, setPassLoading] = useState(false)

  // 2. حالات الـ 2FA
  const [mfaEnabled, setMfaEnabled] = useState(false)
  const [factorId, setFactorId] = useState<string | null>(null)
  const [showSetup, setShowSetup] = useState(false)
  const [mfaLoading, setMfaLoading] = useState(true)

  // --- Effect: جلب حالة المصادقة الثنائية عند التحميل ---
  useEffect(() => {
    async function checkMFA() {
      try {
        const status = await getMFAStatus()
        console.log("MFA Status form Server:", status)
        setMfaEnabled(status.isEnabled)
        setFactorId(status.factorId)
      } catch (e) {
        console.error("Failed to fetch MFA status")
      } finally {
        setMfaLoading(false)
      }
    }
    checkMFA()
  }, [])

  // --- Handlers: معالجة تغيير الباسورد ---
  async function handlePasswordUpdate(formData: FormData) {
    setPassLoading(true)
    try {
      await updatePassword(formData)
      toast.success("Password updated successfully")
      // تفريغ الحقول يدوياً أو تركها كما هي
      const form = document.querySelector('form') as HTMLFormElement
      form?.reset()
    } catch (error: any) {
      toast.error(error.message || "Failed to update password")
    } finally {
      setPassLoading(false)
    }
  }

  // --- Handlers: معالجة تشغيل/إيقاف 2FA ---
  const handleToggleMFA = async (checked: boolean) => {
    if (checked) {
      // تشغيل: نفتح النافذة
      setShowSetup(true)
    } else {
      // إيقاف: نلغي الربط
      if (!factorId) return
      
      const confirmDisable = window.confirm("Are you sure you want to disable 2FA? Your account will be less secure.")
      if (!confirmDisable) return

      try {
        setMfaLoading(true) // إظهار تحميل مؤقت مكان السويتش
        await unenrollMFA(factorId)
        setMfaEnabled(false)
        setFactorId(null)
        toast.success("Two-Factor Authentication disabled")
      } catch (error) {
        toast.error("Failed to disable MFA")
      } finally {
        setMfaLoading(false)
      }
    }
  }

  return (
    <div className="space-y-6">
      
      {/* 1. قسم الإيميل */}
      <Card className="border-border/50 bg-card/50">
        <CardHeader>
          <CardTitle>Email Address</CardTitle>
          <CardDescription>Manage your email settings</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <p className="font-medium text-foreground">{email || "Loading..."}</p>
              <p className="text-sm text-muted-foreground">Primary email address</p>
            </div>
            <Badge variant="outline" className="bg-green-500/10 text-green-500 border-green-500/30">
              Verified
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* 2. قسم الباسورد */}
      <form action={handlePasswordUpdate}>
        <Card className="border-border/50 bg-card/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Key className="h-5 w-5" /> Password
            </CardTitle>
            <CardDescription>Update your password</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="newPassword">New Password</Label>
              <Input id="newPassword" name="newPassword" type="password" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm New Password</Label>
              <Input id="confirmPassword" name="confirmPassword" type="password" required />
            </div>
            <Button type="submit" disabled={passLoading}>
              {passLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              {passLoading ? "Updating..." : "Update Password"}
            </Button>
          </CardContent>
        </Card>
      </form>

      {/* 3. قسم المصادقة الثنائية (2FA) */}
      <Card className="border-border/50 bg-card/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" /> Two-Factor Authentication
          </CardTitle>
          <CardDescription>Add an extra layer of security to your account</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {/* أيقونة متغيرة اللون حسب الحالة */}
              <div className={`flex h-10 w-10 items-center justify-center rounded-full ${mfaEnabled ? 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400' : 'bg-muted text-muted-foreground'}`}>
                <Smartphone className="h-5 w-5" />
              </div>
              <div>
                <p className="font-medium text-foreground">Authenticator App</p>
                <p className="text-sm text-muted-foreground">
                  {mfaEnabled 
                    ? "Your account is protected with 2FA." 
                    : "Use an app like Google Authenticator."}
                </p>
              </div>
            </div>
            
            {/* عرض لودر أثناء جلب الحالة أو السويتش */}
            {mfaLoading ? (
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            ) : (
              <Switch 
                checked={mfaEnabled} 
                onCheckedChange={handleToggleMFA}
              />
            )}
          </div>
        </CardContent>
      </Card>

      {/* 4. قسم الخطر (حذف الحساب) */}
      <Card className="border-destructive/50 bg-destructive/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5" /> Danger Zone
          </CardTitle>
          <CardDescription>Irreversible account actions</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-foreground">Delete Account</p>
              <p className="text-sm text-muted-foreground">Permanently delete your account and all data</p>
            </div>
            <Button variant="destructive">Delete Account</Button>
          </div>
        </CardContent>
      </Card>

      {/* 5. نافذة تفعيل الـ MFA (مخفية تظهر عند الحاجة) */}
      <MFASetupDialog 
        open={showSetup} 
        onOpenChange={setShowSetup} 
        onSuccess={() => {
          setMfaEnabled(true)
          // إعادة تحميل الحالة لجلب الـ factorId الجديد وتحديث الواجهة
          setMfaLoading(true)
          getMFAStatus().then(s => {
            setFactorId(s.factorId)
            setMfaLoading(false)
          })
        }}
      />

    </div>
  )
}