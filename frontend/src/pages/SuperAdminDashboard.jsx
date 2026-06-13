import { ShieldCheck, Users, Trash2, Loader2 } from 'lucide-react';
import { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import API_URL from '../api';
import { AuthContext } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';
import toast from 'react-hot-toast';

function ManageAdmins() {
    const { user } = useContext(AuthContext);
    const [admins, setAdmins] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isCreating, setIsCreating] = useState(false);

    const fetchAdmins = async () => {
        try {
            const { data } = await axios.get(`${API_URL}/api/auth/admins`, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            setAdmins(data);
        } catch (err) {
            toast.error('Failed to load admins');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchAdmins();
    }, [user]);

    const handleCreate = async (e) => {
        e.preventDefault();
        setIsCreating(true);
        try {
            await axios.post(`${API_URL}/api/auth/admin`, { name, email, password }, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            toast.success('Admin created successfully');
            setName('');
            setEmail('');
            setPassword('');
            fetchAdmins();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to create admin');
        } finally {
            setIsCreating(false);
        }
    };

    const handleDelete = async (id, adminName) => {
        if (window.confirm(`Are you sure you want to remove "${adminName}" as admin?`)) {
            try {
                await axios.delete(`${API_URL}/api/auth/admins/${id}`, {
                    headers: { Authorization: `Bearer ${user.token}` }
                });
                toast.success('Admin removed');
                fetchAdmins();
            } catch (err) {
                toast.error(err.response?.data?.message || 'Failed to delete admin');
            }
        }
    };

    return (
        <div className="p-4 sm:p-8 mobile-content-padding lg:!pt-8">
            <div className="mb-8 animate-fade-in">
                <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Manage Admins</h1>
                <p className="text-slate-400 mt-1 text-sm sm:text-base">Create and manage administrator accounts.</p>
            </div>

            {/* Create Admin Form */}
            <div className="bg-slate-800/70 backdrop-blur-sm border border-slate-700/50 rounded-2xl p-6 shadow-xl shadow-black/20 mb-8 animate-fade-in-up">
                <h2 className="text-lg font-semibold text-white mb-4">Add New Admin</h2>
                <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Full Name"
                        required
                        className="px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500 text-sm"
                    />
                    <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Email"
                        required
                        className="px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500 text-sm"
                    />
                    <input
                        type="text"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Password"
                        required
                        className="px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500 text-sm"
                    />
                    <div className="sm:col-span-3">
                        <button
                            type="submit"
                            disabled={isCreating}
                            className="bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white px-6 py-2.5 rounded-xl text-sm font-medium shadow-lg shadow-indigo-500/30 transition-all hover:-translate-y-0.5 disabled:opacity-50"
                        >
                            {isCreating ? 'Creating...' : '+ Create Admin'}
                        </button>
                    </div>
                </form>
            </div>

            {/* Admin List */}
            {isLoading ? (
                <div className="flex justify-center items-center h-32"><Loader2 className="w-8 h-8 text-indigo-500 animate-spin" /></div>
            ) : admins.length === 0 ? (
                <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-2xl p-12 text-center animate-fade-in-up">
                    <p className="text-indigo-300 font-medium">No admins created yet. Add one above to get started.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {admins.map((a, i) => (
                        <div key={a._id} className="bg-slate-800/70 backdrop-blur-sm border border-slate-700/50 rounded-2xl p-5 shadow-xl shadow-black/20 flex items-center justify-between animate-fade-in-up" style={{ animationDelay: `${i * 80}ms` }}>
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-400 to-fuchsia-400 flex items-center justify-center text-white font-bold text-sm shadow-md shrink-0">
                                    {a.name.charAt(0)}
                                </div>
                                <div className="min-w-0">
                                    <p className="text-white font-medium truncate">{a.name}</p>
                                    <p className="text-xs text-slate-400 truncate">{a.email}</p>
                                    {a.visiblePassword && (
                                        <p className="text-xs text-slate-500 mt-0.5">pw: {a.visiblePassword}</p>
                                    )}
                                </div>
                            </div>
                            <button
                                onClick={() => handleDelete(a._id, a.name)}
                                className="text-red-400 hover:text-red-300 p-2 hover:bg-red-500/10 rounded-lg transition-colors shrink-0 ml-2"
                                title="Remove Admin"
                            >
                                <Trash2 size={16} />
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default function SuperAdminDashboard() {
    const links = [
        { path: '/superadmin', label: 'Manage Admins', icon: Users },
    ];

    return (
        <div className="flex min-h-screen">
            <Sidebar links={links} />
            <div className="flex-1 overflow-auto transition-colors duration-500">
                <ManageAdmins />
            </div>
        </div>
    );
}
