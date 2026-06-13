import { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import API_URL from '../api';
import { AuthContext } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Plane, CheckCircle2, Clock, XCircle, Loader2, ArrowUpDown, ArrowUp, ArrowDown, Search, History } from 'lucide-react';

export default function AdminTravelApprovalView() {
    const { user } = useContext(AuthContext);
    const [conferences, setConferences] = useState([]);
    const [selectedConfId, setSelectedConfId] = useState('');
    const [travelData, setTravelData] = useState({ form: null, submissions: [] });
    const [logs, setLogs] = useState([]);
    const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'logs'
    const [isLoading, setIsLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [sortConfig, setSortConfig] = useState({ key: 'email', direction: 'asc' });

    useEffect(() => {
        axios.get(`${API_URL}/api/conferences`, {
            headers: { Authorization: `Bearer ${user.token}` }
        }).then(res => {
            setConferences(res.data);
            if (res.data.length > 0) setSelectedConfId(res.data[0]._id);
        }).catch(() => toast.error('Failed to load conferences'));
    }, [user]);

    const fetchTravelPlans = async () => {
        if (!selectedConfId) return;
        setIsLoading(true);
        try {
            const { data } = await axios.get(`${API_URL}/api/travel/${selectedConfId}`, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            setTravelData(data);
        } catch (err) {
            toast.error('Failed to load travel plans');
        } finally {
            setIsLoading(false);
        }
    };

    const fetchTravelLogs = async () => {
        if (!selectedConfId) return;
        setIsLoading(true);
        try {
            const { data } = await axios.get(`${API_URL}/api/travel/${selectedConfId}/logs`, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            setTravelData(prev => ({ ...prev, form: data.form }));
            setLogs(data.logs || []);
        } catch (err) {
            toast.error('Failed to load travel logs');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        if (activeTab === 'overview') {
            fetchTravelPlans();
        } else {
            fetchTravelLogs();
        }
    }, [selectedConfId, activeTab]);

    const handleApprove = async (id) => {
        try {
            await axios.put(`${API_URL}/api/travel/change-request/${id}/approve`, {}, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            toast.success('Change request approved!');
            fetchTravelPlans();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to approve');
        }
    };

    const handleReject = async (id) => {
        if (!window.confirm('Reject this change request? The author\'s travel plan will remain unchanged.')) return;
        try {
            await axios.put(`${API_URL}/api/travel/change-request/${id}/reject`, {}, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            toast.success('Change request rejected');
            fetchTravelPlans();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to reject');
        }
    };

    const { form, submissions } = travelData;

    const arrivalQId = form?.travelPlanFieldMapping?.arrivalDate;
    const departureQId = form?.travelPlanFieldMapping?.departureDate;

    // Process data for display
    const processedRows = (submissions || []).map(({ submission, pendingChangeRequest }) => {
        const answers = submission.answers instanceof Map
            ? Object.fromEntries(submission.answers)
            : submission.answers || {};
        const proposed = pendingChangeRequest
            ? (pendingChangeRequest.proposedAnswers instanceof Map
                ? Object.fromEntries(pendingChangeRequest.proposedAnswers)
                : pendingChangeRequest.proposedAnswers || {})
            : null;

        return {
            email: submission.userId?.email || 'Unknown',
            name: submission.userId?.name || '',
            finalArrival: answers[arrivalQId] || '',
            finalDeparture: answers[departureQId] || '',
            proposedArrival: proposed ? (proposed[arrivalQId] || '') : (answers[arrivalQId] || ''),
            proposedDeparture: proposed ? (proposed[departureQId] || '') : (answers[departureQId] || ''),
            hasPending: !!pendingChangeRequest,
            changeRequestId: pendingChangeRequest?._id
        };
    });

    // Filter
    const filtered = processedRows.filter(r =>
        r.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Sort
    const sorted = [...filtered].sort((a, b) => {
        let valA = a[sortConfig.key] || '';
        let valB = b[sortConfig.key] || '';
        if (typeof valA === 'string') valA = valA.toLowerCase();
        if (typeof valB === 'string') valB = valB.toLowerCase();
        if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
        if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
    });

    const handleSort = (key) => {
        setSortConfig(prev => ({
            key,
            direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
        }));
    };

    const SortIcon = ({ columnKey }) => {
        if (sortConfig.key !== columnKey) return <ArrowUpDown size={14} className="text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />;
        return sortConfig.direction === 'asc' ? <ArrowUp size={14} className="text-sky-400" /> : <ArrowDown size={14} className="text-sky-400" />;
    };

    const pendingCount = processedRows.filter(r => r.hasPending).length;

    return (
        <div className="p-4 sm:p-8 animate-fade-in mobile-content-padding lg:!pt-8">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
                <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-sky-500/20 text-sky-400 flex items-center justify-center shadow-inner">
                        <Plane size={28} strokeWidth={2.5} />
                    </div>
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Travel Plans</h1>
                        <p className="text-slate-400 mt-1 text-sm sm:text-base">Review and approve author travel plan change requests.</p>
                    </div>
                </div>
                <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
                    <div className="flex bg-slate-700/30 p-1 rounded-xl w-full sm:w-auto">
                        <button
                            onClick={() => setActiveTab('overview')}
                            className={`flex-1 sm:flex-none px-4 py-2 text-sm font-medium rounded-lg transition-colors ${activeTab === 'overview' ? 'bg-slate-700/50 text-sky-300 shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
                        >
                            Overview
                        </button>
                        <button
                            onClick={() => setActiveTab('logs')}
                            className={`flex-1 sm:flex-none px-4 py-2 text-sm font-medium rounded-lg transition-colors ${activeTab === 'logs' ? 'bg-slate-700/50 text-sky-300 shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
                        >
                            <span className="flex items-center justify-center gap-2"><History size={16} /> Logs</span>
                        </button>
                    </div>
                    <select
                        value={selectedConfId}
                        onChange={(e) => setSelectedConfId(e.target.value)}
                        className="border-slate-600 rounded-xl px-4 py-2 bg-slate-700/50 text-sm shadow-sm focus:ring-sky-500 focus:border-sky-500 w-full sm:w-auto"
                    >
                        {conferences.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                    </select>
                </div>
            </div>

            {!form ? (
                <div className="bg-slate-800/70 backdrop-blur-sm border border-slate-700/50 rounded-2xl p-12 text-center shadow-sm">
                    <Plane className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                    <h3 className="text-lg font-bold text-white mb-1">No Travel Plan Form</h3>
                    <p className="text-slate-400 text-sm">No form has been marked as Travel Plan for this conference. Go to Manage Forms to set one up.</p>
                </div>
            ) : (
                <>
                    {activeTab === 'overview' ? (
                        <>
                            {/* Stats */}
                            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                                <div className="bg-slate-800/70 backdrop-blur-sm p-4 rounded-xl border border-slate-700/30 shadow-sm">
                            <div className="text-slate-400 text-sm font-medium">Total Submissions</div>
                            <div className="text-2xl font-bold text-slate-100">{processedRows.length}</div>
                        </div>
                        <div className="bg-amber-500/15 p-4 rounded-xl border border-amber-500/20 shadow-sm">
                            <div className="text-amber-400 text-sm font-medium">Pending Changes</div>
                            <div className="text-2xl font-bold text-amber-300">{pendingCount}</div>
                        </div>
                        <div className="bg-emerald-500/15 p-4 rounded-xl border border-emerald-500/20 shadow-sm">
                            <div className="text-emerald-400 text-sm font-medium">No Pending</div>
                            <div className="text-2xl font-bold text-emerald-300">{processedRows.length - pendingCount}</div>
                        </div>
                    </div>

                    {/* Search */}
                    <div className="mb-6">
                        <div className="relative w-full sm:max-w-md">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                            <input
                                type="text"
                                placeholder="Search by email or name..."
                                className="w-full pl-10 pr-4 py-2 border border-slate-600 rounded-xl bg-slate-700/50 text-sm shadow-sm focus:ring-sky-500 focus:border-sky-500"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>

                    {/* Table */}
                    <div className="bg-slate-800/70 backdrop-blur-sm rounded-2xl shadow-xl border border-slate-700/30 overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-slate-200">
                                <thead className="bg-slate-800/50">
                                    <tr>
                                        <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider cursor-pointer group select-none" onClick={() => handleSort('email')}>
                                            <div className="flex items-center gap-2">Author <SortIcon columnKey="email" /></div>
                                        </th>
                                        <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Final Arrival</th>
                                        <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Final Departure</th>
                                        <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Proposed Arrival</th>
                                        <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Proposed Departure</th>
                                        <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Status</th>
                                        <th className="px-6 py-4 text-right text-xs font-bold text-slate-400 uppercase tracking-wider">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-slate-800/50 divide-y divide-slate-100">
                                    {isLoading ? (
                                        <tr>
                                            <td colSpan="7" className="px-6 py-12 text-center">
                                                <Loader2 className="w-8 h-8 text-sky-500 animate-spin mx-auto" />
                                            </td>
                                        </tr>
                                    ) : sorted.length === 0 ? (
                                        <tr>
                                            <td colSpan="7" className="px-6 py-12 text-center text-slate-400">
                                                No travel plan submissions found.
                                            </td>
                                        </tr>
                                    ) : sorted.map((row, idx) => {
                                        const arrivalChanged = row.hasPending && row.proposedArrival !== row.finalArrival;
                                        const departureChanged = row.hasPending && row.proposedDeparture !== row.finalDeparture;

                                        return (
                                            <tr key={idx} className="hover:bg-slate-800/50 transition-colors">
                                                <td className="px-6 py-4">
                                                    <div className="font-medium text-white text-sm">{row.email}</div>
                                                    {row.name && <div className="text-xs text-slate-400">{row.name}</div>}
                                                </td>
                                                <td className="px-6 py-4 text-sm text-slate-200 font-medium">{row.finalArrival || '—'}</td>
                                                <td className="px-6 py-4 text-sm text-slate-200 font-medium">{row.finalDeparture || '—'}</td>
                                                <td className={`px-6 py-4 text-sm font-medium ${arrivalChanged ? 'text-amber-300 bg-amber-50' : 'text-slate-400'}`}>
                                                    {row.proposedArrival || '—'}
                                                </td>
                                                <td className={`px-6 py-4 text-sm font-medium ${departureChanged ? 'text-amber-300 bg-amber-50' : 'text-slate-400'}`}>
                                                    {row.proposedDeparture || '—'}
                                                </td>
                                                <td className="px-6 py-4">
                                                    {row.hasPending ? (
                                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300">
                                                            <Clock size={12} /> Pending
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300">
                                                            <CheckCircle2 size={12} /> Confirmed
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    {row.hasPending && (
                                                        <div className="flex items-center justify-end gap-2">
                                                            <button
                                                                onClick={() => handleApprove(row.changeRequestId)}
                                                                className="px-3 py-1.5 text-xs font-bold text-emerald-300 bg-emerald-500/20 hover:bg-emerald-500/25 rounded-lg transition-colors"
                                                            >
                                                                Approve
                                                            </button>
                                                            <button
                                                                onClick={() => handleReject(row.changeRequestId)}
                                                                className="px-3 py-1.5 text-xs font-bold text-red-300 bg-red-500/20 hover:bg-red-500/25 rounded-lg transition-colors"
                                                            >
                                                                Reject
                                                            </button>
                                                        </div>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                        </>
                    ) : (
                        <div className="bg-slate-800/70 backdrop-blur-sm rounded-2xl shadow-xl border border-slate-700/30 overflow-hidden">
                            <div className="p-6 border-b border-slate-700/30 bg-slate-800/50">
                                <h3 className="text-lg font-bold text-white">Change Request Logs</h3>
                                <p className="text-sm text-slate-400">History of all requested travel plan modifications.</p>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-slate-200">
                                    <thead className="bg-slate-800/50">
                                        <tr>
                                            <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Date</th>
                                            <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Author</th>
                                            <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Proposed Arrival</th>
                                            <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Proposed Departure</th>
                                            <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-slate-800/50 divide-y divide-slate-100">
                                        {isLoading ? (
                                            <tr>
                                                <td colSpan="5" className="px-6 py-12 text-center">
                                                    <Loader2 className="w-8 h-8 text-sky-500 animate-spin mx-auto" />
                                                </td>
                                            </tr>
                                        ) : logs.length === 0 ? (
                                            <tr>
                                                <td colSpan="5" className="px-6 py-12 text-center text-slate-400">
                                                    No history logs found.
                                                </td>
                                            </tr>
                                        ) : logs.map((log) => {
                                            const proposed = log.proposedAnswers instanceof Map
                                                ? Object.fromEntries(log.proposedAnswers)
                                                : log.proposedAnswers || {};
                                            return (
                                                <tr key={log._id} className="hover:bg-slate-800/50 transition-colors">
                                                    <td className="px-6 py-4 text-sm text-slate-400 whitespace-nowrap">
                                                        {new Date(log.createdAt).toLocaleString()}
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <div className="font-medium text-white text-sm">{log.userId?.email || 'Unknown'}</div>
                                                        {log.userId?.name && <div className="text-xs text-slate-400">{log.userId.name}</div>}
                                                    </td>
                                                    <td className="px-6 py-4 text-sm text-slate-200 font-medium">{proposed[arrivalQId] || '—'}</td>
                                                    <td className="px-6 py-4 text-sm text-slate-200 font-medium">{proposed[departureQId] || '—'}</td>
                                                    <td className="px-6 py-4">
                                                        {log.status === 'PENDING' && (
                                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300">
                                                                <Clock size={12} /> Pending
                                                            </span>
                                                        )}
                                                        {log.status === 'APPROVED' && (
                                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300">
                                                                <CheckCircle2 size={12} /> Approved
                                                            </span>
                                                        )}
                                                        {log.status === 'REJECTED' && (
                                                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-red-500/20 text-red-300">
                                                                <XCircle size={12} /> Rejected
                                                            </span>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
