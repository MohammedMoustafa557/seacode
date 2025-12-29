"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Pencil, Trash2, Loader2 } from "lucide-react";
import { updateProject, deleteProject } from "@/app/portfolio/actions";
import { useToast } from "@/hooks/use-toast";

// مكون التعديل (Edit)
export function EditProjectDialog({ project }: { project: any }) {
    const [open, setOpen] = useState(false);
    const { toast } = useToast();

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary">
                    <Pencil className="h-4 w-4" />
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Edit Project</DialogTitle>
                </DialogHeader>
                <form
                    action={async (formData) => {
                        try {
                            await updateProject(formData);
                            setOpen(false);
                            toast({ title: "Updated", description: "Project updated successfully." });
                        } catch (e) {
                            toast({ variant: "destructive", title: "Error", description: "Failed to update." });
                        }
                    }}
                    className="grid gap-4 py-4"
                >
                    {/* حقل مخفي للـ ID */}
                    <input type="hidden" name="id" value={project.id} />

                    <div className="grid gap-2">
                        <Label>Project Title</Label>
                        <Input name="title" defaultValue={project.title} required />
                    </div>

                    <div className="grid gap-2">
                        <Label>Description</Label>
                        <Textarea name="description" defaultValue={project.description} required />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label>Image URL</Label>
                            <Input name="image" defaultValue={project.image_url} />
                        </div>
                        <div className="grid gap-2">
                            <Label>Tags (comma separated)</Label>
                            <Input name="tags" defaultValue={project.tags?.join(", ")} />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label>Github Link</Label>
                            <Input name="github" defaultValue={project.github_url} />
                        </div>
                        <div className="grid gap-2">
                            <Label>Demo Link</Label>
                            <Input name="demo" defaultValue={project.demo_url} />
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            name="featured"
                            id="featured-edit"
                            defaultChecked={project.is_featured}
                            className="h-4 w-4"
                        />
                        <Label htmlFor="featured-edit">Feature this project?</Label>
                    </div>

                    <Button type="submit">Save Changes</Button>
                </form>
            </DialogContent>
        </Dialog>
    );
}

// مكون الحذف (Delete)
export function DeleteProjectAlert({ projectId }: { projectId: string }) {
    const { toast } = useToast();

    return (
        <AlertDialog>
            <AlertDialogTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-red-600">
                    <Trash2 className="h-4 w-4" />
                </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                        This action cannot be undone. This will permanently delete your project.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                        className="bg-red-600 hover:bg-red-700"
                        onClick={async () => {
                            try {
                                await deleteProject(projectId);
                                toast({ title: "Deleted", description: "Project removed." });
                            } catch (e) {
                                toast({ variant: "destructive", title: "Error", description: "Failed to delete." });
                            }
                        }}
                    >
                        Delete
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}