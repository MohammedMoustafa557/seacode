"use client"

import { useState, useEffect } from "react"
import { getEventRegistrations } from "@/actions/events"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Users, Download } from "lucide-react"
import { toast } from "sonner"
import { format } from "date-fns"

export function EventLeadsModal({ eventId }: { eventId: string }) {
  const [open, setOpen] = useState(false)
  const [registrations, setRegistrations] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (open) {
      loadRegistrations()
    }
  }, [open, eventId])

  async function loadRegistrations() {
    try {
      setIsLoading(true)
      const data = await getEventRegistrations(eventId)
      setRegistrations(data)
    } catch (error) {
      toast.error("Failed to load registrations")
    } finally {
      setIsLoading(false)
    }
  }

  function exportToCsv() {
    if (registrations.length === 0) return

    const headers = ["Name", "Email", "Phone", "Attended", "Registered At"]
    const rows = registrations.map(reg => [
      reg.guest_name,
      reg.guest_email,
      reg.guest_phone || "-",
      reg.attended ? "Yes" : "No",
      new Date(reg.created_at).toLocaleString()
    ])

    const csvContent = "data:text/csv;charset=utf-8,"
      + [headers.join(","), ...rows.map(e => e.join(","))].join("\n")

    const encodedUri = encodeURI(csvContent)
    const link = document.createElement("a")
    link.setAttribute("href", encodedUri)
    link.setAttribute("download", `event_leads_${eventId}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="w-full gap-2 rounded-xl">
          <Users className="h-4 w-4" /> View Leads
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl rounded-[2rem] bg-background/95 backdrop-blur-md">
        <DialogHeader className="flex flex-row items-center justify-between">
          <DialogTitle>Registered Leads</DialogTitle>
          <Button variant="outline" size="sm" onClick={exportToCsv} className="gap-2 mr-6 rounded-xl">
            <Download className="h-4 w-4" /> Export CSV
          </Button>
        </DialogHeader>

        <div className="mt-4 max-h-[60vh] overflow-y-auto rounded-xl border border-border/40">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Attended</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8">Loading...</TableCell>
                </TableRow>
              ) : registrations.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No leads yet.</TableCell>
                </TableRow>
              ) : (
                registrations.map((reg) => (
                  <TableRow key={reg.id}>
                    <TableCell className="font-medium">{reg.guest_name}</TableCell>
                    <TableCell>{reg.guest_email}</TableCell>
                    <TableCell>{reg.guest_phone || "-"}</TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded-full text-xs ${reg.attended ? 'bg-green-500/10 text-green-500' : 'bg-secondary text-muted-foreground'}`}>
                        {reg.attended ? "Yes" : "No"}
                      </span>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {format(new Date(reg.created_at), 'MMM d, yyyy')}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </DialogContent>
    </Dialog>
  )
}
