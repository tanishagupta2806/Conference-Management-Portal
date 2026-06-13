import { useContext, useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { LogOut, Menu, X, Sun, Moon } from 'lucide-react';

export default function Sidebar({ links }) {
    const { user, logout } = useContext(AuthContext);
    const navigate = useNavigate();
    const location = useLocation();
    const { theme, toggleTheme } = useTheme();
    const [mobileOpen, setMobileOpen] = useState(false);

    // Close sidebar on route change (mobile)
    useEffect(() => {
        setMobileOpen(false);
    }, [location.pathname]);

    // Prevent body scroll when mobile sidebar is open
    useEffect(() => {
        if (mobileOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => { document.body.style.overflow = ''; };
    }, [mobileOpen]);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const handleNavClick = (path) => {
        navigate(path);
        setMobileOpen(false);
    };

    const sidebarContent = (
        <>
            <div className="p-6 border-b border-white/10 flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-white tracking-tight">Portal<span className="text-violet-300">.</span></h2>
                    <p className="text-xs text-violet-300 mt-1 uppercase tracking-wider font-semibold">{user?.role.replace('_', ' ')}</p>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={toggleTheme}
                        className="text-slate-400 hover:text-white p-2 rounded-lg hover:bg-white/10 transition-colors"
                        aria-label="Toggle Theme"
                        title="Toggle Theme"
                    >
                        {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
                    </button>
                    {/* Close button only visible on mobile */}
                    <button
                        onClick={() => setMobileOpen(false)}
                        className="lg:hidden text-white/60 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors"
                        aria-label="Close sidebar"
                    >
                        <X size={22} />
                    </button>
                </div>
            </div>

            <div className="flex-1 py-6 flex flex-col gap-2 px-4">
                {links.map(link => {
                    const isActive = location.pathname === link.path;
                    const Icon = link.icon;
                    return (
                        <button
                            key={link.path}
                            onClick={() => handleNavClick(link.path)}
                            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium ${isActive
                                    ? 'bg-white/20 text-white shadow-lg shadow-violet-500/10 backdrop-blur-sm border border-white/10'
                                    : 'text-white/70 hover:bg-white/10 hover:text-white'
                                }`}
                        >
                            <Icon size={18} className={isActive ? 'text-violet-300' : 'text-white/50'} />
                            {link.label}
                        </button>
                    );
                })}
            </div>

            <div className="p-4 border-t border-white/10">
                <div className="flex items-center gap-3 mb-4 px-4">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-400 to-fuchsia-400 flex items-center justify-center text-white font-bold text-sm shadow-md">
                        {user?.name.charAt(0)}
                    </div>
                    <div className="text-sm truncate">
                        <p className="text-white font-medium">{user?.name}</p>
                        <p className="text-xs text-white/40 truncate">{user?.email}</p>
                    </div>
                </div>
                <button
                    onClick={handleLogout}
                    className="flex w-full items-center gap-3 px-4 py-3 rounded-xl text-rose-300 hover:bg-rose-500/15 hover:text-rose-200 transition-all font-medium"
                >
                    <LogOut size={18} />
                    Sign Out
                </button>
            </div>
        </>
    );

    return (
        <>
            {/* Mobile Hamburger Button - fixed top-left, only on small screens */}
            <button
                onClick={() => setMobileOpen(true)}
                className="lg:hidden fixed top-4 left-4 z-50 bg-gradient-to-br from-indigo-600 to-violet-700 text-white p-2.5 rounded-xl shadow-lg shadow-indigo-500/30 hover:shadow-xl transition-all"
                aria-label="Open sidebar"
            >
                <Menu size={20} />
            </button>

            {/* Desktop Sidebar - always visible on lg+ */}
            <div className="hidden lg:flex w-64 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-white flex-col min-h-screen border-r border-slate-700/30 shrink-0">
                {sidebarContent}
            </div>

            {/* Mobile Overlay */}
            {mobileOpen && (
                <div
                    className="lg:hidden fixed inset-0 bg-black/50 backdrop-blur-sm z-40 transition-opacity"
                    onClick={() => setMobileOpen(false)}
                />
            )}

            {/* Mobile Sidebar Drawer */}
            <div className={`lg:hidden fixed inset-y-0 left-0 w-72 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-white flex flex-col z-50 transform transition-transform duration-300 ease-in-out ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
                {sidebarContent}
            </div>
        </>
    );
}
