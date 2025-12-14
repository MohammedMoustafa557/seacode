"use client"

import { useState, useEffect } from "react"
import { QRCodeSVG } from "qrcode.react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { enrollMFA, verifyMFA } from "@/app/settings/mfa-actions"
import { Loader2, Copy } from "lucide-react"
import { toast } from "sonner"

interface MFASetupDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function MFASetupDialog({ open, onOpenChange, onSuccess }: MFASetupDialogProps) {
  const [step, setStep] = useState<'loading' | 'qr' | 'verify'>('loading')
  const [factorId, setFactorId] = useState<string>("")
  const [qrCodeUri, setQrCodeUri] = useState<string>("")
  const [secret, setSecret] = useState<string>("")
  const [verifyCode, setVerifyCode] = useState("")
  const [loading, setLoading] = useState(false)

  // بدء العملية عند فتح النافذة
  useEffect(() => {
    let mounted = true;

    const startEnrollment = async () => {
      try {
        if (factorId) return;

        setStep('loading')
        const data = await enrollMFA()
        
        if (mounted) {
          setFactorId(data.id)
          setQrCodeUri(data.totp.uri)
          setSecret(data.totp.secret)
          setStep('qr')
        }
      } catch (error) {
        if (mounted) {
          toast.error("Failed to start MFA setup")
          onOpenChange(false)
        }
      }
    }

    if (open && !factorId) {
      startEnrollment()
    }

    return () => { mounted = false }
  }, [open, factorId, onOpenChange])

  // تصفير الحالة عند الغلق
  useEffect(() => {
    if (!open) {
      const timer = setTimeout(() => {
        setStep('loading')
        setFactorId("")
        setQrCodeUri("")
        setSecret("")
        setVerifyCode("")
      }, 300)
      return () => clearTimeout(timer)
    }
  }, [open])

  const handleVerify = async () => {
    setLoading(true)
    try {
      await verifyMFA(factorId, verifyCode)
      toast.success("Two-Factor Authentication enabled!")
      onSuccess()
      onOpenChange(false)
    } catch (error) {
      toast.error("Invalid code. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const copySecret = () => {
    navigator.clipboard.writeText(secret)
    toast.success("Secret copied to clipboard")
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Setup Two-Factor Authentication</DialogTitle>
          
          {/* ✅ التعديل هنا: أضفنا asChild وغيرنا المحتوى لـ div */}
          <DialogDescription asChild>
            <div className="text-sm text-muted-foreground">
              Protect your account by linking a mobile authenticator app.
            </div>
          </DialogDescription>
          
        </DialogHeader>

        {step === 'loading' && (
          <div className="flex justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        )}

        {step === 'qr' && (
          <div className="space-y-6 py-4">
            <div className="flex flex-col items-center justify-center space-y-4">
              <div className="rounded-lg border bg-white p-4">
                <QRCodeSVG value={qrCodeUri} size={180} />
              </div>
              <div className="text-center text-sm text-muted-foreground">
                <p>Scan this QR code with your authenticator app</p>
                <p>(Google Authenticator, Authy, etc.)</p>
              </div>
            </div>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">Or enter code manually</span>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <Input readOnly value={secret} className="font-mono text-xs" />
              <Button size="icon" variant="outline" onClick={copySecret}>
                <Copy className="h-4 w-4" />
              </Button>
            </div>

            <div className="space-y-2">
              <Label htmlFor="code">Verify Code</Label>
              <Input
                id="code"
                placeholder="Enter 6-digit code"
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value.slice(0, 6))}
                className="text-center text-lg tracking-widest"
              />
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleVerify} disabled={verifyCode.length !== 6 || loading}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Verify & Activate
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}