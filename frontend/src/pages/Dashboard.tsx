// src/pages/Dashboard.tsx
import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, DollarSign, GraduationCap, UserPlus, Calendar, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

type KPI = { title: string; value: string; change: string; trend: 'up' | 'down'; icon: any; color: string };

const Dashboard: React.FC = () => {
  const [kpiData, setKpiData] = useState<KPI[]>([
    { title: 'Total Employees', value: '-', change: '-', trend: 'up', icon: Users, color: 'text-primary' },
    { title: 'Monthly Payroll', value: '-', change: '-', trend: 'up', icon: DollarSign, color: 'text-success' },
    { title: 'Active Trainings', value: '-', change: '-', trend: 'down', icon: GraduationCap, color: 'text-destructive' },
  ]);

  const [attritionData, setAttritionData] = useState<Array<{ department: string; risk: number }>>([]);
  const [hiringForecastData, setHiringForecastData] = useState<Array<{ month: string; hires: number }>>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const token = localStorage.getItem('hr_token') || '';
    const axiosInstance = axios.create({
      baseURL: 'http://127.0.0.1:5000',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      timeout: 10000,
    });

    const fetchAll = async () => {
      setLoading(true);
      try {
        // Fetch dashboard KPIs (expects /api/dashboard/kpis)
        const kpiRes = await axiosInstance.get('/api/dashboard/kpis');
        const { total_employees, last_month_employees, monthly_payroll, active_trainings } = kpiRes.data ?? {};

        // format payroll as INR currency (falls back to a simple number if invalid)
        const payrollNumber = Number(monthly_payroll ?? 0);
        const payrollFormatted =
          payrollNumber > 0
            ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(payrollNumber)
            : '-';

        setKpiData([
          {
            title: 'Total Employees',
            value: typeof total_employees === 'number' ? String(total_employees) : '-',
            change: calcChange(Number(total_employees ?? 0), Number(last_month_employees ?? 0)),
            trend: calcTrend(Number(total_employees ?? 0), Number(last_month_employees ?? 0)),
            icon: Users,
            color: 'text-primary'
          },
          {
            title: 'Monthly Payroll',
            value: payrollFormatted,
            change: '-',
            trend: 'up',
            icon: DollarSign,
            color: 'text-success'
          },
          {
            title: 'Active Trainings',
            value: typeof active_trainings === 'number' ? String(active_trainings) : '-',
            change: '-',
            trend: 'down',
            icon: GraduationCap,
            color: 'text-destructive'
          }
        ]);

        // Attrition chart (optional; fallback sample if backend not available)
        try {
          const attrRes = await axiosInstance.get('/api/attrition/report/top?n=5');
          const arr = Array.isArray(attrRes.data) ? attrRes.data : [];
          setAttritionData(arr.map((a: any) => ({
            department: a.department ?? a.department_name ?? 'Unknown',
            risk: Number(a.risk_percent ?? a.risk ?? 0)
          })));
        } catch {
          setAttritionData([
            { department: 'Engineering', risk: 12 },
            { department: 'Sales', risk: 18 },
            { department: 'Marketing', risk: 8 },
          ]);
        }

        // Hiring forecast (optional; fallback sample)
        try {
          const hiringRes = await axiosInstance.get('/api/hiring/report/json');
          const hiringArr = Array.isArray(hiringRes.data) ? hiringRes.data : [];
          setHiringForecastData(hiringArr.slice(0, 6).map((r: any, i: number) => ({
            month: r.month ?? r.period ?? `M${i + 1}`,
            hires: Number(r.new_hires_needed ?? r.hires ?? r.predicted ?? 0)
          })));
        } catch {
          setHiringForecastData([
            { month: 'Jan', hires: 45 },
            { month: 'Feb', hires: 52 },
            { month: 'Mar', hires: 48 },
            { month: 'Apr', hires: 61 },
            { month: 'May', hires: 55 },
            { month: 'Jun', hires: 67 },
          ]);
        }

      } catch (err) {
        console.error('Failed to fetch dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchAll();
  }, []);

  function calcChange(current: number, previous: number) {
    if (!current && !previous) return '-';
    if (!previous) return '+0%';
    const diff = current - previous;
    const pct = ((diff / Math.max(1, previous)) * 100).toFixed(0);
    return (diff >= 0 ? `+${pct}%` : `${pct}%`);
  }

  function calcTrend(current: number, previous: number): 'up' | 'down' {
    if (!previous) return 'up';
    return current >= previous ? 'up' : 'down';
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground">Overview of your HR metrics and insights</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {kpiData.map((kpi, index) => (
          <Card key={index} className="hover:shadow-md transition-shadow duration-fast">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{kpi.title}</CardTitle>
              <kpi.icon className={`h-5 w-5 ${kpi.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-foreground">{kpi.value}</div>
              <div className="flex items-center gap-1 mt-2">
                {kpi.trend === 'up' ? (
                  <ArrowUpRight className="h-4 w-4 text-success" />
                ) : (
                  <ArrowDownRight className="h-4 w-4 text-destructive" />
                )}
                <span className={`text-sm font-medium ${kpi.trend === 'up' ? 'text-success' : 'text-destructive'}`}>{kpi.change}</span>
                <span className="text-sm text-muted-foreground">from last month</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="hover:shadow-md transition-shadow duration-fast">
          <CardHeader>
            <CardTitle>Attrition Risk by Department</CardTitle>
            <CardDescription>Predicted attrition percentage</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={attritionData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="department" className="text-xs" />
                <YAxis className="text-xs" />
                <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }} />
                <Bar dataKey="risk" fill="hsl(var(--destructive))" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow duration-fast">
          <CardHeader>
            <CardTitle>Hiring Forecast</CardTitle>
            <CardDescription>Predicted hires for next 6 months</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={hiringForecastData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="month" className="text-xs" />
                <YAxis className="text-xs" />
                <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }} />
                <Line type="monotone" dataKey="hires" stroke="hsl(var(--primary))" strokeWidth={3} dot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
