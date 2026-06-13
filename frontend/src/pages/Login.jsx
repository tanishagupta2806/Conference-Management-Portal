import { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { motion } from 'framer-motion';
import { Mail, Lock, ArrowRight, UserCircle2, User, Sun, Moon } from 'lucide-react';
import toast from 'react-hot-toast';
import axios from 'axios';
import API_URL from '../api';

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isRegistering, setIsRegistering] = useState(false);
    const { login } = useContext(AuthContext);
    const { theme, toggleTheme } = useTheme();
    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            const user = await login(email, password);
            toast.success(`Welcome back, ${user.name}!`);

            if (user.role === 'SUPER_ADMIN') navigate('/superadmin');
            else if (user.role === 'ADMIN') navigate('/admin');
            else if (user.role === 'CHAIR') navigate('/chair');
            else navigate('/author');
        } catch (err) {
            toast.error('Invalid Credentials');
        }
        setIsLoading(false);
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            const { data } = await axios.post(`${API_URL}/api/auth/register`, {
                name, email, password
            });
            // Auto-login: store token and redirect
            localStorage.setItem('userInfo', JSON.stringify(data));
            toast.success(`Welcome, ${data.name}! Your account has been created.`);
            // Small delay so toast is visible, then reload to pick up auth context
            setTimeout(() => {
                window.location.href = '/author';
            }, 500);
        } catch (err) {
            toast.error(err.response?.data?.message || 'Registration failed');
        }
        setIsLoading(false);
    };

    const toggleMode = () => {
        setIsRegistering(!isRegistering);
        setName('');
        setEmail('');
        setPassword('');
    };

    return (
        <div className="min-h-screen flex items-center justify-center relative overflow-hidden transition-colors duration-500">
            {/* Theme Toggle */}
            <button
                onClick={toggleTheme}
                className="absolute top-6 right-6 z-50 p-3 rounded-full bg-slate-800/10 dark:bg-slate-800/50 backdrop-blur-md border border-slate-300 dark:border-white/10 text-indigo-600 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700/50 transition-all shadow-lg"
                aria-label="Toggle theme"
            >
                {theme === 'dark' ? <Sun size={24} /> : <Moon size={24} />}
            </button>
            
            {/* Background Orbs */}
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-violet-800 rounded-full mix-blend-screen filter blur-[128px] opacity-25 animate-blob"></div>
            <div className="absolute top-[20%] right-[-10%] w-[40%] h-[40%] bg-indigo-700 rounded-full mix-blend-screen filter blur-[128px] opacity-20 animate-blob animation-delay-2000"></div>
            <div className="absolute bottom-[-20%] left-[20%] w-[40%] h-[40%] bg-purple-800 rounded-full mix-blend-screen filter blur-[128px] opacity-25 animate-blob animation-delay-4000"></div>
            <div className="absolute top-[60%] right-[10%] w-[30%] h-[30%] bg-slate-700 rounded-full mix-blend-screen filter blur-[128px] opacity-15 animate-blob animation-delay-2000"></div>

            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5 }}
                key={isRegistering ? 'register' : 'login'}
                className="w-full max-w-md p-8 relative z-10"
            >
                <div className="bg-slate-900/80 backdrop-blur-xl border border-slate-700/40 p-8 rounded-3xl shadow-2xl shadow-black/30">
                    <div className="text-center mb-8">
                        <div className="bg-gradient-to-br from-violet-500/30 to-fuchsia-500/20 p-4 rounded-full inline-block mb-4 border border-violet-400/30">
                            <UserCircle2 size={48} className="text-violet-300" />
                        </div>
                        <h1 className="text-3xl font-bold text-white mb-2 tracking-tight">
                            {isRegistering ? 'Create Account' : 'Access Portal'}
                        </h1>
                        <p className="text-violet-200/80 text-sm">
                            {isRegistering ? 'Sign up as an Author to access conference forms' : 'Sign in to manage your conference logistics'}
                        </p>
                    </div>

                    <form onSubmit={isRegistering ? handleRegister : handleLogin} className="space-y-5">
                        {isRegistering && (
                            <div>
                                <label className="block text-sm font-medium text-violet-100 mb-2">Full Name</label>
                                <div className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <User className="h-5 w-5 text-violet-300" />
                                    </div>
                                    <input
                                        type="text"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        className="block w-full pl-10 pr-3 py-3 border border-white/10 rounded-xl leading-5 bg-white/5 text-white placeholder-violet-300/60 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-violet-500 sm:text-sm transition-all"
                                        placeholder="John Doe"
                                        required
                                    />
                                </div>
                            </div>
                        )}

                        <div>
                            <label className="block text-sm font-medium text-violet-100 mb-2">Email</label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <Mail className="h-5 w-5 text-violet-300" />
                                </div>
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="block w-full pl-10 pr-3 py-3 border border-white/10 rounded-xl leading-5 bg-white/5 text-white placeholder-violet-300/60 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-violet-500 sm:text-sm transition-all"
                                    placeholder="you@email.com"
                                    required
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-violet-100 mb-2">Password</label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <Lock className="h-5 w-5 text-violet-300" />
                                </div>
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="block w-full pl-10 pr-3 py-3 border border-white/10 rounded-xl leading-5 bg-white/5 text-white placeholder-violet-300/60 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-violet-500 sm:text-sm transition-all"
                                    placeholder="••••••••"
                                    required
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full flex justify-center items-center py-3 px-4 border border-transparent rounded-xl shadow-lg shadow-violet-500/30 text-sm font-medium text-white bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-violet-500 transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50 disabled:hover:scale-100"
                        >
                            {isLoading ? (isRegistering ? 'Creating Account...' : 'Authenticating...') : (
                                <>
                                    {isRegistering ? 'Create Account' : 'Sign In'}
                                    <ArrowRight className="ml-2 h-4 w-4" />
                                </>
                            )}
                        </button>
                    </form>

                    <div className="mt-8 text-center text-sm text-violet-200/70">
                        {isRegistering ? (
                            <>
                                Already have an account?{' '}
                                <button onClick={toggleMode} className="text-white hover:text-violet-300 font-semibold underline decoration-violet-500 decoration-2 underline-offset-4">Sign In</button>
                            </>
                        ) : (
                            <>
                                Are you an Author without an account? <br />
                                <button onClick={toggleMode} className="text-white hover:text-violet-300 font-semibold mt-2 underline decoration-violet-500 decoration-2 underline-offset-4">Sign up here</button>
                            </>
                        )}
                    </div>
                </div>
            </motion.div>
        </div>
    );
}
