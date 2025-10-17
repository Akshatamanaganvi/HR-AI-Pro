import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FileText, Download, Calendar, TrendingUp, Users, DollarSign } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const employeeData = [
  { dept: 'Engineering', count: 45 },
  { dept: 'Sales', count: 28 },
  { dept: 'HR', count: 12 },
  { dept: 'Finance', count: 15 },
  { dept: 'Marketing', count: 20 },
];

const payrollData = [
  { month: 'Jul', amount: 450000 },
  { month: 'Aug', amount: 460000 },
  { month: 'Sep', amount: 470000 },
  { month: 'Oct', amount: 480000 },
  { month: 'Nov', amount: 490000 },
  { month: 'Dec', amount: 500000 },
];

const leaveData = [
  { type: 'Sick Leave', value: 35, color: 'hsl(var(--destructive))' },
  { type: 'Vacation', value: 45, color: 'hsl(var(--primary))' },
  { type: 'Personal', value: 20, color: 'hsl(var(--warning))' },
];

const trainingData = [
  { month: 'Jul', completed: 12, enrolled: 18 },
  { month: 'Aug', completed: 15, enrolled: 22 },
  { month: 'Sep', completed: 18, enrolled: 25 },
  { month: 'Oct', completed: 20, enrolled: 28 },
  { month: 'Nov', completed: 22, enrolled: 30 },
  { month: 'Dec', completed: 25, enrolled: 32 },
];

const Reports = () => {
  const [reportType, setReportType] = useState('employee');
  const [timeRange, setTimeRange] = useState('6months');
  const [format, setFormat] = useState('pdf');

  const handleGenerateReport = () => {
    toast({ 
      title: 'Report generated successfully', 
      description: `${reportType.charAt(0).toUpperCase() + reportType.slice(1)} report in ${format.toUpperCase()} format` 
    });
  };

  const getChartTitle = () => {
    switch (reportType) {
      case 'employee': return 'Employee Distribution';
      case 'payroll': return 'Payroll Trends';
      case 'leave': return 'Leave Analytics';
      case 'training': return 'Training Progress';
      default: return 'Analytics';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Reports & Analytics</h1>
          <p className="text-muted-foreground">Generate comprehensive HR reports</p>
        </div>
        <Button onClick={handleGenerateReport} className="gap-2">
          <Download className="h-4 w-4" />
          Generate Report
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Employees</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">120</div>
            <p className="text-xs text-success">+8% from last month</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Monthly Payroll</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">$500K</div>
            <p className="text-xs text-success">+2.1% from last month</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Leave Requests</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">42</div>
            <p className="text-xs text-muted-foreground">This month</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Training Completion</CardTitle>
            <TrendingUp className="h-4 w-4 text-success" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-success">78%</div>
            <p className="text-xs text-muted-foreground">Completion rate</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
            <CardTitle>Report Configuration</CardTitle>
            <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
              <Select value={reportType} onValueChange={setReportType}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder="Report Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="employee">Employee Report</SelectItem>
                  <SelectItem value="payroll">Payroll Report</SelectItem>
                  <SelectItem value="leave">Leave Report</SelectItem>
                  <SelectItem value="training">Training Report</SelectItem>
                </SelectContent>
              </Select>
              <Select value={timeRange} onValueChange={setTimeRange}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder="Time Range" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1month">Last Month</SelectItem>
                  <SelectItem value="3months">Last 3 Months</SelectItem>
                  <SelectItem value="6months">Last 6 Months</SelectItem>
                  <SelectItem value="1year">Last Year</SelectItem>
                </SelectContent>
              </Select>
              <Select value={format} onValueChange={setFormat}>
                <SelectTrigger className="w-full sm:w-[150px]">
                  <SelectValue placeholder="Format" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pdf">PDF</SelectItem>
                  <SelectItem value="excel">Excel</SelectItem>
                  <SelectItem value="json">JSON</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">{getChartTitle()}</CardTitle>
                </CardHeader>
                <CardContent>
                  {reportType === 'employee' && (
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={employeeData}>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                        <XAxis dataKey="dept" className="text-xs" />
                        <YAxis className="text-xs" />
                        <Tooltip />
                        <Bar dataKey="count" fill="hsl(var(--primary))" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                  {reportType === 'payroll' && (
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={payrollData}>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                        <XAxis dataKey="month" className="text-xs" />
                        <YAxis className="text-xs" />
                        <Tooltip />
                        <Line type="monotone" dataKey="amount" stroke="hsl(var(--primary))" strokeWidth={2} />
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                  {reportType === 'leave' && (
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={leaveData}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={(entry) => `${entry.type}: ${entry.value}%`}
                          outerRadius={100}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {leaveData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                  {reportType === 'training' && (
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={trainingData}>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                        <XAxis dataKey="month" className="text-xs" />
                        <YAxis className="text-xs" />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="enrolled" fill="hsl(var(--primary))" radius={[8, 8, 0, 0]} name="Enrolled" />
                        <Bar dataKey="completed" fill="hsl(var(--success))" radius={[8, 8, 0, 0]} name="Completed" />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Report Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {reportType === 'employee' && (
                    <>
                      <div className="flex justify-between items-center pb-2 border-b">
                        <span className="text-sm text-muted-foreground">Total Employees</span>
                        <span className="text-lg font-bold">120</span>
                      </div>
                      <div className="flex justify-between items-center pb-2 border-b">
                        <span className="text-sm text-muted-foreground">Active</span>
                        <span className="text-lg font-bold text-success">118</span>
                      </div>
                      <div className="flex justify-between items-center pb-2 border-b">
                        <span className="text-sm text-muted-foreground">On Leave</span>
                        <span className="text-lg font-bold text-warning">2</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">New Hires (This Month)</span>
                        <span className="text-lg font-bold text-primary">8</span>
                      </div>
                    </>
                  )}
                  {reportType === 'payroll' && (
                    <>
                      <div className="flex justify-between items-center pb-2 border-b">
                        <span className="text-sm text-muted-foreground">Total Payroll</span>
                        <span className="text-lg font-bold">$500,000</span>
                      </div>
                      <div className="flex justify-between items-center pb-2 border-b">
                        <span className="text-sm text-muted-foreground">Average Salary</span>
                        <span className="text-lg font-bold">$4,167</span>
                      </div>
                      <div className="flex justify-between items-center pb-2 border-b">
                        <span className="text-sm text-muted-foreground">Total Bonuses</span>
                        <span className="text-lg font-bold text-success">$45,000</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">Growth (MoM)</span>
                        <span className="text-lg font-bold text-success">+2.1%</span>
                      </div>
                    </>
                  )}
                  {reportType === 'leave' && (
                    <>
                      <div className="flex justify-between items-center pb-2 border-b">
                        <span className="text-sm text-muted-foreground">Total Leaves</span>
                        <span className="text-lg font-bold">42</span>
                      </div>
                      <div className="flex justify-between items-center pb-2 border-b">
                        <span className="text-sm text-muted-foreground">Approved</span>
                        <span className="text-lg font-bold text-success">35</span>
                      </div>
                      <div className="flex justify-between items-center pb-2 border-b">
                        <span className="text-sm text-muted-foreground">Pending</span>
                        <span className="text-lg font-bold text-warning">5</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">Rejected</span>
                        <span className="text-lg font-bold text-destructive">2</span>
                      </div>
                    </>
                  )}
                  {reportType === 'training' && (
                    <>
                      <div className="flex justify-between items-center pb-2 border-b">
                        <span className="text-sm text-muted-foreground">Total Programs</span>
                        <span className="text-lg font-bold">12</span>
                      </div>
                      <div className="flex justify-between items-center pb-2 border-b">
                        <span className="text-sm text-muted-foreground">Enrolled</span>
                        <span className="text-lg font-bold">32</span>
                      </div>
                      <div className="flex justify-between items-center pb-2 border-b">
                        <span className="text-sm text-muted-foreground">Completed</span>
                        <span className="text-lg font-bold text-success">25</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">Completion Rate</span>
                        <span className="text-lg font-bold text-success">78%</span>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="pt-4 border-t">
              <p className="text-sm text-muted-foreground mb-4">
                This report provides comprehensive insights into your organization's {reportType} data. 
                Use the controls above to customize the time range and export format.
              </p>
              <div className="flex gap-2">
                <Button onClick={handleGenerateReport} className="gap-2">
                  <Download className="h-4 w-4" />
                  Download {format.toUpperCase()}
                </Button>
                <Button variant="outline" className="gap-2">
                  <FileText className="h-4 w-4" />
                  Preview Report
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Reports;
