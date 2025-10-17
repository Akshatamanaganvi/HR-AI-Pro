import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertTriangle, TrendingDown, Users, Download } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface AttritionPrediction {
  id: string;
  employeeName: string;
  department: string;
  position: string;
  tenure: number;
  riskScore: number;
  riskLevel: 'High' | 'Medium' | 'Low';
  factors: string[];
}

const mockPredictions: AttritionPrediction[] = [
  { id: '1', employeeName: 'Michael Brown', department: 'Sales', position: 'Sales Rep', tenure: 1.5, riskScore: 85, riskLevel: 'High', factors: ['Low satisfaction', 'Long hours'] },
  { id: '2', employeeName: 'Jennifer Taylor', department: 'Engineering', position: 'Senior Dev', tenure: 3, riskScore: 72, riskLevel: 'Medium', factors: ['Stagnant growth', 'Salary concerns'] },
  { id: '3', employeeName: 'Chris Wilson', department: 'Marketing', position: 'Marketing Manager', tenure: 0.8, riskScore: 91, riskLevel: 'High', factors: ['Cultural misfit', 'Better offers'] },
  { id: '4', employeeName: 'Emma Davis', department: 'Finance', position: 'Analyst', tenure: 4, riskScore: 45, riskLevel: 'Low', factors: ['Satisfied', 'Good growth'] },
];

const deptData = [
  { dept: 'Sales', risk: 75 },
  { dept: 'Engineering', risk: 55 },
  { dept: 'Marketing', risk: 68 },
  { dept: 'HR', risk: 42 },
  { dept: 'Finance', risk: 38 },
];

const Attrition = () => {
  const [predictions, setPredictions] = useState<AttritionPrediction[]>(mockPredictions);
  const [filterDept, setFilterDept] = useState('all');
  const [filterRisk, setFilterRisk] = useState('all');

  const filteredPredictions = predictions.filter(pred => {
    const matchesDept = filterDept === 'all' || pred.department === filterDept;
    const matchesRisk = filterRisk === 'all' || pred.riskLevel === filterRisk;
    return matchesDept && matchesRisk;
  });

  const highRiskCount = predictions.filter(p => p.riskLevel === 'High').length;
  const mediumRiskCount = predictions.filter(p => p.riskLevel === 'Medium').length;
  const avgRisk = predictions.length > 0 
    ? predictions.reduce((sum, p) => sum + p.riskScore, 0) / predictions.length 
    : 0;

  const getRiskColor = (level: string) => {
    switch (level) {
      case 'High': return 'bg-destructive text-destructive-foreground';
      case 'Medium': return 'bg-warning text-warning-foreground';
      case 'Low': return 'bg-success text-success-foreground';
      default: return 'bg-secondary text-secondary-foreground';
    }
  };

  const getBarColor = (value: number) => {
    if (value >= 70) return 'hsl(var(--destructive))';
    if (value >= 50) return 'hsl(var(--warning))';
    return 'hsl(var(--success))';
  };

  const handleDownloadReport = () => {
    toast({ title: 'Attrition report downloaded successfully' });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Attrition Prediction</h1>
          <p className="text-muted-foreground">AI-powered employee retention insights</p>
        </div>
        <Button onClick={handleDownloadReport} className="gap-2">
          <Download className="h-4 w-4" />
          Download Report
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">High Risk</CardTitle>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{highRiskCount}</div>
            <p className="text-xs text-muted-foreground">Employees at risk</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Medium Risk</CardTitle>
            <TrendingDown className="h-4 w-4 text-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-warning">{mediumRiskCount}</div>
            <p className="text-xs text-muted-foreground">Moderate concern</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Avg Risk Score</CardTitle>
            <Badge variant="secondary">{avgRisk.toFixed(0)}%</Badge>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{avgRisk.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground">Overall average</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Analyzed</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{predictions.length}</div>
            <p className="text-xs text-muted-foreground">Employees</p>
          </CardContent>
        </Card>
      </div>

      {/* Department-wise Bar Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Department-wise Attrition Risk</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={deptData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey="dept" className="text-xs" />
              <YAxis className="text-xs" />
              <Tooltip />
              <Bar dataKey="risk" radius={[8, 8, 0, 0]}>
                {deptData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={getBarColor(entry.risk)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Histogram Plot */}
      <Card>
        <CardHeader>
          <CardTitle>Attrition Risk Histogram</CardTitle>
        </CardHeader>
        <CardContent className="flex justify-center">
          <img
            src="http://127.0.0.1:5000/api/attrition/plots/risk_histogram.png"
            alt="Attrition Risk Histogram"
            className="max-w-full h-auto rounded-lg shadow"
          />
        </CardContent>
      </Card>

      {/* Employee Risk Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Employee Risk Analysis</CardTitle>
            <div className="flex gap-2">
              <Select value={filterDept} onValueChange={setFilterDept}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Department" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Departments</SelectItem>
                  <SelectItem value="Sales">Sales</SelectItem>
                  <SelectItem value="Engineering">Engineering</SelectItem>
                  <SelectItem value="Marketing">Marketing</SelectItem>
                  <SelectItem value="Finance">Finance</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterRisk} onValueChange={setFilterRisk}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Risk Level" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Levels</SelectItem>
                  <SelectItem value="High">High Risk</SelectItem>
                  <SelectItem value="Medium">Medium Risk</SelectItem>
                  <SelectItem value="Low">Low Risk</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Position</TableHead>
                <TableHead>Tenure</TableHead>
                <TableHead>Risk Score</TableHead>
                <TableHead>Risk Level</TableHead>
                <TableHead>Key Factors</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPredictions.map((pred) => (
                <TableRow key={pred.id}>
                  <TableCell className="font-medium">{pred.employeeName}</TableCell>
                  <TableCell>{pred.department}</TableCell>
                  <TableCell>{pred.position}</TableCell>
                  <TableCell>{pred.tenure} yrs</TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <div className="text-sm font-bold">{pred.riskScore}%</div>
                      <Progress value={pred.riskScore} className="h-1.5" />
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge className={getRiskColor(pred.riskLevel)}>{pred.riskLevel}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {pred.factors.map(factor => (
                        <Badge key={factor} variant="outline" className="text-xs">{factor}</Badge>
                      ))}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default Attrition;
