import { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import API_URL from '../api';
import { AuthContext } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react';

export default function ChairPapersView() {
    const { user } = useContext(AuthContext);
    const [papers, setPapers] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    // Fetch papers for the Chair's assigned conference
    useEffect(() => {
        if (!user?.conferenceId) return;

        const fetchPapers = async () => {
            try {
                const { data } = await axios.get(`${API_URL}/api/papers/${user.conferenceId}`, {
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
    }, [user]);

    return (
        <div className="p-4 sm:p-8 animate-fade-in mobile-content-padding lg:!pt-8">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-white tracking-tight">Conference Papers</h1>
                    <p className="text-slate-400 mt-1">View the accepted papers and the registration status of the presenters.</p>
                </div>
            </div>

            <div className="bg-slate-800/70 backdrop-blur-sm rounded-3xl shadow-xl border border-slate-700/30 overflow-hidden">
                <table className="min-w-full divide-y divide-slate-200">
                    <thead className="bg-slate-800/50">
                        <tr>
                            <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Paper ID</th>
                            <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Title</th>
                            <th className="px-6 py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-wider">Presenting Authors</th>
                        </tr>
                    </thead>
                    <tbody className="bg-slate-800/50 divide-y divide-slate-100">
                        {papers.map((paper, idx) => (
                            <tr key={paper.paperId || idx} className="hover:bg-slate-800/50 transition-colors animate-fade-in-up" style={{ animationDelay: `${idx * 50}ms` }}>
                                <td className="px-6 py-5 whitespace-nowrap text-sm font-bold text-indigo-400">{paper.paperId}</td>
                                <td className="px-6 py-5 text-sm text-slate-100 font-medium max-w-xs">{paper.title}</td>
                                <td className="px-6 py-5 text-sm text-slate-300">
                                    <div className="flex flex-col gap-1">
                                        {paper.presenters.map((p, i) => (
                                            <div key={i} className="flex items-center gap-2">
                                                <span className="font-medium">{p.email}</span>
                                            </div>
                                        ))}
                                    </div>
                                </td>
                            </tr>
                        ))}
                        {isLoading ? (
                            <tr>
                                <td colSpan="3" className="px-6 py-12 text-center">
                                    <Loader2 className="w-8 h-8 text-indigo-500 animate-spin mx-auto" />
                                </td>
                            </tr>
                        ) : papers.length === 0 && (
                            <tr>
                                <td colSpan="3" className="px-6 py-12 text-center text-slate-400">
                                    No papers form this conference have been mapped yet.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
