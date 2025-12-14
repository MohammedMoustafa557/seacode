'use client'

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { addProject } from "@/app/portfolio/actions"

export function AddProjectDialog() {
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">Add Project +</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Add New Project</DialogTitle>
        </DialogHeader>
        <form action={async (formData) => {
            await addProject(formData);
            setOpen(false);
        }} className="grid gap-4 py-4">
          
          <div className="grid gap-2">
            <Label>Project Title</Label>
            <Input name="title" required placeholder="e.g. E-commerce App" />
          </div>
          
          <div className="grid gap-2">
            <Label>Description</Label>
            <Textarea name="description" required placeholder="Describe your project..." />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label>Image URL</Label>
              <Input name="image" placeholder="/placeholder.svg" />
            </div>
            <div className="grid gap-2">
               <Label>Tags (comma separated)</Label>
               <Input name="tags" placeholder="React, Next.js, CSS" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label>Github Link</Label>
              <Input name="github" placeholder="https://github.com/..." />
            </div>
            <div className="grid gap-2">
              <Label>Demo Link</Label>
              <Input name="demo" placeholder="https://vercel.com/..." />
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <input type="checkbox" name="featured" id="featured" className="h-4 w-4" />
            <Label htmlFor="featured">Feature this project?</Label>
          </div>

          <Button type="submit">Save Project</Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}