import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { Lock, Activity, Mail, Phone } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Login = ({ onLogin }) => {
  const navigate = useNavigate();
  const [emailOrPhone, setEmailOrPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await axios.post(`${API}/auth/login`, { 
        email_or_phone: emailOrPhone,
        password 
      });
      
      if (response.data.success) {
        localStorage.setItem('auth_token', response.data.token);
        localStorage.setItem('user', JSON.stringify(response.data.user));
        toast.success(`Welcome back, ${response.data.user?.full_name || 'Admin'}!`);
        onLogin(response.data.token, response.data.user);
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Invalid credentials');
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

      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-gradient-to-br from-purple-50 to-pink-50">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-2xl border border-purple-100 p-8 shadow-xl">
            <div className="mb-8">
              <div className="w-14 h-14 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center mb-4 shadow-lg">
                <Lock className="w-7 h-7 text-white" />
              </div>
              <h2 className="text-3xl font-bold text-slate-900 mb-2" style={{ fontFamily: 'Plus Jakarta Sans' }}>
                Welcome Back
              </h2>
              <p className="text-slate-600">Sign in with your email or phone number</p>
            </div>

            <form onSubmit={handleSubmit} data-testid="login-form">
              <div className="space-y-5">
                <div>
                  <Label htmlFor="emailOrPhone" className="text-slate-700 font-medium flex items-center gap-2 mb-2">
                    <Mail className="w-4 h-4" />
                    Email or Phone Number
                  </Label>
                  <Input
                    id="emailOrPhone"
                    type="text"
                    value={emailOrPhone}
                    onChange={(e) => setEmailOrPhone(e.target.value)}
                    placeholder="Enter email or phone"
                    required
                    className="w-full h-12 text-base border-purple-200 focus:ring-purple-500"
                    data-testid="email-phone-input"
                  />
                </div>

                <div>
                  <Label htmlFor="password" className="text-slate-700 font-medium flex items-center gap-2 mb-2">
                    <Lock className="w-4 h-4" />
                    Password
                  </Label>
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    required
                    className="w-full h-12 text-base border-purple-200 focus:ring-purple-500"
                    data-testid="password-input"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold rounded-lg btn-primary shadow-lg"
                  data-testid="login-submit-button"
                >
                  {loading ? 'Signing in...' : 'Sign In'}
                </Button>
              </div>
            </form>

            <div className="mt-6 text-center">
              <p className="text-slate-600">
                Don't have an account?{' '}
                <Link to="/register" className="text-purple-600 hover:text-purple-700 font-semibold">
                  Create Account
                </Link>
              </p>
            </div>

            <div className="mt-6 p-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl border border-purple-100">
              <p className="text-sm text-slate-600 text-center">
                <span className="font-medium">Quick Access:</span> Use password <code className="bg-white px-2 py-1 rounded text-purple-600">admin123</code> to sign in
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
