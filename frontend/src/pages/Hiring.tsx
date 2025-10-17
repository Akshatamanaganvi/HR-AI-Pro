import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { UserPlus, TrendingUp, Calendar, Download } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const forecastData = [
  { month: 'Jan', engineering: 5, sales: 3, marketing: 2, finance: 1 },
  { month: 'Feb', engineering: 6, sales: 4, marketing: 2, finance: 1 },
  { month: 'Mar', engineering: 7, sales: 5, marketing: 3, finance: 2 },
  { month: 'Apr', engineering: 8, sales: 6, marketing: 3, finance: 2 },
  { month: 'May', engineering: 9, sales: 7, marketing: 4, finance: 2 },
  { month: 'Jun', engineering: 10, sales: 8, marketing: 4, finance: 3 },
];

const trendData = [
  { month: 'Jan', forecast: 11, actual: 10 },
  { month: 'Feb', forecast: 13, actual: 12 },
  { month: 'Mar', forecast: 17, actual: 16 },
  { month: 'Apr', forecast: 18, actual: 17 },
  { month: 'May', forecast: 22, actual: 21 },
  { month: 'Jun', forecast: 25, actual: 23 },
];

const Hiring = () => {
  const [filterDept, setFilterDept] = useState('all');
  const [timeRange, setTimeRange] = useState('6months');

  const totalHires = forecastData[forecastData.length - 1].engineering +
                     forecastData[forecastData.length - 1].sales +
                     forecastData[forecastData.length - 1].marketing +
                     forecastData[forecastData.length - 1].finance;

  const handleDownloadForecast = () => {
    toast({ title: 'Hiring forecast report downloaded successfully' });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Hiring Forecast</h1>
          <p className="text-muted-foreground">AI-powered hiring demand predictions</p>
        </div>
        <Button onClick={handleDownloadForecast} className="gap-2">
          <Download className="h-4 w-4" />
          Download Forecast
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Next Month</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalHires}</div>
            <p className="text-xs text-muted-foreground">Projected hires</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Engineering</CardTitle>
            <UserPlus className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{forecastData[forecastData.length - 1].engineering}</div>
            <p className="text-xs text-muted-foreground">Highest demand</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Growth Rate</CardTitle>
            <TrendingUp className="h-4 w-4 text-success" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-success">+18%</div>
            <p className="text-xs text-muted-foreground">vs last quarter</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Accuracy</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">94%</div>
            <p className="text-xs text-muted-foreground">Prediction accuracy</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Hiring Forecast by Department</CardTitle>
            <div className="flex gap-2">
              <Select value={timeRange} onValueChange={setTimeRange}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Time Range" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="3months">Next 3 Months</SelectItem>
                  <SelectItem value="6months">Next 6 Months</SelectItem>
                  <SelectItem value="12months">Next 12 Months</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={forecastData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey="month" className="text-xs" />
              <YAxis className="text-xs" />
              <Tooltip />
              <Legend />
              <Bar dataKey="engineering" fill="hsl(var(--primary))" radius={[8, 8, 0, 0]} name="Engineering" />
              <Bar dataKey="sales" fill="hsl(var(--success))" radius={[8, 8, 0, 0]} name="Sales" />
              <Bar dataKey="marketing" fill="hsl(var(--warning))" radius={[8, 8, 0, 0]} name="Marketing" />
              <Bar dataKey="finance" fill="hsl(var(--secondary))" radius={[8, 8, 0, 0]} name="Finance" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Forecast vs Actual Hiring</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey="month" className="text-xs" />
              <YAxis className="text-xs" />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="forecast"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                name="Forecasted"
                dot={{ fill: 'hsl(var(--primary))' }}
              />
              <Line
                type="monotone"
                dataKey="actual"
                stroke="hsl(var(--success))"
                strokeWidth={2}
                strokeDasharray="5 5"
                name="Actual"
                dot={{ fill: 'hsl(var(--success))' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Plots from backend */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>New Hires Distribution</CardTitle>
          </CardHeader>
          <CardContent className="flex justify-center">
            <img
              src="/api/hiring/plots/new_hires_distribution.png"
              alt="New Hires Distribution"
              className="max-h-80 object-contain"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>New Hires per Department</CardTitle>
          </CardHeader>
          <CardContent className="flex justify-center">
            <img
              src="/api/hiring/plots/new_hires_per_department.png"
              alt="New Hires per Department"
              className="max-h-80 object-contain"
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Hiring;
