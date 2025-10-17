import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { GraduationCap, Plus, Users, Clock, CheckCircle, Search } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface TrainingProgram {
  id: number;
  title: string;
  description: string;
  start_date: string;
  end_date: string;
  capacity: number;
  instructor_name: string;
}

interface TrainingParticipant {
  id: number;
  training_id: number;
  employee_id: number | string;
  employee_name?: string;
  status: 'enrolled' | 'completed' | 'cancelled';
  score?: number;
  manager_id?: number;
}

const API_BASE = "http://127.0.0.1:5000";

const Training = () => {
  const { user, token } = useAuth();
  const [programs, setPrograms] = useState<TrainingProgram[]>([]);
  const [participants, setParticipants] = useState<TrainingParticipant[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [loadingPrograms, setLoadingPrograms] = useState(false);
  const [loadingParticipants, setLoadingParticipants] = useState(false);
  const [formData, setFormData] = useState({ title: '', description: '', instructor_name: '', start_date: '', end_date: '', capacity: '' });

  const canManage = user?.role === 'admin' || user?.role === 'hr';

  useEffect(() => {
    fetchPrograms();
    fetchParticipants();
  }, []);

  const fetchPrograms = async () => {
    setLoadingPrograms(true);
    try {
      const res = await axios.get(`${API_BASE}/api/training/training_programs/`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setPrograms(Array.isArray(res.data) ? res.data : []);
    } catch (err: any) {
      console.error(err);
      toast({ title: err.response?.data?.error || 'Failed to fetch training programs' });
    } finally {
      setLoadingPrograms(false);
    }
  };

  const fetchParticipants = async () => {
    setLoadingParticipants(true);
    try {
      const res = await axios.get(`${API_BASE}/api/training/training_reports/`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      let allParticipants: TrainingParticipant[] = Array.isArray(res.data) ? res.data : [];

      // Filter based on role
      if (user?.role === 'employee') {
        // Employee sees only their own enrollments
        allParticipants = allParticipants.filter(p => p.employee_id === user.id);
      } else if (user?.role === 'manager') {
        // Manager sees employees under him
        allParticipants = allParticipants.filter(p => p.employee_name); // show all employees returned from backend
      }

      setParticipants(allParticipants);
    } catch (err: any) {
      console.error(err);
      toast({ title: err.response?.data?.error || 'Failed to fetch participants' });
    } finally {
      setLoadingParticipants(false);
    }
  };

  const handleAddTraining = async () => {
    try {
      const payload = {
        title: formData.title,
        description: formData.description,
        instructor_name: formData.instructor_name,
        start_date: formData.start_date,
        end_date: formData.end_date,
        capacity: parseInt(formData.capacity) || 20,
      };
      await axios.post(`${API_BASE}/api/training/training_programs/`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast({ title: 'Training program created successfully' });
      setIsAddOpen(false);
      setFormData({ title: '', description: '', instructor_name: '', start_date: '', end_date: '', capacity: '' });
      fetchPrograms();
    } catch (err: any) {
      console.error(err);
      toast({ title: err.response?.data?.error || 'Failed to create training program' });
    }
  };

  const handleEnroll = async (training_id: number) => {
    try {
      await axios.post(
        `${API_BASE}/api/training/training_participants/`,
        { training_id, manager_id: user.manager_id },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast({ title: 'Enrolled successfully' });

      // Fetch fresh participants to update UI instantly
      fetchParticipants();
    } catch (err: any) {
      console.error(err);
      toast({ title: err.response?.data?.error || 'Enrollment failed' });
    }
  };

  const filteredPrograms = programs.filter(p => {
    const matchesSearch =
      p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.instructor_name.toLowerCase().includes(searchTerm.toLowerCase());

    const status =
      new Date(p.start_date) > new Date() ? 'Upcoming' :
      new Date(p.end_date) < new Date() ? 'Completed' : 'Ongoing';

    const matchesStatus = filterStatus === 'all' || status === filterStatus;

    if (user?.role === 'manager') {
      const hasTeamEnrolled = participants.some(part => part.training_id === p.id);
      return matchesSearch && matchesStatus && hasTeamEnrolled;
    }

    return matchesSearch && matchesStatus;
  });

  const totalEnrolled = filteredPrograms.reduce(
    (sum, p) => sum + participants.filter(part => part.training_id === p.id && part.status !== 'cancelled').length,
    0
  );

  const ongoingCount = filteredPrograms.filter(p => new Date(p.start_date) <= new Date() && new Date(p.end_date) >= new Date()).length;
  const completedCount = filteredPrograms.filter(p => new Date(p.end_date) < new Date()).length;
  const completionRate = filteredPrograms.length ? (completedCount / filteredPrograms.length) * 100 : 0;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Upcoming': return 'bg-secondary text-secondary-foreground';
      case 'Ongoing': return 'bg-primary text-primary-foreground';
      case 'Completed': return 'bg-success text-success-foreground';
      default: return 'bg-secondary text-secondary-foreground';
    }
  };

  const isEnrolled = (trainingId: number) => {
    return participants.some(p => p.training_id === trainingId && p.employee_id === user.id);
  };

  return (
    <div className="space-y-6">
      {/* Header & Add Training */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Training Programs</h1>
          <p className="text-muted-foreground">{canManage ? 'Manage employee training' : 'Enroll in training programs'}</p>
        </div>
        {canManage && (
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2"><Plus className="h-4 w-4" /> Add Training</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Create Training Program</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div><Label>Title</Label><Input value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} /></div>
                <div><Label>Description</Label><Input value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} /></div>
                <div><Label>Instructor</Label><Input value={formData.instructor_name} onChange={(e) => setFormData({ ...formData, instructor_name: e.target.value })} /></div>
                <div><Label>Start Date</Label><Input type="date" value={formData.start_date} onChange={(e) => setFormData({ ...formData, start_date: e.target.value })} /></div>
                <div><Label>End Date</Label><Input type="date" value={formData.end_date} onChange={(e) => setFormData({ ...formData, end_date: e.target.value })} /></div>
                <div><Label>Capacity</Label><Input type="number" value={formData.capacity} onChange={(e) => setFormData({ ...formData, capacity: e.target.value })} /></div>
                <Button onClick={handleAddTraining} className="w-full">Create Training</Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Programs</CardTitle>
            <GraduationCap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{loadingPrograms ? '...' : filteredPrograms.length}</div>
            <p className="text-xs text-muted-foreground">Active programs</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Enrolled</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{loadingParticipants ? '...' : totalEnrolled}</div>
            <p className="text-xs text-muted-foreground">Participants</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex justify-between pb-2">
            <CardTitle className="text-sm font-medium">Ongoing</CardTitle>
            <Clock className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{ongoingCount}</div>
            <p className="text-xs text-muted-foreground">In progress</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex justify-between pb-2">
            <CardTitle className="text-sm font-medium">Completion Rate</CardTitle>
            <CheckCircle className="h-4 w-4 text-success" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-success">{completionRate.toFixed(0)}%</div>
            <p className="text-xs text-muted-foreground">Success rate</p>
          </CardContent>
        </Card>
      </div>

      {/* Training Table */}
      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search trainings..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-8" />
            </div>
            <Select onValueChange={(value) => setFilterStatus(value)}>
              <SelectTrigger className="w-40"><SelectValue placeholder="Filter by status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="Upcoming">Upcoming</SelectItem>
                <SelectItem value="Ongoing">Ongoing</SelectItem>
                <SelectItem value="Completed">Completed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Instructor</TableHead>
                <TableHead>Dates</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Capacity</TableHead>
                <TableHead>Enrolled</TableHead>
                <TableHead>Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPrograms.map((p) => {
                const status =
                  new Date(p.start_date) > new Date() ? 'Upcoming' :
                  new Date(p.end_date) < new Date() ? 'Completed' : 'Ongoing';

                const enrolledParticipants = participants.filter((part) => part.training_id === p.id);

                return (
                  <TableRow key={p.id}>
                    <TableCell>{p.title}</TableCell>
                    <TableCell>{p.instructor_name}</TableCell>
                    <TableCell>{p.start_date} - {p.end_date}</TableCell>
                    <TableCell><Badge className={getStatusColor(status)}>{status}</Badge></TableCell>
                    <TableCell>{p.capacity}</TableCell>
                    <TableCell>{enrolledParticipants.length}</TableCell>
                    <TableCell>
                      {canManage || user?.role === 'manager' ? (
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button size="sm">View Participants</Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Enrolled Employees</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-2 max-h-64 overflow-y-auto">
                              {enrolledParticipants.length ? (
                                enrolledParticipants.map((emp) => (
                                  <div key={emp.id} className="flex justify-between border-b py-1">
                                    <span>{emp.employee_name || emp.employee_id}</span>
                                    <Badge>{emp.status}</Badge>
                                  </div>
                                ))
                              ) : (
                                <p>No participants yet.</p>
                              )}
                            </div>
                          </DialogContent>
                        </Dialog>
                      ) : (
                        <Button
                          size="sm"
                          className={isEnrolled(p.id) ? 'bg-green-500 text-white' : ''}
                          disabled={isEnrolled(p.id) || status === 'Completed'}
                          onClick={() => handleEnroll(p.id)}
                        >
                          {isEnrolled(p.id) ? 'Enrolled' : 'Enroll'}
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default Training;
