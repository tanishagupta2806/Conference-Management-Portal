import { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import API_URL from '../api';
import { AuthContext } from '../context/AuthContext';
import { DownloadCloud, Layout, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AdminDataExport() {
    const { user } = useContext(AuthContext);
    const [conferences, setConferences] = useState([]);
    const [selectedConfId, setSelectedConfId] = useState('');
    const [forms, setForms] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isExporting, setIsExporting] = useState(false);

    // Fetch all conferences on load
    useEffect(() => {
        if (user?.token) {
            axios.get(`${API_URL}/api/conferences`, {
                headers: { Authorization: `Bearer ${user.token}` }
            }).then(res => {
                setConferences(res.data);
                if (res.data.length > 0) {
                    setSelectedConfId(res.data[0]._id);
                }
            }).catch(() => toast.error("Failed to load conferences"));
        }
    }, [user]);

    // Fetch forms when selected conference changes
    useEffect(() => {
        if (selectedConfId && user?.token) {
            setIsLoading(true);
            axios.get(`${API_URL}/api/forms/${selectedConfId}`, {
                headers: { Authorization: `Bearer ${user.token}` }
            }).then(res => {
                setForms(res.data);
            }).catch(() => {
                toast.error("Failed to load forms for this conference");
            }).finally(() => {
                setIsLoading(false);
            });
        }
    }, [selectedConfId, user]);

    const handleExport = async (formId, formTitle) => {
        try {
            setIsExporting(true);
            const response = await axios.get(`${API_URL}/api/export/forms/${formId}/excel`, {
                headers: { Authorization: `Bearer ${user.token}` },
                responseType: 'blob', // Crucial for file downloads
            });

            // Create blob link to download
            const url = window.URL.createObjectURL(new Blob([response.data], {
                type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            }));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `${formTitle.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_export.xlsx`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);

            toast.success("Export successful!");
        } catch (error) {
            console.error(error);
            toast.error("Failed to export data");
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <div className="p-4 sm:p-8 mobile-content-padding lg:!pt-8">
            <div className="flex justify-between items-center mb-8 animate-fade-in">
                <div>
                    <h1 className="text-3xl font-bold text-white tracking-tight">Data Export Hub</h1>
                    <p className="text-slate-400 mt-1">Download raw submission data for any form as an Excel spreadsheet.</p>
                </div>
                {conferences.length > 0 && (
                    <div className="w-64">
                        <select
                            value={selectedConfId}
                            onChange={(e) => setSelectedConfId(e.target.value)}
                            className="w-full bg-slate-800/70 backdrop-blur-sm border border-slate-700/50 text-slate-100 text-sm rounded-xl focus:ring-violet-500 focus:border-violet-500 p-2.5 shadow-sm"
                        >
                            {conferences.map(conf => (
                                <option key={conf._id} value={conf._id}>{conf.name}</option>
                            ))}
                        </select>
                    </div>
                )}
            </div>

            {isLoading ? (
                <div className="flex justify-center items-center h-64">
                    <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
                </div>
            ) : forms.length === 0 ? (
                <div className="bg-slate-800/70 backdrop-blur-sm border border-slate-700/50 rounded-2xl p-12 text-center shadow-sm">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-slate-800/50 mb-4">
                        <Layout className="w-8 h-8 text-slate-400" />
                    </div>
                    <h3 className="text-lg font-bold text-white mb-1">No forms found</h3>
                    <p className="text-slate-400 text-sm max-w-sm mx-auto">There are no forms dispatched for the selected conference yet.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {forms.map((form, i) => (
                        <div key={form._id} className="bg-slate-800/70 backdrop-blur-sm border border-slate-700/30 rounded-2xl p-6 shadow-lg shadow-black/50 hover:shadow-xl hover:border-indigo-500/20 transition-all animate-fade-in-up" style={{ animationDelay: `${i * 100}ms` }}>
                            <div className="flex items-start justify-between mb-4">
                                <div className="p-3 bg-indigo-500/15 rounded-xl text-indigo-400">
                                    <FileTextIcon formType={form.title} />
                                </div>
                                <span className="text-xs font-bold px-2.5 py-1 bg-slate-700/30 text-slate-300 rounded-lg uppercase tracking-wide">
                                    {form.targetRole.join(', ')}
                                </span>
                            </div>

                            <h3 className="text-lg font-bold text-slate-100 mb-1 line-clamp-1" title={form.title}>{form.title}</h3>
                            <p className="text-sm text-slate-400 mb-6">{form.questions?.length || 0} Data Fields</p>

                            <button
                                onClick={() => handleExport(form._id, form.title)}
                                disabled={isExporting}
                                className="w-full flex items-center justify-center gap-2 bg-indigo-500/15 hover:bg-indigo-500/20 text-indigo-300 font-semibold py-2.5 rounded-xl transition-colors disabled:opacity-50"
                            >
                                {isExporting ? <Loader2 size={18} className="animate-spin" /> : <DownloadCloud size={18} />}
                                Export to Excel
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

// Helper icon component
function FileTextIcon({ formType }) {
    if (formType.toLowerCase().includes('travel')) return <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.2-1.1.6L3 8l5.5 4L5 15.5 2 16l.5 3L6 18.5 8 20l4.5-3.5L16 22l1.2-.7c.4-.2.7-.6.6-1.1Z" /></svg>;
    return <Layout size={24} />;
}
