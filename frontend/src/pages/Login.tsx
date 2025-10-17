import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Building2, Loader2 } from 'lucide-react';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Call login and get the user directly
      const loggedInUser = await login(email, password);

      toast({
        title: 'Login successful',
        description: `Welcome, ${loggedInUser.name}`,
      });

      // Role-based redirect using returned user
      switch (loggedInUser.role) {
        case 'admin':
        case 'hr':
          navigate('/dashboard');
          break;
        case 'manager':
          navigate('/dashboard'); // or '/manager-dashboard'
          break;
        case 'employee':
          navigate('/dashboard'); // or '/employee-dashboard'
          break;
        default:
          navigate('/dashboard');
      }
    } catch (error: any) {
      toast({
        title: 'Login failed',
        description: error.message || 'Invalid email or password',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="space-y-4 text-center">
        
          <div className="flex justify-center ">
            
            <img
              src="/240_F_135343441_7xf3a1GtqdRbb3qckfiqvKpaya2xk0Zi.jpg"
              alt="HR AI Pro Logo"
              className="w-28 h-28 rounded-xl object-cover"
            />
          </div>
          <CardTitle className="text-3xl font-bold">HR AI Pro</CardTitle>
          <CardDescription className="text-base">
            AI-Powered HR Management System
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="admin@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="h-11"
              />
            </div>
            <Button type="submit" className="w-full h-11" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                'Sign In'
              )}
            </Button>
            <div className="border-t pt-6 space-y-2">
              <p className="text-sm text-muted-foreground text-center">Demo Credentials:</p>
              <div className="text-xs text-muted-foreground space-y-1">
                <p>Admin: admin@company.com / demo123</p>
                <p>HR: hr@company.com / demo123</p>
                <p>Manager: manager@company.com / demo123</p>
                <p>Employee: employee@company.com / demo123</p>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default Login;
