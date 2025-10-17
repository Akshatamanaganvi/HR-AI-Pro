import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import AppLayout from "./components/layout/AppLayout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Employees from "./pages/Employees";
import Leaves from "./pages/Leaves";
import Departments from "./pages/Departments";
import Payroll from "./pages/Payroll";
import Attendance from "./pages/Attendance";
import Resumes from "./pages/Resumes";
import Attrition from "./pages/Attrition";
import Hiring from "./pages/Hiring";
import Training from "./pages/Training";
import Reports from "./pages/Reports";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/login" element={<Login />} />
            <Route path="/dashboard" element={<AppLayout><Dashboard /></AppLayout>} />
            <Route path="/employees" element={<AppLayout><Employees /></AppLayout>} />
            <Route path="/leaves" element={<AppLayout><Leaves /></AppLayout>} />
            <Route path="/departments" element={<AppLayout><Departments /></AppLayout>} />
            <Route path="/payroll" element={<AppLayout><Payroll /></AppLayout>} />
            <Route path="/attendance" element={<AppLayout><Attendance /></AppLayout>} />
            <Route path="/resumes" element={<AppLayout><Resumes /></AppLayout>} />
            <Route path="/attrition" element={<AppLayout><Attrition /></AppLayout>} />
            <Route path="/hiring" element={<AppLayout><Hiring /></AppLayout>} />
            <Route path="/training" element={<AppLayout><Training /></AppLayout>} />
            <Route path="/reports" element={<AppLayout><Reports /></AppLayout>} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
