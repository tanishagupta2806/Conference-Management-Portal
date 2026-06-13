import { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import API_URL from '../api';
import { AuthContext } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Search, ArrowUpDown, ArrowUp, ArrowDown, Loader2, Users, AlertCircle } from 'lucide-react';

export default function AuthorPaperList({ conferences, selectedConf, onConfChange }) {
    const { user } = useContext(AuthContext);
    const [papers, setPapers] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [sortConfig, setSortConfig] = useState({ key: 'paperId', direction: 'asc' });

    useEffect(() => {
        if (!selectedConf) return;
        const fetchPapers = async () => {
            setIsLoading(true);
            try {
                const { data } = await axios.get(`${API_URL}/api/papers/${selectedConf}`, {
                    headers: { Authorization: `Bearer ${user.token}` }
                });
                setPapers(data);
            } catch (err) {
                toast.error('Failed to load papers');
            } finally {
                setIsLoading(false);
            }
        };
        fetchPapers();
    }, [selectedConf, user]);

    // Flatten (author, paperId) pairs
    const flatRows = [];
    for (const paper of papers) {
        if (paper.presenters && paper.presenters.length > 0) {
            for (const presenter of paper.presenters) {
                flatRows.push({
                    authorEmail: presenter.email,
                    paperId: paper.paperId,
                    paperTitle: paper.title || 'Untitled'
                });
            }
        } else {
            flatRows.push({
                authorEmail: '—',
                paperId: paper.paperId,
                paperTitle: paper.title || 'Untitled'
            });
        }
    }

    // Filter
    const filtered = flatRows.filter(row => {
        if (!searchTerm) return true;
        const term = searchTerm.toLowerCase();
        return row.authorEmail.toLowerCase().includes(term) ||
               row.paperId.toLowerCase().includes(term) ||
               row.paperTitle.toLowerCase().includes(term);
    });

    // Sort
    const sorted = [...filtered].sort((a, b) => {
        const { key, direction } = sortConfig;
        let valA = '', valB = '';

        if (key === 'paperId') {
            const parseId = (id) => parseInt((id || '').replace(/\D/g, ''), 10) || 0;
            valA = parseId(a.paperId);
            valB = parseId(b.paperId);
        } else if (key === 'authorEmail') {
            valA = a.authorEmail.toLowerCase();
            valB = b.authorEmail.toLowerCase();
        } else if (key === 'paperTitle') {
            valA = a.paperTitle.toLowerCase();
            valB = b.paperTitle.toLowerCase();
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
        <div>
            {/* Stats */}
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 mb-8">
                <div className="bg-slate-800/70 backdrop-blur-sm p-4 rounded-xl border border-slate-700/30 shadow-sm">
                    <div className="text-slate-400 text-sm font-medium">Total Papers</div>
                    <div className="text-2xl font-bold text-slate-100">{papers.length}</div>
                </div>
                <div className="bg-indigo-500/15 p-4 rounded-xl border border-indigo-500/20 shadow-sm">
                    <div className="text-indigo-400 text-sm font-medium">Total Author-Paper Entries</div>
                    <div className="text-2xl font-bold text-indigo-300">{flatRows.length}</div>
                </div>
                <div className="bg-emerald-500/15 p-4 rounded-xl border border-emerald-500/20 shadow-sm">
                    <div className="text-emerald-400 text-sm font-medium">Unique Authors</div>
                    <div className="text-2xl font-bold text-emerald-300">
                        {new Set(flatRows.map(r => r.authorEmail).filter(e => e !== '—')).size}
                    </div>
                </div>
            </div>

            {/* Search */}
            <div className="mb-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
                <div className="relative w-full sm:max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input
                        type="text"
                        placeholder="Search by Author Email, Paper ID, or Title..."
                        className="w-full pl-10 pr-4 py-2 border border-slate-600 rounded-xl bg-slate-700/50 text-sm shadow-sm focus:ring-violet-500 focus:border-violet-500 transition-shadow"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                {searchTerm && (
                    <div className="text-sm text-slate-400 font-medium">
                        Showing {sorted.length} result(s)
                    </div>
                )}
            </div>

            {/* Table */}
            <div className="bg-slate-800/70 backdrop-blur-sm rounded-2xl sm:rounded-3xl shadow-xl border border-slate-700/30 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-200">
                        <thead className="bg-slate-800/50">
                            <tr>
                                <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider cursor-pointer group select-none" onClick={() => handleSort('authorEmail')}>
                                    <div className="flex items-center gap-2">Author Email <SortIcon columnKey="authorEmail" /></div>
                                </th>
                                <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider cursor-pointer group select-none" onClick={() => handleSort('paperId')}>
                                    <div className="flex items-center gap-2">Paper ID <SortIcon columnKey="paperId" /></div>
                                </th>
                                <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider cursor-pointer group select-none" onClick={() => handleSort('paperTitle')}>
                                    <div className="flex items-center gap-2">Paper Title <SortIcon columnKey="paperTitle" /></div>
                                </th>
                            </tr>
                        </thead>
                        <tbody className="bg-slate-800/50 divide-y divide-slate-100">
                            {isLoading ? (
                                <tr>
                                    <td colSpan="3" className="px-6 py-12 text-center">
                                        <Loader2 className="w-8 h-8 text-indigo-500 animate-spin mx-auto" />
                                    </td>
                                </tr>
                            ) : sorted.length === 0 ? (
                                <tr>
                                    <td colSpan="3" className="px-6 py-12 text-center">
                                        <div className="flex flex-col items-center gap-3 text-slate-400">
                                            <AlertCircle size={48} strokeWidth={1} />
                                            <p>No author-paper registrations found for this conference.</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : sorted.map((row, idx) => (
                                <tr key={`${row.authorEmail}-${row.paperId}-${idx}`} className="hover:bg-slate-800/50 transition-colors animate-fade-in-up" style={{ animationDelay: `${Math.min(idx, 20) * 30}ms` }}>
                                    <td className="px-6 py-4 text-sm">
                                        <div className="flex items-center gap-2">
                                            <div className="w-7 h-7 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center flex-shrink-0">
                                                <Users size={14} />
                                            </div>
                                            <span className="font-medium text-white">{row.authorEmail}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-white">{row.paperId}</td>
                                    <td className="px-6 py-4 text-sm text-slate-200 max-w-xs">
                                        <span className="line-clamp-2">{row.paperTitle}</span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
