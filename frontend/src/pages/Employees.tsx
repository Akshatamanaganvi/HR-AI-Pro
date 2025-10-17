// src/pages/Employees.tsx
import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, Edit, Trash2 } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import api from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface Employee {
  id: string;
  name: string;
  email: string;
  department?: string;
  role?: string;
  status?: "active" | "inactive";
  avatar?: string;
  department_id?: number;
}

interface Department {
  id: number;
  name: string;
}

const emptyForm = {
  name: "",
  email: "",
  department_id: "" as number | "",
  role: "",
  status: "active",
};

const Employees: React.FC = () => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [deptLoading, setDeptLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Record<string, any>>(emptyForm);

  const { toast } = useToast();
  const { user } = useAuth();

  // Fetch employees
  const loadEmployees = async () => {
    setLoading(true);
    try {
      const res = await api.get("/api/employees");
      const mapped = res.data.map((r: any) => ({
        id: String(r.id),
        name: r.name,
        email: r.email,
        department: r.department_name,
        department_id: r.department_id,
        role: r.role,
        status: r.status,
        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(r.name)}`,
      }));
      setEmployees(mapped);
    } catch (err) {
      console.error("Failed to fetch employees", err);
      toast({ title: "Error", description: "Failed to load employees.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  // Fetch departments
  const loadDepartments = async () => {
    setDeptLoading(true);
    try {
      const res = await api.get("/api/departments");
      setDepartments(res.data || []);
    } catch (err) {
      console.error("Failed to load departments", err);
      toast({ title: "Error", description: "Failed to load departments.", variant: "destructive" });
    } finally {
      setDeptLoading(false);
    }
  };

  useEffect(() => {
    loadEmployees();
    loadDepartments();
  }, []);

  // Open Add Employee modal
  const openAdd = async () => {
    setIsEditMode(false);
    setEditingId(null);
    setForm({ ...emptyForm });
    if (departments.length === 0) await loadDepartments();
    setIsOpen(true);
  };

  // Open Edit Employee modal
  const openEdit = async (emp: Employee) => {
    setIsEditMode(true);
    setEditingId(emp.id);
    setForm({
      name: emp.name,
      email: emp.email,
      department_id: emp.department_id ?? "",
      role: emp.role,
      status: emp.status,
    });
    if (departments.length === 0) await loadDepartments();
    setIsOpen(true);
  };

  // Save employee
  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!form.name || !form.email || !form.department_id) {
      toast({ title: "Validation", description: "Name, email and department are required.", variant: "destructive" });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name,
        email: form.email,
        department_id: form.department_id,
        role: form.role,
        status: form.status,
      };

      if (isEditMode && editingId) {
        await api.put(`/api/employees/${editingId}`, payload);
        toast({ title: "Updated", description: "Employee updated successfully." });
      } else {
        await api.post("/api/employees", payload);
        toast({ title: "Created", description: "Employee added successfully." });
      }

      setIsOpen(false);
      await loadEmployees();
    } catch (err) {
      console.error("Save error", err);
      toast({ title: "Error", description: "Failed to save employee.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  // Delete employee
  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this employee?")) return;
    try {
      await api.delete(`/api/employees/${id}`);
      toast({ title: "Deleted", description: "Employee deleted." });
      await loadEmployees();
    } catch (err) {
      console.error("Delete failed", err);
      toast({ title: "Delete failed", description: "Could not delete employee.", variant: "destructive" });
    }
  };

  const filteredEmployees = employees.filter(emp =>
    [emp.name, emp.email, emp.department].join(" ").toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Employee Management</h1>
        <div className="flex gap-3">
          <div className="relative">
            <Search className="absolute left-2 top-1/2 transform -translate-y-1/2" />
            <Input
              placeholder="Search employees..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="pl-8"
            />
          </div>
          <Button onClick={openAdd}><Plus /> Add Employee</Button>
        </div>
      </div>

      {/* Employee Table */}
      <Card>
        <CardHeader>
          <CardTitle>All Employees</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div>Loading employees...</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredEmployees.map(emp => (
                  <TableRow key={emp.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Avatar>
                          <AvatarImage src={emp.avatar} />
                          <AvatarFallback>{emp.name[0]}</AvatarFallback>
                        </Avatar>
                        {emp.name}
                      </div>
                    </TableCell>
                    <TableCell>{emp.email}</TableCell>
                    <TableCell>{emp.department}</TableCell>
                    <TableCell>{emp.role}</TableCell>
                    <TableCell>
                      <Badge variant={emp.status === "active" ? "default" : "secondary"}>{emp.status}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button size="icon" onClick={() => openEdit(emp)}><Edit /></Button>
                        {(user?.role === "admin" || user?.role === "hr") && <Button size="icon" variant="destructive" onClick={() => handleDelete(emp.id)}><Trash2 /></Button>}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredEmployees.length === 0 && <TableRow><TableCell colSpan={6}>No employees found.</TableCell></TableRow>}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Add/Edit Employee Dialog */}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{isEditMode ? "Edit Employee" : "Add Employee"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-2">
            <Input
              value={form.name}
              placeholder="Name"
              onChange={e => setForm(s => ({ ...s, name: e.target.value }))}
              required
            />
            <Input
              value={form.email}
              placeholder="Email"
              onChange={e => setForm(s => ({ ...s, email: e.target.value }))}
              required
            />
            <select
              value={form.department_id ?? ""}
              onChange={e => setForm(s => ({ ...s, department_id: Number(e.target.value) }))}
              required
              className="w-full border rounded px-2 py-1"
            >
              <option value="">{deptLoading ? "Loading departments..." : "Select Department"}</option>
              {departments.map(d => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
            <p className="text-xs text-muted-foreground">Select the department this employee belongs to.</p>

            <Input
              value={form.role}
              placeholder="Role"
              onChange={e => setForm(s => ({ ...s, role: e.target.value }))}
            />

            <select
              value={form.status}
              onChange={e => setForm(s => ({ ...s, status: e.target.value }))}
              className="w-full border rounded px-2 py-1"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>

            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setIsOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? "Saving..." : isEditMode ? "Update" : "Create"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Employees;
