import React, { useState } from "react";
import { Link } from "wouter";
import { Search, Plus, Building2, Shield, MoreHorizontal, Pencil, Trash2, Users, FileSpreadsheet } from "lucide-react";
import { ImportStaffModal } from "@/components/ImportStaffModal";
import { useListUsers, getListUsersQueryKey, useDeleteUser, useListDepartments, getListDepartmentsQueryKey, useListRoles, getListRolesQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

const ku: React.CSSProperties = { fontFamily: "'Noto Kufi Arabic', sans-serif" };


export default function StaffList() {
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState<string>("all");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();
  const isSystemAdmin = !!user?.is_system_admin;

  const queryParams = {
    ...(search && { search }),
    ...(deptFilter !== "all" && { department_id: Number(deptFilter) }),
    ...(roleFilter !== "all" && { role_id: Number(roleFilter) }),
  };

  const { data: users, isLoading, refetch } = useListUsers(queryParams, { query: { enabled: true, queryKey: getListUsersQueryKey(queryParams) } });
  const { data: departments } = useListDepartments({ query: { queryKey: getListDepartmentsQueryKey() } });
  const { data: roles } = useListRoles({ query: { queryKey: getListRolesQueryKey() } });

  const deleteMutation = useDeleteUser({
    mutation: {
      onSuccess: () => {
        toast({ title: "فەرمانبەرەکە بە سەرکەوتوویی سڕایەوە." });
        refetch();
        setDeleteId(null);
      },
      onError: (err: any) => {
        toast({ title: "هەڵە لە سڕینەوە.", description: err.message, variant: "destructive" });
        setDeleteId(null);
      }
    }
  });

  return (
    <div className="space-y-6" data-testid="page-staff-list" style={ku}>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-blue-500/10 p-2.5">
            <Users className="h-6 w-6 text-blue-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">لیستی فەرمانبەران</h1>
            <p className="text-sm text-muted-foreground mt-0.5">بەڕێوەبردنی فەرمانبەران، هۆبەکان، و ڕۆڵەکان.</p>
          </div>
        </div>
        {isSystemAdmin && (
          <div className="flex items-center gap-2">
            <Button variant="outline" className="gap-2 border-emerald-500/30 text-emerald-600 hover:bg-emerald-500/10" onClick={() => setImportOpen(true)}>
              <FileSpreadsheet className="h-4 w-4" />
              هاوردەکردن لە ئیکسڵەوە
            </Button>
            <Button asChild className="bg-blue-600 hover:bg-blue-700 text-white gap-2 shadow-sm">
              <Link href="/staff/new">
                <Plus className="h-4 w-4" />
                زیادکردنی فەرمانبەری نوێ
              </Link>
            </Button>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 p-4 bg-card border border-border rounded-xl shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="گەڕان بە ناو، ئیمەیڵ، یان ناوی بەکارهێنەر..."
            className="pr-9 text-right bg-background"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={ku}
          />
        </div>
        <Select value={deptFilter} onValueChange={setDeptFilter}>
          <SelectTrigger className="w-full sm:w-[190px] bg-background" style={ku}>
            <Building2 className="h-4 w-4 ml-2 text-emerald-600" />
            <SelectValue placeholder="هۆبە" />
          </SelectTrigger>
          <SelectContent style={ku}>
            <SelectItem value="all">هەموو هۆبەکان</SelectItem>
            {departments?.map(dept => (
              <SelectItem key={dept.id} value={dept.id.toString()}>{dept.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-full sm:w-[190px] bg-background" style={ku}>
            <Shield className="h-4 w-4 ml-2 text-violet-600" />
            <SelectValue placeholder="ڕۆڵ" />
          </SelectTrigger>
          <SelectContent style={ku}>
            <SelectItem value="all">هەموو ڕۆڵەکان</SelectItem>
            {roles?.map(role => (
              <SelectItem key={role.id} value={role.id.toString()}>{role.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="border border-border rounded-xl bg-card overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-muted-foreground text-xs border-b border-border">
              <tr>
                <th className="px-4 py-3.5 font-medium text-right whitespace-nowrap">#</th>
                <th className="px-4 py-3.5 font-medium text-right whitespace-nowrap">ناوی چوارى</th>
                <th className="px-4 py-3.5 font-medium text-right whitespace-nowrap">کۆدی فەرمانبەر</th>
                <th className="px-4 py-3.5 font-medium text-right whitespace-nowrap">ژمارەى کەسى (UPN)</th>
                <th className="px-4 py-3.5 font-medium text-right whitespace-nowrap">مۆبایل</th>
                <th className="px-4 py-3.5 font-medium text-right whitespace-nowrap">پۆست</th>
                <th className="px-4 py-3.5 font-medium text-right whitespace-nowrap">هۆبە</th>
                <th className="px-4 py-3.5 font-medium text-right whitespace-nowrap">بڕوانامە</th>
                <th className="px-4 py-3.5 font-medium text-right whitespace-nowrap">پیشە</th>
                <th className="px-4 py-3.5 font-medium text-right whitespace-nowrap">جۆرى پیشە</th>
                <th className="px-4 py-3.5 font-medium text-right whitespace-nowrap">پسپۆڕى</th>
                <th className="px-4 py-3.5 font-medium text-right whitespace-nowrap">کردارەکان</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr><td colSpan={12} className="px-5 py-14 text-center text-muted-foreground">چاوەڕێ بکە...</td></tr>
              ) : !users?.length ? (
                <tr>
                  <td colSpan={12} className="px-5 py-14 text-center">
                    <Users className="h-10 w-10 text-muted-foreground/30 mx-auto mb-2" />
                    <p className="text-muted-foreground">هیچ فەرمانبەرێک نەدۆزرایەوە!</p>
                  </td>
                </tr>
              ) : (
                users.map((user, index) => (
                  <tr key={user.id} className="hover:bg-muted/30 transition-colors group">
                    <td className="px-4 py-3 text-muted-foreground text-right text-xs">{index + 1}</td>

                    {/* ناوی چوارى */}
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="font-semibold text-foreground text-sm">{user.full_name}</div>
                      <div className="text-[10px] text-muted-foreground mt-0.5">{user.email}</div>
                    </td>

                    {/* کۆدی فەرمانبەر */}
                    <td className="px-4 py-3 text-right">
                      <span className="font-mono text-xs px-2 py-0.5 rounded bg-muted text-muted-foreground">
                        {user.username?.toUpperCase()}
                      </span>
                    </td>

                    {/* UPN */}
                    <td className="px-4 py-3 text-right">
                      <span className="font-mono text-xs text-foreground/80">
                        {(user as any).upn || <span className="text-muted-foreground/50 italic text-[11px]">—</span>}
                      </span>
                    </td>

                    {/* مۆبایل */}
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <span className="text-xs font-mono text-foreground/80">
                        {(user as any).phone || <span className="text-muted-foreground/50 italic text-[11px]">—</span>}
                      </span>
                    </td>

                    {/* پۆست */}
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {(user as any).position ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-blue-500/10 text-blue-700 border border-blue-500/20 whitespace-nowrap">
                          {(user as any).position}
                        </span>
                      ) : <span className="text-muted-foreground/50 italic text-[11px]">—</span>}
                    </td>

                    {/* هۆبە */}
                    <td className="px-4 py-3 text-right">
                      {user.department_name ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-emerald-500/10 text-emerald-700 border border-emerald-500/20 whitespace-nowrap">
                          {user.department_name}
                        </span>
                      ) : (
                        <span className="text-[11px] text-muted-foreground/50 italic">بێ هۆبە</span>
                      )}
                    </td>

                    {/* بڕوانامە */}
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {(user as any).qualification ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-amber-500/10 text-amber-700 border border-amber-500/20 whitespace-nowrap">
                          {(user as any).qualification}
                        </span>
                      ) : <span className="text-muted-foreground/50 italic text-[11px]">—</span>}
                    </td>

                    {/* پیشە */}
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <span className="text-xs text-foreground/80 whitespace-nowrap">
                        {(user as any).profession || <span className="text-muted-foreground/50 italic text-[11px]">—</span>}
                      </span>
                    </td>

                    {/* جۆرى پیشە */}
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <span className="text-xs text-foreground/80 whitespace-nowrap">
                        {(user as any).profession_type || <span className="text-muted-foreground/50 italic text-[11px]">—</span>}
                      </span>
                    </td>

                    {/* پسپۆڕى */}
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {(user as any).specialization ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-violet-500/10 text-violet-700 border border-violet-500/20 whitespace-nowrap">
                          {(user as any).specialization}
                        </span>
                      ) : <span className="text-muted-foreground/50 italic text-[11px]">—</span>}
                    </td>

                    {/* کردارەکان */}
                    <td className="px-4 py-3 text-right">
                      {isSystemAdmin ? (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="کردارەکان">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" style={ku}>
                            <DropdownMenuItem asChild>
                              <Link href={`/staff/${user.id}`} className="flex items-center cursor-pointer">
                                <Pencil className="ml-2 h-4 w-4 text-blue-500" />
                                دەستکاری
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-destructive focus:text-destructive focus:bg-destructive/10"
                              onClick={() => setDeleteId(user.id)}
                            >
                              <Trash2 className="ml-2 h-4 w-4" />
                              سڕینەوە
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {users && users.length > 0 && (
          <div className="px-5 py-3 border-t border-border bg-muted/20 text-xs text-muted-foreground text-right">
            کۆی {users.length} فەرمانبەر
          </div>
        )}
      </div>

      <ImportStaffModal open={importOpen} onClose={() => setImportOpen(false)} onImported={() => { refetch(); setImportOpen(false); }} />

      <AlertDialog open={deleteId !== null} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent style={ku}>
          <AlertDialogHeader>
            <AlertDialogTitle>دڵنیایت لە سڕینەوە؟</AlertDialogTitle>
            <AlertDialogDescription>
              ئەم کردارە گەڕانەوەی نییە. فەرمانبەرەکە بە تەواوی لە سیستەم دەسڕێتەوە.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row-reverse gap-2">
            <AlertDialogCancel style={ku}>پاشگەزبوونەوە</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteId && deleteMutation.mutate({ id: deleteId })}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteMutation.isPending}
              style={ku}
            >
              {deleteMutation.isPending ? "چاوەڕێ بکە..." : "سڕینەوە"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
