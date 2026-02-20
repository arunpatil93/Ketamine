import { useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Lock, Activity } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Login = ({ onLogin }) => {
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await axios.post(`${API}/auth/login`, { password });
      
      if (response.data.success) {
        localStorage.setItem('auth_token', response.data.token);
        toast.success('Login successful!');
        onLogin();
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Invalid password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex" data-testid="login-page">
      <div
        className="hidden lg:flex lg:w-1/2 login-hero"
        style={{
          backgroundImage:
            'url(https://images.pexels.com/photos/15573565/pexels-photo-15573565.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940)',
        }}
      >
        <div className="relative z-10 flex flex-col justify-center items-start p-16 text-white">
          <Activity className="w-16 h-16 mb-6" strokeWidth={1.5} />
          <h1 className="text-5xl font-bold mb-4" style={{ fontFamily: 'Plus Jakarta Sans' }}>
            Anaesthesia Flow
          </h1>
          <p className="text-xl text-slate-200 max-w-md leading-relaxed">
            Professional anaesthesia records management with comprehensive reporting and analytics.
          </p>
        </div>
      </div>

      <div className="w-full lg:w-1/2 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
            <div className="mb-8">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-purple-400 rounded-lg flex items-center justify-center mb-4 shadow-lg">
                <Lock className="w-6 h-6 text-white" />
              </div>
              <h2 className="text-3xl font-bold text-slate-900 mb-2" style={{ fontFamily: 'Plus Jakarta Sans' }}>
                Welcome Back
              </h2>
              <p className="text-slate-600">Enter your password to access the system</p>
            </div>

            <form onSubmit={handleSubmit} data-testid="login-form">
              <div className="space-y-4">
                <div>
                  <label htmlFor="password" className="block text-sm font-medium text-slate-700 mb-2">
                    Password
                  </label>
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    required
                    className="w-full h-12 text-base"
                    data-testid="password-input"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 bg-gradient-to-r from-blue-400 to-purple-400 hover:from-blue-500 hover:to-purple-500 text-white font-medium rounded-lg btn-primary shadow-md"
                  data-testid="login-submit-button"
                >
                  {loading ? 'Signing in...' : 'Sign In'}
                </Button>
              </div>
            </form>

            <div className="mt-6 p-4 bg-slate-50 rounded-lg border border-slate-200">
              <p className="text-xs text-slate-600">
                <span className="font-medium">Demo Credentials:</span> Password: admin123
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
