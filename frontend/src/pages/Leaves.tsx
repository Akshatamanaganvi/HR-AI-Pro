import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/AuthContext";
import axios from "axios";
import { toast } from "sonner";
import {jwtDecode} from "jwt-decode";

const BACKEND = "http://127.0.0.1:5000"; // Flask backend base URL

interface LeaveRequest {
  id: number;
  employee_id: number;
  employee_name?: string;
  start_date: string;
  end_date: string;
  days: number;
  reason: string;
  status: string;
}

interface JwtPayload {
  sub: string; // user_id
  name: string;
  email: string;
  role: string;
  exp: number;
}

export default function Leaves() {
  const { token } = useAuth();
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [managerLeaves, setManagerLeaves] = useState<LeaveRequest[]>([]);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [employeeId, setEmployeeId] = useState<number | null>(null);
  const [role, setRole] = useState<string | null>(null);

  // Decode JWT to get employee/user ID and role
  useEffect(() => {
    if (token) {
      try {
        const payload: JwtPayload = jwtDecode(token);
        setEmployeeId(Number(payload.sub));
        setRole(payload.role);
      } catch (err) {
        console.error("[JWT_DECODE] Failed to decode token", err);
      }
    }
  }, [token]);

  // Fetch employee leaves
  const fetchLeaves = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const res = await axios.get(`${BACKEND}/api/leaves/`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setLeaves(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      console.error("[FETCH_LEAVES] Error fetching leaves:", err);
      toast.error("Failed to load leave data");
    } finally {
      setLoading(false);
    }
  };

  // Fetch manager leaves (only for manager role)
  const fetchManagerLeaves = async () => {
    if (!token || role !== "manager") return;
    try {
      const res = await axios.get(`${BACKEND}/api/leaves/manager`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setManagerLeaves(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("[MANAGER_FETCH] Error fetching manager leaves", err);
    }
  };

  useEffect(() => {
    fetchLeaves();
    fetchManagerLeaves();
  }, [token, role]);

  // Apply for new leave
  const handleApply = async () => {
    if (!startDate || !endDate || !reason) {
      toast.error("Please fill all fields");
      return;
    }
//const payload = {
  //start_date: startDate,
  //end_date: endDate,
  //reason,
//};

    const payload = {  start_date: startDate, end_date: endDate, reason };
    try {
      await axios.post(`${BACKEND}/api/leaves/`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success("Leave applied successfully!");
      setStartDate("");
      setEndDate("");
      setReason("");
      fetchLeaves();
      fetchManagerLeaves();
    } catch (err: any) {
      console.error("[APPLY_LEAVE] Error:", err);
      toast.error(err.response?.data?.error || "Failed to apply leave");
    }
  };

  // Manager Approve/Reject
  const handleManagerAction = async (leaveId: number, action: "approved" | "rejected") => {
    try {
      await axios.put(
        `${BACKEND}/api/leaves/manager/${leaveId}`,
        { status: action },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(`Leave ${action} successfully`);
      fetchLeaves();
      fetchManagerLeaves();
    } catch (err) {
      console.error("[MANAGER_ACTION] Error:", err);
      toast.error(`Failed to ${action} leave`);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-2xl font-semibold">Leave Management</h2>
        <p className="text-gray-500">Manage and track leave requests</p>
      </div>

      {/* Apply for Leave */}
      <Card className="shadow-md">
        <CardHeader>
          <CardTitle>Apply for Leave</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} placeholder="Start Date" />
            <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} placeholder="End Date" />
            <Input type="text" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason" />
            <Button onClick={handleApply}>Apply</Button>
          </div>
        </CardContent>
      </Card>

      {/* Employee Leave Requests Table */}
      <Card className="shadow-md">
        <CardHeader>
          <CardTitle>Leave Requests</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p>Loading leaves...</p>
          ) : leaves.length === 0 ? (
            <p className="text-gray-500">No leave requests found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full border">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="p-2 border">Employee</th>
                    <th className="p-2 border">Start Date</th>
                    <th className="p-2 border">End Date</th>
                    <th className="p-2 border">Days</th>
                    <th className="p-2 border">Reason</th>
                    <th className="p-2 border">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {leaves.map((leave) => (
                    <tr key={leave.id}>
                      <td className="border p-2">{leave.employee_name || leave.employee_id}</td>
                      <td className="border p-2">{leave.start_date}</td>
                      <td className="border p-2">{leave.end_date}</td>
                      <td className="border p-2">{leave.days}</td>
                      <td className="border p-2">{leave.reason}</td>
                      <td className="border p-2">
                        <Badge
                          className={`${
                            leave.status === "approved"
                              ? "bg-green-500"
                              : leave.status === "rejected"
                              ? "bg-red-500"
                              : "bg-yellow-500"
                          } text-white`}
                        >
                          {leave.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Manager Leave Requests Table */}
      {role === "manager" && (
        <Card className="shadow-md">
          <CardHeader>
            <CardTitle>Employee Leave Requests</CardTitle>
          </CardHeader>
          <CardContent>
            {managerLeaves.length === 0 ? (
              <p className="text-gray-500">No employee leave requests.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full border">
                  <thead>
                    <tr className="bg-gray-100">
                      <th className="p-2 border">Employee</th>
                      <th className="p-2 border">Start Date</th>
                      <th className="p-2 border">End Date</th>
                      <th className="p-2 border">Days</th>
                      <th className="p-2 border">Reason</th>
                      <th className="p-2 border">Status</th>
                      <th className="p-2 border">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {managerLeaves.map((leave) => (
                      <tr key={leave.id}>
                        <td className="border p-2">{leave.employee_name}</td>
                        <td className="border p-2">{leave.start_date}</td>
                        <td className="border p-2">{leave.end_date}</td>
                        <td className="border p-2">{leave.days}</td>
                        <td className="border p-2">{leave.reason}</td>
                        <td className="border p-2">
                          <Badge
                            className={`${
                              leave.status === "approved"
                                ? "bg-green-500"
                                : leave.status === "rejected"
                                ? "bg-red-500"
                                : "bg-yellow-500"
                            } text-white`}
                          >
                            {leave.status}
                          </Badge>
                        </td>
                        <td className="border p-2 flex gap-2">
                          <Button
                            onClick={() => handleManagerAction(leave.id, "approved")}
                            disabled={leave.status === "approved"}
                            className="bg-green-500 text-white"
                          >
                            Approve
                          </Button>
                          <Button
                            onClick={() => handleManagerAction(leave.id, "rejected")}
                            disabled={leave.status === "rejected"}
                            className="bg-red-500 text-white"
                          >
                            Reject
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
