import { LayoutDashboard, FileText, Download, BookOpen, PlusCircle, ChevronDown } from 'lucide-react';
import { useState, useEffect, useContext, createContext } from 'react';
import axios from 'axios';
import API_URL from '../api';
import { AuthContext } from '../context/AuthContext';
import { Routes, Route } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import ChairFillForms from '../components/ChairFillForms';
import FormBuilderModal from '../components/FormBuilderModal';
import toast from 'react-hot-toast';
import { Loader2, Layout, DownloadCloud } from 'lucide-react';

// Context to share selected conference across all Chair sub-views
export const ChairConferenceContext = createContext(null);

function ChairFormsView() {
    const { user } = useContext(AuthContext);
    const { selectedConfId } = useContext(ChairConferenceContext);
    const [forms, setForms] = useState([]);
    const [isBuilderOpen, setIsBuilderOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    const fetchForms = async () => {
        if (!selectedConfId) return;
        setIsLoading(true);
        try {
            const { data } = await axios.get(`${API_URL}/api/forms/${selectedConfId}`, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            // Only show forms created by this Chair
            setForms(data.filter(f => f.createdBy === user._id));
        } catch (error) {
            toast.error("Failed to load forms");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchForms();
    }, [selectedConfId]);

    const handleDeleteForm = async (formId) => {
        if (!window.confirm("Are you sure you want to delete this form?")) return;
        try {
            await axios.delete(`${API_URL}/api/forms/${formId}`, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            toast.success("Form deleted!");
            fetchForms();
        } catch (error) {
            toast.error("Failed to delete form");
        }
    };

    return (
        <div className="p-4 sm:p-8 animate-fade-in mobile-content-padding lg:!pt-8">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-white tracking-tight">Custom Forms</h1>
                    <p className="text-slate-400 mt-1">Float new requirement forms specifically for your authors.</p>
                </div>
                <button
                    onClick={() => setIsBuilderOpen(true)}
                    className="flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white px-6 py-2.5 rounded-xl text-sm font-medium shadow-lg shadow-indigo-500/30 transition-all hover:-translate-y-0.5"
                >
                    <PlusCircle size={18} /> Float New Form
                </button>
            </div>

            {isLoading ? (
                <div className="flex justify-center h-64 items-center"><Loader2 className="animate-spin text-indigo-500 w-8 h-8" /></div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {forms.map((form, i) => (
                        <div key={form._id} className="bg-slate-800/70 backdrop-blur-sm border border-slate-700/30 rounded-2xl p-6 shadow-xl shadow-black/50 hover:shadow-2xl transition-all animate-fade-in-up" style={{ animationDelay: `${i * 100}ms` }}>
                            <div className="flex justify-between items-start mb-4">
                                <span className="text-xs font-bold px-3 py-1 bg-indigo-500/15 text-indigo-400 rounded-full">{form.targetRole.join(', ')}</span>
                                <button onClick={() => handleDeleteForm(form._id)} className="text-red-400 hover:text-red-600 text-sm font-medium">Delete</button>
                            </div>
                            <h3 className="text-xl font-bold text-white mb-2">{form.title}</h3>
                            <p className="text-sm text-slate-400 mb-4">{form.questions?.length || 0} Dynamic Fields</p>
                        </div>
                    ))}
                    {forms.length === 0 && (
                        <div className="col-span-full bg-slate-700/30 rounded-2xl p-12 text-center border-2 border-dashed border-slate-700/50">
                            <p className="text-slate-400">No forms floated yet.</p>
                        </div>
                    )}
                </div>
            )}

            <FormBuilderModal
                isOpen={isBuilderOpen}
                onClose={(shouldRefresh) => {
                    setIsBuilderOpen(false);
                    if (shouldRefresh) fetchForms();
                }}
                isTemplate={false}
                conferenceId={selectedConfId}
                targetRole={['AUTHOR']}
            />
        </div>
    );
}

function ChairDataExport() {
    const { user } = useContext(AuthContext);
    const { selectedConfId } = useContext(ChairConferenceContext);
    const [forms, setForms] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isExporting, setIsExporting] = useState(false);

    useEffect(() => {
        if (selectedConfId) {
            setIsLoading(true);
            axios.get(`${API_URL}/api/forms/${selectedConfId}`, {
                headers: { Authorization: `Bearer ${user.token}` }
            }).then(res => {
                // Only show forms created by this Chair
                setForms(res.data.filter(f => f.createdBy === user._id));
            }).catch(() => toast.error("Failed to load forms")).finally(() => setIsLoading(false));
        }
    }, [selectedConfId]);

    const handleExport = async (formId, formTitle) => {
        try {
            setIsExporting(true);
            const response = await axios.get(`${API_URL}/api/export/forms/${formId}/excel`, {
                headers: { Authorization: `Bearer ${user.token}` },
                responseType: 'blob',
            });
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
            toast.error("Failed to export data");
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <div className="p-4 sm:p-8 mobile-content-padding lg:!pt-8">
            <div className="mb-8 animate-fade-in">
                <h1 className="text-3xl font-bold text-white tracking-tight">Conference Data Export</h1>
                <p className="text-slate-400 mt-1">Download submission data for forms you've floated.</p>
            </div>

            {isLoading ? (
                <div className="flex justify-center items-center h-64"><Loader2 className="w-8 h-8 text-indigo-500 animate-spin" /></div>
            ) : forms.length === 0 ? (
                <div className="bg-slate-800/70 backdrop-blur-sm border border-slate-700/50 rounded-2xl p-12 text-center shadow-sm">
                    <p className="text-slate-400">No forms found for your conference.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {forms.map((form, i) => (
                        <div key={form._id} className="bg-slate-800/70 backdrop-blur-sm border border-slate-700/30 rounded-2xl p-6 shadow-lg shadow-black/50 hover:shadow-xl hover:border-indigo-500/20 transition-all animate-fade-in-up" style={{ animationDelay: `${i * 100}ms` }}>
                            <div className="flex items-start justify-between mb-4">
                                <div className="p-3 bg-indigo-500/15 rounded-xl text-indigo-400"><Layout size={24} /></div>
                                <span className="text-xs font-bold px-2.5 py-1 bg-slate-700/30 text-slate-300 rounded-lg uppercase tracking-wide">{form.targetRole.join(', ')}</span>
                            </div>
                            <h3 className="text-lg font-bold text-slate-100 mb-1 line-clamp-1">{form.title}</h3>
                            <button
                                onClick={() => handleExport(form._id, form.title)}
                                disabled={isExporting}
                                className="mt-6 w-full flex items-center justify-center gap-2 bg-indigo-500/15 hover:bg-indigo-500/20 text-indigo-300 font-semibold py-2.5 rounded-xl transition-colors disabled:opacity-50"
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

export default function ChairDashboard() {
    const { user } = useContext(AuthContext);
    const [conferences, setConferences] = useState([]);
    const [selectedConfId, setSelectedConfId] = useState(null);
    const [selectedConference, setSelectedConference] = useState(null);

    // Build the list of conferences this Chair manages
    useEffect(() => {
        if (!user) return;

        // Merge legacy conferenceId with conferenceIds
        const ids = user.conferenceIds || [];
        if (user.conferenceId && !ids.includes(user.conferenceId)) {
            ids.unshift(user.conferenceId);
        }

        if (ids.length === 0) return;

        // Fetch all conference details
        Promise.all(
            ids.map(id =>
                axios.get(`${API_URL}/api/conferences/${id}`, {
                    headers: { Authorization: `Bearer ${user.token}` }
                }).then(res => res.data).catch(() => null)
            )
        ).then(results => {
            const valid = results.filter(Boolean);
            setConferences(valid);
            if (valid.length > 0) {
                setSelectedConfId(valid[0]._id);
                setSelectedConference(valid[0]);
            }
        });
    }, [user]);

    // Update selected conference details when selection changes
    useEffect(() => {
        if (selectedConfId && conferences.length > 0) {
            const found = conferences.find(c => c._id === selectedConfId);
            setSelectedConference(found || null);
        }
    }, [selectedConfId, conferences]);

    const links = [
        { path: '/chair/forms', label: 'Create Forms', icon: PlusCircle },
        { path: '/chair/fill', label: 'Fill Forms', icon: FileText },
        { path: '/chair/export', label: 'Data Export', icon: Download }
    ];

    return (
        <ChairConferenceContext.Provider value={{ selectedConfId, setSelectedConfId, selectedConference }}>
            <div className="flex min-h-screen">
                <Sidebar links={links} />
                <div className="flex-1 flex flex-col h-screen overflow-hidden transition-colors duration-500">
                    {/* Global Conference Header with Selector */}
                    <div className="bg-slate-800/70 backdrop-blur-sm border-b border-slate-700/50 px-4 sm:px-8 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between shadow-sm z-10 shrink-0 gap-3 mobile-content-padding lg:!pt-4">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-600 flex items-center justify-center text-white font-bold shadow-md shadow-violet-500/20">
                                {selectedConference?.shortName?.[0] || 'C'}
                            </div>
                            <div>
                                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Active Conference</p>
                                <h2 className="text-lg font-bold text-slate-100 leading-tight">
                                    {selectedConference ? selectedConference.name : <span className="animate-pulse bg-slate-700 text-transparent rounded">Loading Name...</span>}
                                </h2>
                            </div>
                        </div>

                        {/* Conference Selector Dropdown */}
                        {conferences.length > 1 && (
                            <div className="relative">
                                <select
                                    value={selectedConfId || ''}
                                    onChange={(e) => setSelectedConfId(e.target.value)}
                                    className="appearance-none bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 font-semibold text-sm px-4 py-2.5 pr-10 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-indigo-400 cursor-pointer transition-all hover:bg-indigo-500/25"
                                >
                                    {conferences.map(c => (
                                        <option key={c._id} value={c._id}>
                                            {c.shortName === c.name ? c.name : `${c.shortName} — ${c.name}`}
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-indigo-400 pointer-events-none" />
                            </div>
                        )}
                    </div>

                    <div className="flex-1 overflow-auto">
                        <Routes>
                            <Route path="/" element={<ChairFormsView />} />
                            <Route path="/forms" element={<ChairFormsView />} />
                            <Route path="/fill" element={<ChairFillForms />} />
                            <Route path="/export" element={<ChairDataExport />} />
                        </Routes>
                    </div>
                </div>
            </div>
        </ChairConferenceContext.Provider>
    );
}
