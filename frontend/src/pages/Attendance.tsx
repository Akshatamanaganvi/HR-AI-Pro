import React, { useEffect, useState } from "react"; 
import { useAuth } from "@/contexts/AuthContext";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CheckCircle, Clock, XCircle, TrendingUp, RefreshCw } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

/** UI-facing record type */
interface AttendanceRecordUI {
  id: number | string;
  employeeId: number;
  employeeUserId?: number | null;
  manager_id?: number | null; // added for manager filtering
  employeeName: string;
  date: string;
  checkIn?: string | null;
  checkOut?: string | null;
  status: "Present" | "Absent" | "Late" | "Half-Day" | string;
  hours?: number | null;
}

/** Component */
const Attendance: React.FC = () => {
  const { user, token } = useAuth();
  const [records, setRecords] = useState<AttendanceRecordUI[]>([]);
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const isEmployee = user?.role === "employee";
  const isManager = user?.role === "manager";

  const chartData = [
    { month: "Jul", present: 92, absent: 8 },
    { month: "Aug", present: 88, absent: 12 },
    { month: "Sep", present: 95, absent: 5 },
    { month: "Oct", present: 90, absent: 10 },
    { month: "Nov", present: 93, absent: 7 },
    { month: "Dec", present: 91, absent: 9 },
  ];

  const mapRowToUI = (row: any): AttendanceRecordUI => {
    const employeeName =
      row.employee_name || row.employeeName || row.employee || String(row.employee_id || "");
    const checkIn = row.checkin_time ?? row.checkIn ?? row.check_in ?? null;
    const checkOut = row.checkout_time ?? row.checkOut ?? row.check_out ?? null;
    const employeeUserId = row.employee_user_id ?? row.userId ?? row.employeeUserId ?? null;
    const manager_id = row.manager_id ?? null;

    let hours: number | null = row.hours ?? null;
    if (hours === null && checkIn && checkOut) {
      try {
        const toSec = (t: string) => {
          const parts = t.split(":").map((p) => parseInt(p, 10));
          if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
          if (parts.length === 2) return parts[0] * 3600 + parts[1] * 60;
          return 0;
        };
        const diffSec = Math.max(0, toSec(String(checkOut)) - toSec(String(checkIn)));
        hours = Math.round((diffSec / 3600) * 100) / 100;
      } catch {
        hours = null;
      }
    }

    let status = String(row.status ?? row.statusType ?? "Unknown").toLowerCase();
    if (status === "present" || status === "p") status = "Present";
    else if (status === "absent" || status === "a") status = "Absent";
    else if (status.includes("late")) status = "Late";
    else if (status.includes("half")) status = "Half-Day";
    else status = "Unknown";

    return {
      id: row.id ?? `${employeeName}-${row.date}`,
      employeeId: row.employee_id,
      employeeUserId,
      manager_id,
      employeeName,
      date: row.date ?? row.recorded_at ?? "",
      checkIn,
      checkOut,
      status,
      hours,
    };
  };

  const fetchAttendance = async () => {
    setError(null);
    if (!token) {
      setError("No auth token found. Please login.");
      return;
    }

    setLoading(true);
    try {
      const res = await axios.get("http://127.0.0.1:5000/api/attendance/", {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = Array.isArray(res.data) ? res.data : res.data?.attendance ?? [];
      const mapped = data.map(mapRowToUI);
      setRecords(mapped);
    } catch (err: any) {
      const serverMsg =
        err?.response?.data?.error || err?.response?.data?.message || err.message || "Unknown error";
      setError(String(serverMsg));
      toast({ title: "Error fetching attendance", description: String(serverMsg) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchAttendance();
  }, [token, user]);

  // client-side filtering (updated for manager)
  const filteredRecords = records.filter((r) => {
    const matchesStatus = filterStatus === "all" || r.status === filterStatus;

    // Employees see only their records
    if (isEmployee) {
      return matchesStatus && (r.employeeUserId === Number(user?.id) || r.employeeId === Number(user?.employee_id));
    }

    // Managers see all records returned from backend (their team)
    if (isManager) {
      return matchesStatus;
    }

    // Admin/HR see all
    return matchesStatus;
  });

  const presentCount = filteredRecords.filter((r) => r.status === "Present").length;
  const absentCount = filteredRecords.filter((r) => r.status === "Absent").length;
  const lateCount = filteredRecords.filter((r) => r.status === "Late").length;
  const avgHours =
    filteredRecords.length > 0
      ? filteredRecords.reduce((s, r) => s + (r.hours || 0), 0) / filteredRecords.length
      : 0;

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Present":
        return "bg-success text-success-foreground";
      case "Late":
        return "bg-warning text-warning-foreground";
      case "Absent":
        return "bg-destructive text-destructive-foreground";
      case "Half-Day":
        return "bg-secondary text-secondary-foreground";
      default:
        return "bg-secondary text-secondary-foreground";
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Attendance Management</h1>
          <p className="text-muted-foreground">
            {isEmployee ? "Your attendance records" : "Track employee attendance"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isEmployee && (
            <Button
              onClick={() => {
                toast({ title: "Attendance marked (demo)", description: `Check-in: ${new Date().toLocaleTimeString()}` });
              }}
              className="gap-2"
            >
              <CheckCircle className="h-4 w-4" />
              Mark Attendance
            </Button>
          )}
          <Button onClick={fetchAttendance} className="gap-2" variant="outline">
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Present</CardTitle>
            <CheckCircle className="h-4 w-4 text-success" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-success">{presentCount}</div>
            <p className="text-xs text-muted-foreground">Today</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Absent</CardTitle>
            <XCircle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{absentCount}</div>
            <p className="text-xs text-muted-foreground">Today</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Late Arrivals</CardTitle>
            <Clock className="h-4 w-4 text-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-warning">{lateCount}</div>
            <p className="text-xs text-muted-foreground">Today</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Avg Hours</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{avgHours.toFixed(2)}h</div>
            <p className="text-xs text-muted-foreground">Per day</p>
          </CardContent>
        </Card>
      </div>

      {/* Chart + Calendar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Attendance Trends</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="month" className="text-xs" />
                <YAxis className="text-xs" />
                <Tooltip />
                <Bar dataKey="present" fill="hsl(var(--success))" radius={[8, 8, 0, 0]} />
                <Bar dataKey="absent" fill="hsl(var(--destructive))" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pick Date</CardTitle>
          </CardHeader>
          <CardContent>
            <Calendar mode="single" selected={date} onSelect={setDate} />
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4">
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-[150px]">
            <SelectValue placeholder="Filter Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="Present">Present</SelectItem>
            <SelectItem value="Absent">Absent</SelectItem>
            <SelectItem value="Late">Late</SelectItem>
            <SelectItem value="Half-Day">Half-Day</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Attendance Table */}
      <Card>
        <CardHeader>
          <CardTitle>Attendance Records</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p>Loading...</p>
          ) : error ? (
            <p className="text-red-500">{error}</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  {!isEmployee && <TableCell>Employee</TableCell>}
                  <TableCell>Date</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Check In</TableCell>
                  <TableCell>Check Out</TableCell>
                  <TableCell>Hours</TableCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRecords.map((r) => (
                  <TableRow key={r.id}>
                    {!isEmployee && <TableCell>{r.employeeName}</TableCell>}
                    <TableCell>{r.date}</TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(r.status)}>{r.status}</Badge>
                    </TableCell>
                    <TableCell>{r.checkIn || "-"}</TableCell>
                    <TableCell>{r.checkOut || "-"}</TableCell>
                    <TableCell>{r.hours !== null ? r.hours + "h" : "-"}</TableCell>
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

export default Attendance;
