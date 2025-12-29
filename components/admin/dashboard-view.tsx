"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import {
  Check,
  X,
  Loader2,
  DollarSign,
  Users,
  AlertCircle,
  Activity,
  CreditCard,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import Link from "next/link";

export function AdminDashboardView() {
  const [pendingEnrollments, setPendingEnrollments] = useState<any[]>([]);
  const [stats, setStats] = useState({ revenue: 0, students: 0, pending: 0 });
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data: pending, error: pendingError } = await supabase.rpc(
          "get_pending_enrollments_for_admin"
      );
      if (pendingError) throw pendingError;
      setPendingEnrollments(pending || []);

      const { count: studentsCount } = await supabase
          .from("profiles")
          .select("*", { count: "exact", head: true })
          .eq("role", "student");

      const { data: totalRevenue, error: revenueError } = await supabase.rpc(
          "get_total_revenue"
      );
      if (revenueError) throw revenueError;

      setStats({
        revenue: totalRevenue || 0,
        students: studentsCount || 0,
        pending: pending?.length || 0,
      });
    } catch (error: any) {
      console.error("Error fetching data:", error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // نسخة مخصصة لكشف الأخطاء
  const handleAction = async (id: string, action: "approve" | "reject", itemType: string) => {
    // 1. طباعة البيانات اللي رايحة للسيرفر عشان نتأكد إنها صح
    console.log("🚀 Starting Action:", { id, action, itemType });

    if (!id || !itemType) {
      alert("❌ خطأ: بيانات غير مكتملة. الـ ID أو النوع مفقود.");
      return;
    }

    try {
      const newStatus = action === "approve" ? "active" : "rejected";

      console.log(`📡 Sending request to DB... Status: ${newStatus}`);

      // استدعاء الدالة
      const { data, error } = await supabase.rpc("admin_update_enrollment_status", {
        target_id: id,
        item_type: itemType,
        new_status: newStatus
      });

      // 2. لو في خطأ من Supabase، اظهره في رسالة واضحة
      if (error) {
        console.error("🔥 SUPABASE ERROR:", error);
        alert(`❌ فشل التحديث: \n${error.message}\n${error.details || ''}`);
        return;
      }

      console.log("✅ Success! Database updated.");

      toast({
        title: "تم بنجاح",
        description: `تم تغيير الحالة إلى ${newStatus}`,
        className: "bg-green-600 text-white",
      });

      // تحديث الواجهة
      setPendingEnrollments((prev) => prev.filter((e) => e.id !== id));
      setStats((prev) => ({ ...prev, pending: prev.pending - 1 }));

      if (action === "approve") fetchData();

    } catch (err: any) {
      console.error("💥 CATCH ERROR:", err);
      alert(`❌ خطأ غير متوقع: ${err.message}`);
    }
  };

  if (loading)
    return (
        <div className="flex h-[80vh] items-center justify-center">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
        </div>
    );

  return (
      <div className="space-y-6 p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Admin Dashboard
            </h1>
            <p className="text-muted-foreground">
              Overview of your academy's performance and tasks.
            </p>
          </div>
          <div className="flex gap-2">
            <Button asChild variant="outline">
              <Link href="/courses">View All Courses</Link>
            </Button>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Pending Approvals
              </CardTitle>
              <AlertCircle className="h-4 w-4 text-yellow-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-600">
                {stats.pending}
              </div>
              <p className="text-xs text-muted-foreground">
                Requires attention
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Students
              </CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.students}</div>
              <p className="text-xs text-muted-foreground">Active learners</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Total Revenue
              </CardTitle>
              <DollarSign className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                ${stats.revenue.toLocaleString()}
              </div>
              <p className="text-xs text-muted-foreground">
                Estimated earnings
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <Card className="h-full">
              <CardHeader>
                <CardTitle>Pending Payments Verification</CardTitle>
                <CardDescription>
                  Review manual payment receipts from students.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {pendingEnrollments.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 text-muted-foreground bg-muted/20 rounded-lg border border-dashed">
                      <Check className="h-10 w-10 mb-2 text-green-500 opacity-50" />
                      <p>All caught up! No pending requests.</p>
                    </div>
                ) : (
                    <div className="rounded-md border overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Student</TableHead>
                            <TableHead>Item</TableHead>
                            <TableHead>Transaction</TableHead>
                            <TableHead className="text-right">Action</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {pendingEnrollments.map((item) => (
                              <TableRow key={item.id}>
                                <TableCell>
                                  <div className="font-medium">
                                    {item.user_name || "Unknown"}
                                  </div>
                                  <div className="text-xs text-muted-foreground">
                                    {item.user_email}
                                  </div>
                                  <div className="text-[10px] text-muted-foreground mt-1">
                                    {new Date(item.created_at).toLocaleDateString()}
                                  </div>
                                </TableCell>
                                <TableCell>
                                  {item.item_type === "track" ? (
                                      <>
                                        <Badge
                                            variant="secondary"
                                            className="mb-1 bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-300"
                                        >
                                          Track
                                        </Badge>
                                        <div className="text-sm font-medium text-purple-600 dark:text-purple-400">
                                          {item.item_title}
                                        </div>
                                        <div className="text-xs">
                                          <span className="font-semibold text-purple-600 dark:text-purple-400">
                                            ${item.item_price?.toFixed(2) || "0.00"}
                                          </span>
                                        </div>
                                      </>
                                  ) : (
                                      <>
                                        <Badge variant="secondary" className="mb-1">
                                          Course
                                        </Badge>
                                        <div className="text-sm font-medium text-primary">
                                          {item.item_title}
                                        </div>
                                        <div className="text-xs text-muted-foreground">
                                          ${item.item_price?.toFixed(2) || "0.00"}
                                        </div>
                                      </>
                                  )}
                                </TableCell>
                                <TableCell>
                                  <div className="flex flex-col gap-1">
                                    <Badge variant="outline" className="w-fit font-mono text-[10px]">
                                      {item.transaction_id || "N/A"}
                                    </Badge>
                                    <span className="text-[10px] text-muted-foreground">
                                    {item.payment_method}
                                </span>
                                  </div>
                                  {item.receipt_url && (
                                      <Dialog>
                                        <DialogTrigger asChild>
                                          <Button
                                              variant="link"
                                              size="sm"
                                              className="h-auto p-0 text-xs text-blue-600 mt-1"
                                          >
                                            View Receipt
                                          </Button>
                                        </DialogTrigger>
                                        <DialogContent className="max-w-xl">
                                          <img
                                              src={item.receipt_url}
                                              alt="Receipt"
                                              className="w-full h-full object-contain rounded-lg border max-h-[80vh]"
                                          />
                                        </DialogContent>
                                      </Dialog>
                                  )}
                                </TableCell>
                                <TableCell className="text-right">
                                  <div className="flex justify-end gap-2">
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                                        onClick={() => handleAction(item.id, "reject", item.item_type)}
                                    >
                                      <X className="h-4 w-4" />
                                    </Button>
                                    <Button
                                        size="sm"
                                        className="h-8 w-8 p-0 bg-green-600 hover:bg-green-700"
                                        onClick={() => handleAction(item.id, "approve", item.item_type)}
                                    >
                                      <Check className="h-4 w-4" />
                                    </Button>
                                  </div>
                                </TableCell>
                              </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                )}
              </CardContent>
            </Card>
          </div>
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>System Alerts</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start gap-3 rounded-lg border p-3 bg-yellow-50/50 dark:bg-yellow-900/10">
                  <Activity className="mt-0.5 h-4 w-4 text-yellow-600" />
                  <div className="space-y-1">
                    <p className="text-sm font-medium">New Assignments</p>
                    <p className="text-xs text-muted-foreground">
                      Check submissions page.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
  );
}