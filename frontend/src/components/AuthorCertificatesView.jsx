import { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import API_URL from '../api';
import { AuthContext } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Award, Download, FileText, Loader2 } from 'lucide-react';

export default function AuthorCertificatesView() {
    const { user } = useContext(AuthContext);
    const [certificates, setCertificates] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchCertificates = async () => {
            try {
                const { data } = await axios.get(`${API_URL}/api/certificates/my`, {
                    headers: { Authorization: `Bearer ${user.token}` }
                });
                setCertificates(data);
            } catch (err) {
                toast.error('Failed to load certificates');
            } finally {
                setIsLoading(false);
            }
        };
        fetchCertificates();
    }, [user]);

    // Group certificates by conference
    const grouped = certificates.reduce((acc, cert) => {
        const confName = cert.conferenceId?.name || 'Unknown Conference';
        if (!acc[confName]) acc[confName] = [];
        acc[confName].push(cert);
        return acc;
    }, {});

    return (
        <div className="p-4 sm:p-8 max-w-6xl mx-auto animate-fade-in mobile-content-padding lg:!pt-8">
            <div className="flex items-center gap-3 mb-8">
                <div className="w-12 h-12 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shadow-inner">
                    <Award size={28} strokeWidth={2.5} />
                </div>
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">My Certificates</h1>
                    <p className="text-slate-400 mt-1">View and download your conference certificates.</p>
                </div>
            </div>

            {isLoading ? (
                <div className="flex justify-center items-center h-64">
                    <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
                </div>
            ) : certificates.length === 0 ? (
                <div className="bg-slate-700/30 rounded-2xl p-12 text-center border-2 border-dashed border-slate-700/50">
                    <Award size={48} className="mx-auto text-slate-300 mb-4" strokeWidth={1} />
                    <p className="text-slate-400 font-medium">No certificates available yet.</p>
                    <p className="text-slate-400 text-sm mt-1">Certificates will appear here once your conference admin uploads them.</p>
                </div>
            ) : (
                <div className="space-y-8">
                    {Object.entries(grouped).map(([confName, certs], idx) => (
                        <div key={confName} className="animate-fade-in-up" style={{ animationDelay: `${idx * 100}ms` }}>
                            <div className="flex items-center gap-2 mb-4">
                                <div className="bg-indigo-500/15 text-indigo-400 text-xs font-bold px-3 py-1 rounded-full">
                                    {certs[0]?.conferenceId?.shortName || ''}
                                </div>
                                <h2 className="text-xl font-bold text-slate-100">{confName}</h2>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                {certs.map((cert) => (
                                    <div
                                        key={cert._id}
                                        className="bg-slate-800/70 backdrop-blur-sm p-5 rounded-2xl shadow-lg border border-slate-700/30 hover:shadow-xl hover:border-amber-500/30 transition-all group"
                                    >
                                        <div className="flex items-start gap-3 mb-4">
                                            <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center flex-shrink-0">
                                                <FileText size={20} />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <h3 className="font-bold text-white text-sm truncate" title={cert.originalName}>
                                                    {cert.originalName}
                                                </h3>
                                                <p className="text-xs text-slate-400 mt-1">
                                                    Uploaded {new Date(cert.createdAt).toLocaleDateString()}
                                                </p>
                                            </div>
                                        </div>

                                        <a
                                            href={`${API_URL}/${cert.filePath}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="w-full bg-amber-500/15 hover:bg-amber-500/20 text-amber-300 py-2.5 rounded-xl font-medium text-sm flex items-center justify-center gap-2 transition-all group-hover:bg-amber-100"
                                        >
                                            <Download size={16} />
                                            View / Download
                                        </a>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
