import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  Users,
  Building2,
  DollarSign,
  Calendar,
  Clock,
  FileText,
  TrendingUp,
  UserPlus,
  GraduationCap,
  BarChart3,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

interface NavItem {
  title: string;
  href: string;
  icon: any;
  roles: string[];
}

const navItems: NavItem[] = [
  { title: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, roles: ['admin', 'hr'] },
  { title: 'Employees', href: '/employees', icon: Users, roles: ['admin', 'hr'] },
  { title: 'Departments', href: '/departments', icon: Building2, roles: ['admin', 'hr'] },
  { title: 'Payroll', href: '/payroll', icon: DollarSign, roles: ['admin', 'hr', 'employee'] },
  { title: 'Leave Management', href: '/leaves', icon: Calendar, roles: ['admin', 'hr', 'manager', 'employee'] },
  { title: 'Attendance', href: '/attendance', icon: Clock, roles: ['admin', 'hr', 'manager', 'employee'] },
  { title: 'Resume Parsing', href: '/resumes', icon: FileText, roles: ['admin', 'hr'] },
  { title: 'Attrition Prediction', href: '/attrition', icon: TrendingUp, roles: ['admin', 'hr'] },
  { title: 'Hiring Forecast', href: '/hiring', icon: UserPlus, roles: ['admin', 'hr'] },
  { title: 'Training Programs', href: '/training', icon: GraduationCap, roles: ['admin', 'hr', 'manager', 'employee'] },
  //{ title: 'Reports & Analytics', href: '/reports', icon: BarChart3, roles: ['admin', 'hr'] },
];

const Sidebar = () => {
  const { user } = useAuth();
  const [collapsed, setCollapsed] = useState(false);

  const filteredNavItems = navItems.filter(item => 
    item.roles.includes(user?.role || '')
  );

  return (
    <aside
      className={cn(
        'bg-sidebar border-r border-sidebar-border transition-all duration-smooth',
        collapsed ? 'w-20' : 'w-64'
      )}
    >
      <div className="flex flex-col h-full">
        <div className="p-6 flex items-center justify-between border-b border-sidebar-border">
          {!collapsed && (
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-sidebar-primary rounded-lg flex items-center justify-center">
                <Building2 className="w-6 h-6 text-sidebar-primary-foreground" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-sidebar-foreground">HR AI Pro</h1>
                <p className="text-xs text-sidebar-foreground/70">AI-Powered HR</p>
              </div>
            </div>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setCollapsed(!collapsed)}
            className="text-sidebar-foreground hover:bg-sidebar-accent"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </Button>
        </div>

        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {filteredNavItems.map((item) => (
            <NavLink
              key={item.href}
              to={item.href}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-fast',
                  'text-sidebar-foreground/80 hover:text-sidebar-foreground hover:bg-sidebar-accent',
                  isActive && 'bg-sidebar-accent text-sidebar-foreground font-medium'
                )
              }
            >
              <item.icon className="h-5 w-5 flex-shrink-0" />
              {!collapsed && <span className="truncate">{item.title}</span>}
            </NavLink>
          ))}
        </nav>
      </div>
    </aside>
  );
};

export default Sidebar;
