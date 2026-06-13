import { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import API_URL from '../api';
import { AuthContext } from '../context/AuthContext';
import { Users, PlusCircle, Trash2, ShieldCheck, Mail, Lock, Building, X, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AdminChairsView() {
    const { user } = useContext(AuthContext);
    const [chairs, setChairs] = useState([]);
    const [conferences, setConferences] = useState([]);
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [selectedFilterConfId, setSelectedFilterConfId] = useState('all');
    const [isLoading, setIsLoading] = useState(true);

    // Add Chair Form State
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [conferenceId, setConferenceId] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const fetchData = async () => {
        try {
            const [chairsRes, confsRes] = await Promise.all([
                axios.get(`${API_URL}/api/auth/chairs`, {
                    headers: { Authorization: `Bearer ${user.token}` }
                }),
                axios.get(`${API_URL}/api/conferences`, {
                    headers: { Authorization: `Bearer ${user.token}` }
                })
            ]);
            setChairs(chairsRes.data);
            setConferences(confsRes.data);
            if (confsRes.data.length > 0) setConferenceId(confsRes.data[0]._id);
        } catch (err) {
            toast.error("Failed to fetch chairs data");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [user]);

    const handleCreateChair = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            await axios.post(`${API_URL}/api/auth/chair`, {
                name, email, password, conferenceId
            }, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            toast.success("Chair credentials generated!");
            setIsAddOpen(false);
            setName(''); setEmail(''); setPassword('');
            fetchData();
        } catch (error) {
            toast.error(error.response?.data?.message || "Failed to generate chair");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDeleteChair = async (chairId) => {
        if (!window.confirm("Are you sure you want to revoke this user's Chair access?")) return;
        try {
            await axios.delete(`${API_URL}/api/auth/chairs/${chairId}`, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            toast.success("Chair access revoked");
            fetchData();
        } catch (error) {
            toast.error("Failed to delete chair");
        }
    };

    const filteredChairs = selectedFilterConfId === 'all'
        ? chairs
        : chairs.filter(c => c.conferenceId && c.conferenceId._id === selectedFilterConfId);

    return (
        <div className="p-4 sm:p-8 animate-fade-in mobile-content-padding lg:!pt-8">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-white tracking-tight">Chair Access Control</h1>
                    <p className="text-slate-400 mt-1">Provision restricted admin access for specific conferences.</p>
                </div>
                <div className="flex items-center gap-4">
                    {conferences.length > 0 && (
                        <select
                            value={selectedFilterConfId}
                            onChange={(e) => setSelectedFilterConfId(e.target.value)}
                            className="bg-slate-800/70 backdrop-blur-sm border border-slate-700/50 text-slate-100 text-sm rounded-xl focus:ring-violet-500 focus:border-violet-500 p-2.5 shadow-sm max-w-xs outline-none"
                        >
                            <option value="all">All Conferences</option>
                            {conferences.map(conf => (
                                <option key={conf._id} value={conf._id}>{conf.name}</option>
                            ))}
                        </select>
                    )}
                    <button
                        onClick={() => setIsAddOpen(true)}
                        className="flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white px-6 py-2.5 rounded-xl text-sm font-medium shadow-lg shadow-indigo-500/30 transition-all hover:-translate-y-0.5 whitespace-nowrap"
                    >
                        <PlusCircle size={18} /> Provision Chair Access
                    </button>
                </div>
            </div>

            {isLoading ? (
                <div className="flex justify-center items-center h-64"><Loader2 className="w-8 h-8 text-indigo-500 animate-spin" /></div>
            ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredChairs.map((chair, i) => (
                    <div key={chair._id} className="bg-slate-800/70 backdrop-blur-sm border border-slate-700/30 rounded-2xl p-6 shadow-xl shadow-black/50 relative group animate-fade-in-up" style={{ animationDelay: `${i * 100}ms` }}>
                        <div className="flex justify-between items-start mb-4">
                            <div className="bg-indigo-500/15 p-3 rounded-2xl text-indigo-400">
                                <ShieldCheck size={24} />
                            </div>
                            <button
                                onClick={() => handleDeleteChair(chair._id)}
                                className="text-slate-300 hover:text-red-500 hover:bg-red-500/10 p-2 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                            >
                                <Trash2 size={18} />
                            </button>
                        </div>
                        <h3 className="text-xl font-bold text-slate-100">{chair.name}</h3>
                        <p className="text-sm text-slate-400 mb-4">{chair.email}</p>

                        <div className="pt-4 border-t border-slate-700/30">
                            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Assigned Conferences</span>
                            {chair.conferenceIds && chair.conferenceIds.length > 0 ? (
                                <div className="flex flex-wrap gap-2">
                                    {chair.conferenceIds.map(conf => (
                                        <div key={conf._id} className="inline-flex items-center gap-1.5 bg-slate-800/50 border border-slate-700/50 text-slate-200 px-3 py-1.5 rounded-lg text-sm font-medium">
                                            <Building size={14} className="text-slate-400" />
                                            {conf.name || conf.shortName || 'Unknown'}
                                        </div>
                                    ))}
                                </div>
                            ) : chair.conferenceId ? (
                                <div className="inline-flex items-center gap-1.5 bg-slate-800/50 border border-slate-700/50 text-slate-200 px-3 py-1.5 rounded-lg text-sm font-medium">
                                    <Building size={14} className="text-slate-400" />
                                    {chair.conferenceId.name}
                                </div>
                            ) : (
                                <span className="text-red-500 text-sm font-medium">Unassigned</span>
                            )}

                            {chair.visiblePassword && (
                                <div className="mt-4 pt-4 border-t border-slate-700/30 border-dashed">
                                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Delegation Password</span>
                                    <div className="inline-flex items-center gap-1.5 bg-indigo-500/15 border border-indigo-500/20 text-indigo-300 px-3 py-1.5 rounded-lg text-sm font-mono tracking-widest font-bold">
                                        <Lock size={14} className="text-indigo-400" />
                                        {chair.visiblePassword}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                ))}

                {filteredChairs.length === 0 && (
                    <div className="col-span-full py-16 text-center border-2 border-dashed border-slate-700/50 rounded-3xl bg-slate-700/30">
                        <Users size={48} className="mx-auto text-slate-300 mb-4" />
                        <h3 className="text-lg font-bold text-slate-200 mb-1">No Chairs Found</h3>
                        <p className="text-slate-400">No chairs match the current conference filter.</p>
                    </div>
                )}
            </div>
            )}

            {/* Modal for Creating Chair */}
            {isAddOpen && (
                <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-slate-800/70 backdrop-blur-sm rounded-3xl shadow-2xl w-full max-w-md animate-fade-in-up">
                        <div className="p-6 border-b border-slate-700/30 flex justify-between items-center bg-slate-800/50 border-t-2 border-indigo-500 rounded-t-3xl">
                            <div>
                                <h2 className="text-xl font-bold text-slate-100">Provision Chair Access</h2>
                                <p className="text-xs text-slate-400 mt-1">Generate credentials for a new committee chair.</p>
                            </div>
                            <button onClick={() => setIsAddOpen(false)} className="p-2 hover:bg-slate-700/50 text-slate-400 rounded-full">
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleCreateChair} className="p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Target Conference</label>
                                <select
                                    className="w-full px-4 py-2 bg-slate-800/50 border border-slate-700/50 rounded-xl focus:border-violet-500 focus:bg-slate-700 outline-none font-medium"
                                    value={conferenceId} onChange={e => setConferenceId(e.target.value)} required
                                >
                                    {conferences.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                                    {conferences.length === 0 && <option value="">Create a conference first</option>}
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Full Name</label>
                                <input type="text" required value={name} onChange={e => setName(e.target.value)} className="w-full px-4 py-2 bg-slate-800/50 border border-slate-700/50 rounded-xl focus:border-violet-500 outline-none" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Chair Email</label>
                                <div className="relative">
                                    <Mail className="absolute left-3 top-2.5 text-slate-400" size={18} />
                                    <input type="email" required value={email} onChange={e => setEmail(e.target.value)} className="w-full pl-10 pr-4 py-2 bg-slate-800/50 border border-slate-700/50 rounded-xl focus:border-violet-500 outline-none" placeholder="chair@conference.org" />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Temporary Password</label>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-2.5 text-slate-400" size={18} />
                                    <input type="text" required value={password} onChange={e => setPassword(e.target.value)} className="w-full pl-10 pr-4 py-2 bg-slate-800/50 border border-slate-700/50 rounded-xl focus:border-violet-500 outline-none" placeholder="Initial access code" />
                                </div>
                            </div>

                            <div className="pt-4 flex gap-3">
                                <button type="button" onClick={() => setIsAddOpen(false)} className="flex-1 px-4 py-2 rounded-xl text-slate-300 font-medium hover:bg-slate-700/30">Cancel</button>
                                <button type="submit" disabled={isSubmitting || conferences.length === 0} className="flex-1 bg-indigo-600 text-white px-4 py-2 rounded-xl font-medium hover:bg-indigo-700 disabled:opacity-50">
                                    {isSubmitting ? 'Provisioning...' : 'Generate Access'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
