import { useState, useEffect, useContext, useRef } from 'react';
import axios from 'axios';
import API_URL from '../api';
import { AuthContext } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { UserCheck, Upload, Trash2, Plus, FileSpreadsheet, AlertCircle, Loader2 } from 'lucide-react';

export default function AdminAuthorsView() {
    const { user } = useContext(AuthContext);
    const [conferences, setConferences] = useState([]);
    const [selectedConfId, setSelectedConfId] = useState('');
    const [allowlist, setAllowlist] = useState([]);
    const [newEmail, setNewEmail] = useState('');
    const [isUploading, setIsUploading] = useState(false);
    const [isLoadingAllowlist, setIsLoadingAllowlist] = useState(false);
    const fileInputRef = useRef(null);

    useEffect(() => {
        axios.get(`${API_URL}/api/conferences`, {
            headers: { Authorization: `Bearer ${user.token}` }
        }).then(res => setConferences(res.data))
          .catch(() => toast.error('Failed to load conferences'));
    }, [user]);

    useEffect(() => {
        if (!selectedConfId) {
            setAllowlist([]);
            return;
        }
        fetchAllowlist();
    }, [selectedConfId]);

    const fetchAllowlist = async () => {
        setIsLoadingAllowlist(true);
        try {
            const { data } = await axios.get(`${API_URL}/api/conferences/${selectedConfId}/allowlist`, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            setAllowlist(data);
        } catch (err) {
            toast.error('Failed to load allowlist');
        } finally {
            setIsLoadingAllowlist(false);
        }
    };

    const handleAddEmail = async (e) => {
        e.preventDefault();
        if (!newEmail || !newEmail.includes('@')) {
            toast.error('Please enter a valid email address');
            return;
        }

        try {
            await axios.post(`${API_URL}/api/conferences/${selectedConfId}/allowlist`, { email: newEmail }, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            toast.success('Email added successfully');
            setNewEmail('');
            fetchAllowlist();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to add email');
        }
    };

    const handleFileUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsUploading(true);
        const formData = new FormData();
        formData.append('file', file);

        try {
            const { data } = await axios.post(`${API_URL}/api/conferences/${selectedConfId}/allowlist/bulk`, formData, {
                headers: { 
                    Authorization: `Bearer ${user.token}`,
                    'Content-Type': 'multipart/form-data'
                }
            });
            toast.success(data.message || 'File uploaded successfully');
            fetchAllowlist();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to upload file');
        } finally {
            setIsUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const handleDelete = async (email) => {
        if (!window.confirm(`Are you sure you want to remove ${email} from the allowlist?`)) return;

        try {
            await axios.delete(`${API_URL}/api/conferences/${selectedConfId}/allowlist/${encodeURIComponent(email)}`, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            toast.success('Email removed');
            fetchAllowlist();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to remove email');
        }
    };

    return (
        <div className="p-4 sm:p-8 max-w-6xl mx-auto animate-fade-in relative z-10 mobile-content-padding lg:!pt-8">
            <div className="flex items-center gap-3 mb-8">
                <div className="w-12 h-12 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center shadow-inner pt">
                    <UserCheck size={28} strokeWidth={2.5} />
                </div>
                <div>
                    <h1 className="text-3xl font-bold text-white tracking-tight">Author Allowlist</h1>
                    <p className="text-slate-400 mt-1">Restrict author registration by managing approved email addresses per conference.</p>
                </div>
            </div>

            <div className="bg-slate-800/70 backdrop-blur-sm p-6 rounded-2xl shadow-sm border border-slate-700/50 mb-8">
                <label className="block text-sm font-semibold text-slate-200 mb-2">Select Conference</label>
                <select
                    value={selectedConfId}
                    onChange={(e) => setSelectedConfId(e.target.value)}
                    className="w-full bg-slate-800/50 border border-slate-700/50 text-white rounded-xl px-4 py-3 focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all shadow-sm max-w-md"
                >
                    <option value="">-- Choose a Conference --</option>
                    {conferences.map(conf => (
                        <option key={conf._id} value={conf._id}>{conf.name} ({conf.shortName})</option>
                    ))}
                </select>
            </div>

            {selectedConfId && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-fade-in-up">
                    <div className="lg:col-span-1 space-y-6">
                        <div className="bg-slate-800/70 backdrop-blur-sm p-6 rounded-2xl shadow-sm border border-slate-700/50">
                            <h2 className="text-lg font-bold text-slate-100 mb-4 flex items-center gap-2">
                                <Plus size={20} className="text-indigo-500"/> Add Single Email
                            </h2>
                            <form onSubmit={handleAddEmail} className="flex flex-col gap-3">
                                <input
                                    type="email"
                                    placeholder="author@example.com"
                                    value={newEmail}
                                    onChange={(e) => setNewEmail(e.target.value)}
                                    className="w-full bg-slate-800/50 border border-slate-700/50 rounded-xl px-4 py-3 focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all font-medium"
                                />
                                <button
                                    type="submit"
                                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl font-medium shadow-md shadow-indigo-500/20 transition-all active:scale-[0.98]"
                                >
                                    Add Email
                                </button>
                            </form>
                        </div>

                        <div className="bg-gradient-to-br from-indigo-50 to-blue-50 p-6 rounded-2xl border border-indigo-500/20/50 relative overflow-hidden">
                            <h2 className="text-lg font-bold text-indigo-900 mb-2 flex items-center gap-2 relative z-10">
                                <FileSpreadsheet size={20} className="text-indigo-400"/> Bulk Upload Excel
                            </h2>
                            <p className="text-sm text-indigo-300 mb-6 relative z-10">
                                Upload a .xlsx or .csv file containing an "Email" column to bulk register authors.
                            </p>
                            
                            <input
                                type="file"
                                accept=".xlsx, .csv"
                                ref={fileInputRef}
                                onChange={handleFileUpload}
                                className="hidden"
                                id="excel-upload"
                            />
                            <label
                                htmlFor="excel-upload"
                                className="w-full bg-slate-800/70 backdrop-blur-sm border-2 border-dashed border-indigo-500/30 hover:border-indigo-400 text-indigo-400 py-6 flex flex-col items-center justify-center gap-2 rounded-xl cursor-pointer transition-all hover:bg-indigo-50/50 shadow-sm relative z-10"
                            >
                                <Upload size={24} className={isUploading ? "animate-bounce" : ""} />
                                <span className="font-semibold text-sm">
                                    {isUploading ? 'Uploading...' : 'Browse files'}
                                </span>
                            </label>
                        </div>
                    </div>

                    <div className="lg:col-span-2">
                        <div className="bg-slate-800/70 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-700/50 overflow-hidden">
                            <div className="px-6 py-4 border-b border-slate-700/30 flex justify-between items-center bg-slate-700/30">
                                <h2 className="text-lg font-bold text-slate-100">Approved Authors</h2>
                                <span className="bg-indigo-500/20 text-indigo-300 text-xs font-bold px-3 py-1 rounded-full">
                                    {allowlist.length} Records
                                </span>
                            </div>
                            
                            <div className="max-h-[500px] overflow-y-auto w-full">
                                {isLoadingAllowlist ? (
                                    <div className="flex justify-center items-center h-48"><Loader2 className="w-8 h-8 text-indigo-500 animate-spin" /></div>
                                ) : allowlist.length === 0 ? (
                                    <div className="p-12 flex flex-col items-center justify-center text-slate-400 gap-3">
                                        <AlertCircle size={48} strokeWidth={1} />
                                        <p>No authors found in the allowlist yet.</p>
                                    </div>
                                ) : (
                                    <table className="w-full text-left border-collapse">
                                        <thead className="bg-slate-800/50 border-b border-slate-700/30 sticky top-0 z-10">
                                            <tr>
                                                <th className="px-6 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider">Email Address</th>
                                                <th className="px-6 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider">Added On</th>
                                                <th className="px-6 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider text-right">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {allowlist.map((item) => (
                                                <tr key={item._id} className="hover:bg-slate-800/50 transition-colors">
                                                    <td className="px-6 py-4">
                                                        <div className="font-medium text-white">{item.email}</div>
                                                    </td>
                                                    <td className="px-6 py-4 text-sm text-slate-400">
                                                        {new Date(item.createdAt).toLocaleDateString()}
                                                    </td>
                                                    <td className="px-6 py-4 text-right">
                                                        <button 
                                                            onClick={() => handleDelete(item.email)}
                                                            className="text-red-400 hover:text-red-600 hover:bg-red-500/10 p-2 rounded-lg transition-colors"
                                                            title="Remove Email"
                                                        >
                                                            <Trash2 size={18} />
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
