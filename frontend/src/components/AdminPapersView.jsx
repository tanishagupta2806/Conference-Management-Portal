import { useState, useEffect, useContext, useRef } from 'react';
import axios from 'axios';
import API_URL from '../api';
import { AuthContext } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { CheckCircle2, XCircle, AlertTriangle, Upload, FileSpreadsheet, Search, ArrowUpDown, ArrowUp, ArrowDown, Loader2, Users } from 'lucide-react';
import AuthorPaperList from './AuthorPaperList';

export default function AdminPapersView() {
    const { user } = useContext(AuthContext);
    const [conferences, setConferences] = useState([]);
    const [selectedConf, setSelectedConf] = useState('');
    const [papers, setPapers] = useState([]);
    const [isUploading, setIsUploading] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [sortConfig, setSortConfig] = useState({ key: 'paperId', direction: 'asc' });
    const fileInputRef = useRef(null);
    const [activeTab, setActiveTab] = useState('reconciliation');

    // Fetch conferences for the dropdown
    useEffect(() => {
        const fetchConfs = async () => {
            try {
                const { data } = await axios.get(`${API_URL}/api/conferences`, {
                    headers: { Authorization: `Bearer ${user.token}` }
                });
                setConferences(data);
                if (data.length > 0) setSelectedConf(data[0]._id);
            } catch (err) {
                toast.error('Failed to load conferences');
            }
        };
        fetchConfs();
    }, [user]);

    // Fetch papers when the selected conference changes
    const fetchPapers = async () => {
        if (!selectedConf) return;
        setIsLoading(true);
        try {
            const { data } = await axios.get(`${API_URL}/api/papers/${selectedConf}/reconciliation`, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            setPapers(data);
        } catch (err) {
            toast.error('Failed to load papers');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchPapers();
    }, [selectedConf, user]);

    const handleFileUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file || !selectedConf) return;

        setIsUploading(true);
        const formData = new FormData();
        formData.append('file', file);

        try {
            const { data } = await axios.post(`${API_URL}/api/papers/${selectedConf}/expected`, formData, {
                headers: { 
                    Authorization: `Bearer ${user.token}`,
                    'Content-Type': 'multipart/form-data'
                }
            });
            toast.success(data.message || 'File uploaded successfully');
            fetchPapers();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to upload expected papers');
        } finally {
            setIsUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    // Derived state for filtering and sorting
    const processedPapers = papers
        .filter(p => {
            if (!searchTerm) return true;
            const term = searchTerm.toLowerCase();
            const pId = (p.expected?.paperId || p.actual?.paperId || '').toLowerCase();
            const expTitle = (p.expected?.title || '').toLowerCase();
            const actTitle = (p.actual?.title || '').toLowerCase();
            
            const expEmails = (p.expected?.authorEmails || []).join(' ').toLowerCase();
            const actEmails = (p.actual?.presenters?.map(pr => pr.email) || []).join(' ').toLowerCase();

            return pId.includes(term) || 
                   expTitle.includes(term) || actTitle.includes(term) || 
                   expEmails.includes(term) || actEmails.includes(term);
        })
        .sort((a, b) => {
            if (!sortConfig) return 0;
            const { key, direction } = sortConfig;
            
            let valA = '';
            let valB = '';

            if (key === 'status') {
                valA = a.status;
                valB = b.status;
            } else if (key === 'paperId') {
                const parseId = (id) => parseInt((id || '').replace(/\D/g, ''), 10) || 0;
                valA = parseId(a.expected?.paperId || a.actual?.paperId);
                valB = parseId(b.expected?.paperId || b.actual?.paperId);
            } else if (key === 'title') {
                valA = (a.actual?.title || a.expected?.title || '').toLowerCase();
                valB = (b.actual?.title || b.expected?.title || '').toLowerCase();
            } else if (key === 'authors') {
                valA = (a.expected?.authorEmails || a.actual?.presenters?.map(pr => pr.email) || []).join(',').toLowerCase();
                valB = (b.expected?.authorEmails || b.actual?.presenters?.map(pr => pr.email) || []).join(',').toLowerCase();
            }

            if (valA < valB) return direction === 'asc' ? -1 : 1;
            if (valA > valB) return direction === 'asc' ? 1 : -1;
            return 0;
        });

    const handleSort = (key) => {
        let direction = 'asc';
        if (sortConfig.key === key && sortConfig.direction === 'asc') direction = 'desc';
        setSortConfig({ key, direction });
    };

    const SortIcon = ({ columnKey }) => {
        if (sortConfig.key !== columnKey) return <ArrowUpDown size={14} className="text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />;
        return sortConfig.direction === 'asc' ? <ArrowUp size={14} className="text-indigo-400" /> : <ArrowDown size={14} className="text-indigo-400" />;
    };

    return (
        <div className="p-4 sm:p-8 animate-fade-in mobile-content-padding lg:!pt-8">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Papers & Presenters</h1>
                    <p className="text-slate-400 mt-1 text-sm sm:text-base">Cross-reference master list of papers mapped to their registered users.</p>
                </div>

                <div className="flex items-center gap-4 w-full sm:w-auto">
                    <label className="text-sm font-medium text-slate-200 hidden sm:block">Filter by Conference:</label>
                    <select
                        className="border-slate-600 rounded-xl px-4 py-2 bg-slate-700/50 text-sm shadow-sm focus:ring-violet-500 focus:border-violet-500 w-full sm:w-auto"
                        value={selectedConf}
                        onChange={(e) => setSelectedConf(e.target.value)}
                    >
                        {conferences.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                    </select>
                </div>
            </div>

            {/* Tab Navigation */}
            <div className="flex gap-1 bg-slate-700/30 p-1 rounded-xl mb-8 w-fit">
                <button
                    onClick={() => setActiveTab('reconciliation')}
                    className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2 ${
                        activeTab === 'reconciliation'
                            ? 'bg-slate-700/50 text-white shadow-sm'
                            : 'text-slate-400 hover:text-slate-200'
                    }`}
                >
                    <FileSpreadsheet size={16} /> Reconciliation
                </button>
                <button
                    onClick={() => setActiveTab('authorPaper')}
                    className={`px-5 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2 ${
                        activeTab === 'authorPaper'
                            ? 'bg-slate-700/50 text-white shadow-sm'
                            : 'text-slate-400 hover:text-slate-200'
                    }`}
                >
                    <Users size={16} /> Author-Paper List
                </button>
            </div>

            {activeTab === 'authorPaper' ? (
                <AuthorPaperList conferences={conferences} selectedConf={selectedConf} onConfChange={setSelectedConf} />
            ) : (
            <>

            {selectedConf && (
                <div className="mb-8 bg-slate-800/70 backdrop-blur-sm p-4 sm:p-6 rounded-2xl shadow-sm border border-slate-700/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 transition-all animate-fade-in-up">
                    <div>
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-100 to-violet-100 text-indigo-400 flex items-center justify-center shadow-inner mb-3">
                            <FileSpreadsheet size={24} />
                        </div>
                        <h2 className="text-lg font-bold text-slate-100">Expected Papers</h2>
                        <p className="text-sm text-slate-400 mt-1 max-w-lg">
                            Upload a <strong>.xlsx</strong> or <strong>.csv</strong> file containing <code className="bg-slate-700/30 px-1 rounded">Paper ID</code>, <code className="bg-slate-700/30 px-1 rounded">Title</code>, and <code className="bg-slate-700/30 px-1 rounded">Authors Email</code> to map expected submissions against actual registered forms.
                        </p>
                    </div>
                    <div>
                        <input
                            type="file"
                            accept=".xlsx, .csv"
                            ref={fileInputRef}
                            onChange={handleFileUpload}
                            className="hidden"
                            id="expected-papers-upload"
                        />
                        <label
                            htmlFor="expected-papers-upload"
                            className="flex-1 sm:flex-none flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white px-6 py-2.5 rounded-xl text-sm font-medium shadow-lg shadow-indigo-500/30 transition-all hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
                        >
                            <Upload size={18} className={isUploading ? "animate-bounce" : ""} />
                            {isUploading ? 'Uploading...' : 'Upload Excel'}
                        </label>
                    </div>
                </div>
            )}

            {/* Stats Summary */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-8">
                <div className="bg-slate-800/70 backdrop-blur-sm p-4 rounded-xl border border-slate-700/30 shadow-sm">
                    <div className="text-slate-400 text-sm font-medium">Total Entries</div>
                    <div className="text-2xl font-bold text-slate-100">{papers.length}</div>
                </div>
                <div className="bg-emerald-500/15 p-4 rounded-xl border border-emerald-500/20 shadow-sm">
                    <div className="text-emerald-400 text-sm font-medium">Matched</div>
                    <div className="text-2xl font-bold text-emerald-300">{papers.filter(p => p.status === 'MATCH').length}</div>
                </div>
                <div className="bg-amber-500/15 p-4 rounded-xl border border-amber-500/20 shadow-sm">
                    <div className="text-amber-400 text-sm font-medium">Missing in Forms</div>
                    <div className="text-2xl font-bold text-amber-300">{papers.filter(p => p.status === 'MISSING').length}</div>
                </div>
                <div className="bg-blue-500/15 p-4 rounded-xl border border-blue-500/20 shadow-sm">
                    <div className="text-blue-400 text-sm font-medium">Extra (Not in Excel)</div>
                    <div className="text-2xl font-bold text-blue-300">{papers.filter(p => p.status === 'EXTRA').length}</div>
                </div>
            </div>

            {/* Search Bar */}
            <div className="mb-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
                <div className="relative w-full sm:max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input
                        type="text"
                        placeholder="Search by Paper ID, Title, or Email..."
                        className="w-full pl-10 pr-4 py-2 border border-slate-600 rounded-xl bg-slate-700/50 text-sm shadow-sm focus:ring-violet-500 focus:border-violet-500 transition-shadow"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                {searchTerm && (
                    <div className="text-sm text-slate-400 font-medium">
                        Showing {processedPapers.length} result(s)
                    </div>
                )}
            </div>

            <div className="bg-slate-800/70 backdrop-blur-sm rounded-2xl sm:rounded-3xl shadow-xl border border-slate-700/30 overflow-hidden">
                <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200">
                    <thead className="bg-slate-800/50">
                        <tr>
                            <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider cursor-pointer group select-none" onClick={() => handleSort('status')}>
                                <div className="flex items-center gap-2">Status <SortIcon columnKey="status"/></div>
                            </th>
                            <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider cursor-pointer group select-none" onClick={() => handleSort('paperId')}>
                                <div className="flex items-center gap-2">Paper ID <SortIcon columnKey="paperId"/></div>
                            </th>
                            <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider cursor-pointer group select-none" onClick={() => handleSort('title')}>
                                <div className="flex items-center gap-2">Title <SortIcon columnKey="title"/></div>
                            </th>
                            <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider cursor-pointer group select-none" onClick={() => handleSort('authors')}>
                                <div className="flex items-center gap-2">Authors / Presenters <SortIcon columnKey="authors"/></div>
                            </th>
                        </tr>
                    </thead>
                    <tbody className="bg-slate-800/50 divide-y divide-slate-100">
                        {processedPapers.map((pRecord, idx) => {
                            const { status, expected, actual } = pRecord;
                            const pId = expected ? expected.paperId : actual?.paperId;
                            
                            const titleMatch = !expected?.title || !actual?.title || expected.title.trim().toLowerCase() === actual.title.trim().toLowerCase();
                            
                            const expectedEmails = expected?.authorEmails || [];
                            const actualEmails = actual?.presenters?.map(p => p.email) || [];
                            const sortedExpected = [...expectedEmails].sort().join(',');
                            const sortedActual = [...actualEmails].sort().join(',');
                            const authorsMatch = expectedEmails.length === 0 || sortedExpected === sortedActual;
                            
                            const hasMismatch = status === 'MATCH' && (!titleMatch || !authorsMatch);

                            let statusBadge = null;
                            if (status === 'MATCH') {
                                statusBadge = (
                                    <div className="flex flex-col gap-2 items-start">
                                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-emerald-500/20 text-emerald-300"><CheckCircle2 size={14}/> Match</span>
                                        {hasMismatch && (
                                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-700 uppercase tracking-widest"><AlertTriangle size={12}/> Data Mismatch</span>
                                        )}
                                    </div>
                                );
                            } else if (status === 'MISSING') {
                                statusBadge = <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-amber-500/20 text-amber-300"><AlertTriangle size={14}/> Missing Form</span>;
                            } else {
                                statusBadge = <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700"><XCircle size={14}/> Extra / Unknown</span>;
                            }

                            return (
                                <tr key={pId || idx} className="hover:bg-slate-800/50 transition-colors animate-fade-in-up" style={{ animationDelay: `${idx * 50}ms` }}>
                                    <td className="px-6 py-5 whitespace-nowrap">{statusBadge}</td>
                                    <td className="px-6 py-5 whitespace-nowrap text-sm font-bold text-white">{pId}</td>
                                    
                                    <td className="px-6 py-5 text-sm text-slate-100 max-w-xs">
                                        {status === 'MATCH' ? (
                                            <div>
                                                <div className="font-semibold text-white line-clamp-2" title="Form Input">{actual?.title}</div>
                                                {!titleMatch && (
                                                    <div className="text-xs text-rose-600 mt-2 font-medium bg-rose-50 px-2 py-1.5 rounded border border-rose-100" title="Expected Input">
                                                        <span className="uppercase text-[10px] font-bold tracking-wider block mb-0.5 text-rose-400">Expected Title:</span>
                                                        <span className="line-clamp-2">{expected?.title}</span>
                                                    </div>
                                                )}
                                            </div>
                                        ) : status === 'MISSING' ? (
                                            <div className="text-slate-400 italic line-clamp-2">{expected?.title || 'Unknown Title'}</div>
                                        ) : (
                                            <div className="font-semibold text-white line-clamp-2">{actual?.title || 'Untitled'}</div>
                                        )}
                                    </td>
                                    
                                    <td className="px-6 py-5 text-sm">
                                        <div className="flex flex-col gap-1">
                                            {status === 'MISSING' ? (
                                                expected?.authorEmails?.map((email, i) => (
                                                    <span key={i} className="text-amber-300 font-medium">{email}</span>
                                                ))
                                            ) : status === 'EXTRA' ? (
                                                actual?.presenters?.map((p, i) => (
                                                    <span key={i} className="text-blue-700 font-medium">{p.email}</span>
                                                ))
                                            ) : (
                                                <div className="flex flex-col gap-2">
                                                    <div>
                                                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Submitted Form Emails:</div>
                                                        {actual?.presenters?.map((p, i) => {
                                                            const isExpected = expectedEmails.length === 0 || expectedEmails.includes(p.email);
                                                            return (
                                                                <div key={i} className={`font-medium flex items-center gap-1.5 ${isExpected ? 'text-emerald-300' : 'text-rose-600'}`}>
                                                                    {isExpected ? <CheckCircle2 size={12}/> : <XCircle size={12} title="Unexpected author"/>}
                                                                    {p.email}
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                    {!authorsMatch && expectedEmails.length > 0 && (
                                                        <div className="bg-rose-50 p-2 rounded border border-rose-100 mt-2">
                                                            <div className="text-[10px] font-bold text-rose-800 uppercase tracking-wider mb-1.5">Missing from Expected:</div>
                                                            {expectedEmails.filter(e => !actualEmails.includes(e)).map((email, i) => (
                                                                <div key={i} className="text-xs font-medium text-rose-700">{email}</div>
                                                            ))}
                                                            {expectedEmails.filter(e => !actualEmails.includes(e)).length === 0 && (
                                                                <div className="text-xs italic text-rose-600">None entirely missing, just unexpected additions.</div>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                        {isLoading ? (
                            <tr>
                                <td colSpan="4" className="px-6 py-12 text-center">
                                    <Loader2 className="w-8 h-8 text-indigo-500 animate-spin mx-auto" />
                                </td>
                            </tr>
                        ) : papers.length === 0 && (
                            <tr>
                                <td colSpan="4" className="px-6 py-12 text-center text-slate-400">
                                    No records exist. Upload expected papers or wait for registrations.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
                </div>
            </div>
            </>
            )}
        </div>
    );
}
