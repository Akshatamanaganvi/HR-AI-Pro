// frontend/src/pages/Payroll.tsx
import React, { useEffect, useState } from "react";
import axios from "axios";
import { useAuth } from "../contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";
import { Badge } from "../components/ui/badge";

interface PayrollRecord {
  id: number;
  employeeId?: number;
  employeeName: string;
  departmentName: string;
  periodStart: string;
  periodEnd: string;
  netPay: number;
  status: string;
  bonus: number;
}

const Payroll: React.FC = () => {
  const { token, user } = useAuth();
  const [payrolls, setPayrolls] = useState<PayrollRecord[]>([]);
  const [totalBonus, setTotalBonus] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const canManage = user?.role === "admin" || user?.role === "hr";

  useEffect(() => {
    if (!token) return;

    const fetchPayrolls = async () => {
      setLoading(true);
      try {
        const res = await axios.get("http://127.0.0.1:5000/api/payrolls/", {
          headers: { Authorization: `Bearer ${token}` },
        });

        // API returns { payrolls: [...], totalBonus: N } per backend
        const data = res.data || {};
        const raw = data.payrolls ?? [];
        // normalize keys if backend varies
        const normalized: PayrollRecord[] = raw.map((r: any) => ({
          id: r.id,
          employeeId: r.employeeId ?? r.employee_id,
          employeeName: r.employeeName ?? r.employee_name ?? "",
          departmentName: r.departmentName ?? r.department_name ?? "",
          periodStart: r.periodStart ?? r.period_start ?? "",
          periodEnd: r.periodEnd ?? r.period_end ?? "",
          netPay: Number(r.netPay ?? r.net_pay ?? 0),
          status: r.status ?? "Pending",
          bonus: Number(r.bonus ?? 0),
        }));

        setPayrolls(normalized);
        setTotalBonus(Number(data.totalBonus ?? normalized.reduce((s, p) => s + (p.bonus || 0), 0)));
        setError(null);
      } catch (err: any) {
        console.error("fetchPayrolls error:", err);
        setError(err.response?.data?.error ?? "Failed to fetch payrolls");
      } finally {
        setLoading(false);
      }
    };

    fetchPayrolls();
  }, [token]);

  const formatMonth = (iso: string) => {
    if (!iso) return "";
    const d = new Date(iso);
    return d.toLocaleString(undefined, { month: "long", year: "numeric" });
  };

  // Map backend status -> allowed Badge variants ("default" | "secondary" | "destructive" | "outline")
  const getBadgeVariant = (status: string) => {
    switch ((status || "").toLowerCase()) {
      case "paid":
        return "default";
      case "pending":
        return "secondary";
      case "processing":
        return "destructive";
      default:
        return "outline";
    }
  };

  // summary metrics (based on currently returned payrolls)
  const totalPayroll = payrolls.reduce((s, p) => s + (p.netPay || 0), 0);
  const avgSalary = payrolls.length ? totalPayroll / payrolls.length : 0;
  const processedCount = payrolls.filter((p) => p.status.toLowerCase() === "paid").length;

  return (
    <div className="space-y-6 p-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Payroll Management</h1>
          <p className="text-sm text-muted-foreground">Manage employee payroll</p>
        </div>
        {canManage && (
          <button className="px-3 py-2 bg-blue-600 text-white rounded">Generate Report</button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader><CardTitle>Total Payroll</CardTitle></CardHeader>
          <CardContent>${totalPayroll.toFixed(2)}</CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Average Salary</CardTitle></CardHeader>
          <CardContent>${avgSalary.toFixed(2)}</CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Total Bonus</CardTitle></CardHeader>
          <CardContent>${totalBonus.toFixed(2)}</CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Processed</CardTitle></CardHeader>
          <CardContent>{processedCount}/{payrolls.length}</CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Payroll Records</CardTitle></CardHeader>
        <CardContent>
          {loading ? (
            <p>Loading payrolls...</p>
          ) : error ? (
            <p className="text-red-500">{error}</p>
          ) : payrolls.length === 0 ? (
            <p>No payroll records available.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Month</TableHead>
                  <TableHead>Net Salary</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Bonus</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payrolls.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>{p.employeeName}</TableCell>
                    <TableCell>{p.departmentName}</TableCell>
                    <TableCell>{formatMonth(p.periodStart)}</TableCell>
                    <TableCell>${p.netPay.toFixed(2)}</TableCell>
                    <TableCell><Badge variant={getBadgeVariant(p.status)}>{p.status}</Badge></TableCell>
                    <TableCell>${(p.bonus || 0).toFixed(2)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Payroll;

