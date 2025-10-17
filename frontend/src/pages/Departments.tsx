import React, { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Building2, Plus, Search, Edit, Trash2, Users } from "lucide-react";
import api from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

interface Department {
  id: string;
  name: string;
  description?: string;
  head_employee_id?: number | null;
  head_employee_name?: string | null;
  employeeCount?: number;
  budget?: number;
  created_at?: string | null;
}

interface Employee {
  id: number;
  name: string;
}

const Departments: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();

  const [departments, setDepartments] = useState<Department[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState("");

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    head_employee_id: "",
    budget: "",
  });

  const canModify = user?.role === "admin" || user?.role === "hr";

  // Load all departments
  const loadDepartments = async () => {
    setLoading(true);
    try {
      const res = await api.get("/api/departments");
      const rows: any[] = res.data || [];
      const items: Department[] = rows.map((r) => ({
        id: String(r.id ?? ""),
        name: r.department_name ?? r.name ?? "",
        description: r.description ?? "",
        head_employee_id: r.head_employee_id ?? null,
        head_employee_name: r.head_employee_name ?? null,
        employeeCount: r.employee_count ?? 0,
        budget: r.budget ?? 0,
        created_at: r.created_at ?? null,
      }));
      setDepartments(items);
    } catch (err) {
      console.error("Failed to load departments", err);
      toast({ title: "Error", description: "Could not fetch departments", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  // Load employees for dropdown
  const loadEmployees = async () => {
    try {
      const res = await api.get("/api/employees");
      setEmployees(res.data || []);
    } catch (err) {
      console.error("Failed to load employees", err);
    }
  };

  useEffect(() => {
    loadDepartments();
    loadEmployees();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openAddDialog = () => {
    setEditingDept(null);
    setFormData({ name: "", description: "", head_employee_id: "", budget: "" });
    setIsAddOpen(true);
  };

  const openEdit = (dept: Department) => {
    setEditingDept(dept);
    setFormData({
      name: dept.name ?? "",
      description: dept.description ?? "",
      head_employee_id: dept.head_employee_id ? String(dept.head_employee_id) : "",
      budget: dept.budget ? String(dept.budget) : "",
    });
    setIsAddOpen(true);
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!formData.name.trim()) {
      toast({ title: "Validation", description: "Department name is required", variant: "destructive" });
      return;
    }

    try {
      const payload = {
        name: formData.name,
        description: formData.description,
        budget: formData.budget ? Number(formData.budget) : 0,
        head_employee_id: formData.head_employee_id ? Number(formData.head_employee_id) : null,
      };

      if (editingDept) {
        await api.put(`/api/departments/${editingDept.id}`, payload);
        toast({ title: "Updated", description: "Department updated successfully." });
      } else {
        await api.post("/api/departments", payload);
        toast({ title: "Created", description: "Department added successfully." });
      }
      setIsAddOpen(false);
      setEditingDept(null);
      await loadDepartments();
    } catch (err) {
      console.error("Save department failed", err);
      toast({ title: "Error", description: "Failed to save department", variant: "destructive" });
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this department?")) return;
    try {
      await api.delete(`/api/departments/${id}`);
      toast({ title: "Deleted", description: "Department deleted." });
      await loadDepartments();
    } catch (err) {
      console.error("Delete failed", err);
      toast({ title: "Delete failed", description: "Could not delete department.", variant: "destructive" });
    }
  };

  const filteredDepartments = departments.filter((dept) =>
    [dept.name, dept.head_employee_name].join(" ").toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Department Management</h1>
          <p className="text-muted-foreground">Manage organizational departments</p>
        </div>
        {canModify && (
          <Button className="gap-2" onClick={openAddDialog}>
            <Plus className="h-4 w-4" />
            Add Department
          </Button>
        )}
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Departments</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{departments.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Employees</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {departments.reduce((sum, d) => sum + (d.employeeCount ?? 0), 0)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Budget</CardTitle>
            <Badge variant="secondary">USD</Badge>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${(departments.reduce((sum, d) => sum + (d.budget ?? 0), 0) / 1000).toFixed(0)}K
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Avg Team Size</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {departments.length
                ? Math.round(departments.reduce((sum, d) => sum + (d.employeeCount ?? 0), 0) / departments.length)
                : 0}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search + Table */}
      <Card>
        <CardHeader>
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search departments..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Department</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Department Head</TableHead>
                <TableHead>Employees</TableHead>
                <TableHead>Budget</TableHead>
                {canModify && <TableHead>Actions</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredDepartments.map((dept) => (
                <TableRow key={dept.id}>
                  <TableCell className="font-medium">{dept.name}</TableCell>
                  <TableCell>{dept.description ?? "-"}</TableCell>
                  <TableCell>{dept.head_employee_name ?? "-"}</TableCell>
                  <TableCell>
                    <Badge variant="secondary">{dept.employeeCount ?? 0}</Badge>
                  </TableCell>
                  <TableCell>${((dept.budget ?? 0) / 1000).toFixed(0)}K</TableCell>
                  {canModify && (
                    <TableCell>
                      <div className="flex gap-2">
                        <Button variant="ghost" size="icon" onClick={() => openEdit(dept)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(dept.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Add / Edit Dialog */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingDept ? "Edit Department" : "Add New Department"}</DialogTitle>
          </DialogHeader>

          <form onSubmit={(e) => { e.preventDefault(); handleSave(); }} className="space-y-4">
            <div>
              <Label>Department Name</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>

            <div>
              <Label>Description</Label>
              <Input
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>

            <div>
              <Label>Department Head</Label>
              <select
                value={formData.head_employee_id}
                onChange={(e) => setFormData({ ...formData, head_employee_id: e.target.value })}
                className="w-full border rounded px-2 py-1"
              >
                <option value="">-- Select Department Head --</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name}
                  </option>
                ))}
              </select>
              <p className="text-xs text-muted-foreground">
                Select an existing employee to set as the department head.
              </p>
            </div>

            <div>
              <Label>Budget (optional)</Label>
              <Input
                type="number"
                value={formData.budget}
                onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => { setIsAddOpen(false); setEditingDept(null); }}>Cancel</Button>
              <Button type="submit">{editingDept ? "Update" : "Create"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Departments;
