import { Routes, Route } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import { PenTool, Award } from 'lucide-react';
import { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import API_URL from '../api';
import { AuthContext } from '../context/AuthContext';
import toast from 'react-hot-toast';
import FormRenderer from '../components/FormRenderer';
import AuthorCertificatesView from '../components/AuthorCertificatesView';
import AuthorTravelPlanView from '../components/AuthorTravelPlanView';
import { CheckCircle2, FileText, ArrowLeft, Loader2 } from 'lucide-react';

function AuthorFormsView() {
    const { user } = useContext(AuthContext);
    const [conferences, setConferences] = useState([]);
    const [selectedConf, setSelectedConf] = useState(null);
    const [forms, setForms] = useState([]);
    const [completedFormIds, setCompletedFormIds] = useState([]);
    const [activeForm, setActiveForm] = useState(null);
    const [isLoadingConfs, setIsLoadingConfs] = useState(true);
    const [isLoadingForms, setIsLoadingForms] = useState(false);

    useEffect(() => {
        setIsLoadingConfs(true);
        axios.get(`${API_URL}/api/conferences`, {
            headers: { Authorization: `Bearer ${user.token}` }
        }).then(res => setConferences(res.data))
          .catch(() => toast.error('Failed to load conferences'))
          .finally(() => setIsLoadingConfs(false));
    }, [user]);

    const fetchForms = async (confId) => {
        setIsLoadingForms(true);
        try {
            // Fetch forms and user's submissions in parallel
            const [formsRes, subsRes] = await Promise.all([
                axios.get(`${API_URL}/api/forms/${confId}`, {
                    headers: { Authorization: `Bearer ${user.token}` }
                }),
                axios.get(`${API_URL}/api/submissions/${confId}/my`, {
                    headers: { Authorization: `Bearer ${user.token}` }
                })
            ]);

            setForms(formsRes.data);
            setCompletedFormIds(subsRes.data.map(sub => sub.formId._id || sub.formId));

            const conf = conferences.find(c => c._id === confId);
            setSelectedConf(conf);
        } catch (err) {
            toast.error('Failed to load forms');
        } finally {
            setIsLoadingForms(false);
        }
    };

    // Re-fetch submissions after a successful form submit
    const handleFormSuccess = () => {
        setActiveForm(null);
        if (selectedConf) fetchForms(selectedConf._id);
    };

    if (activeForm && selectedConf) {
        return (
            <div className="p-4 sm:p-8 max-w-4xl mx-auto mobile-content-padding lg:!pt-8">
                <button onClick={() => setActiveForm(null)} className="flex items-center gap-2 text-indigo-400 mb-6 font-medium hover:underline">
                    <ArrowLeft size={18} /> Back to Forms
                </button>
                <FormRenderer
                    form={activeForm}
                    conference={selectedConf}
                    onSuccess={handleFormSuccess}
                />
            </div>
        );
    }

    return (
        <div className="p-4 sm:p-8 max-w-6xl mx-auto animate-fade-in mobile-content-padding lg:!pt-8">
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mb-8">My Portal</h1>

            {!selectedConf ? (
                <div className="space-y-6">
                    <h2 className="text-xl font-bold text-slate-200">Select a Conference</h2>

                    {isLoadingConfs ? (
                        <div className="flex justify-center h-48 items-center">
                            <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {conferences.map((conf, i) => (
                                <div key={conf._id}
                                    onClick={() => fetchForms(conf._id)}
                                    className="bg-slate-800/70 backdrop-blur-sm p-6 rounded-2xl shadow-lg hover:shadow-xl cursor-pointer transition-all border border-slate-700/30 hover:border-indigo-300 group animate-fade-in-up"
                                    style={{ animationDelay: `${i * 100}ms` }}>
                                    <div className="flex items-start justify-between mb-3">
                                        <div className="bg-indigo-500/15 text-indigo-400 text-xs font-bold px-3 py-1 rounded-full">{conf.shortName}</div>
                                    </div>
                                    <h3 className="text-xl font-bold text-white group-hover:text-indigo-400 transition-colors">{conf.name}</h3>
                                    <p className="text-slate-400 mt-2">Early Bird Deadline: {new Date(conf.earlyBirdDeadline).toLocaleDateString()}</p>
                                    <div className="mt-4 text-indigo-500 font-medium">View Available Forms &rarr;</div>
                                </div>
                            ))}
                            {conferences.length === 0 && (
                                <div className="col-span-full bg-slate-700/30 rounded-2xl p-12 text-center border-2 border-dashed border-slate-700/50">
                                    <p className="text-slate-400">No conferences are available at the moment.</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            ) : (
                <div className="space-y-6 animate-fade-in-up">
                    <button onClick={() => setSelectedConf(null)} className="flex items-center gap-2 text-indigo-400 font-medium pb-4 hover:underline">
                        <ArrowLeft size={18} /> Back to Conferences
                    </button>
                    <div className="bg-indigo-500/15 rounded-2xl p-6 border border-indigo-500/20">
                        <h2 className="text-2xl font-bold text-indigo-900">{selectedConf.name}</h2>
                        <p className="text-indigo-300 mt-1">Select a form below to complete.</p>
                    </div>

                    {isLoadingForms ? (
                        <div className="flex justify-center h-48 items-center">
                            <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
                            {forms.map((form, i) => {
                                const isCompleted = completedFormIds.includes(form._id);
                                return (
                                    <div key={form._id}
                                        onClick={() => {
                                            if (!isCompleted || form.isTravelPlanForm) setActiveForm(form);
                                        }}
                                        className={`p-6 rounded-2xl shadow-lg transition-all border animate-fade-in-up ${
                                            isCompleted && !form.isTravelPlanForm
                                                ? 'bg-emerald-500/15 border-emerald-200 cursor-default'
                                                : isCompleted && form.isTravelPlanForm
                                                ? 'bg-sky-500/15 border-sky-200 cursor-pointer hover:shadow-xl hover:border-sky-400 hover:-translate-y-1'
                                                : 'bg-slate-800/70 backdrop-blur-sm border-slate-700/30 hover:shadow-xl cursor-pointer hover:border-indigo-500 hover:-translate-y-1'
                                        }`}
                                        style={{ animationDelay: `${i * 100}ms` }}>
                                        {isCompleted ? (
                                            <>
                                                <div className="flex items-center gap-3 mb-3">
                                                    <CheckCircle2 size={24} className="text-emerald-500" />
                                                    <span className="bg-emerald-500/20 text-emerald-300 px-3 py-1 rounded-full text-xs font-bold">Completed</span>
                                                </div>
                                                <h3 className="text-lg font-bold text-emerald-900">{form.title}</h3>
                                                {form.isTravelPlanForm ? (
                                                    <p className="text-sky-300 text-sm mt-2 font-medium">Click to update your travel plan &rarr;</p>
                                                ) : (
                                                    <p className="text-emerald-300 text-sm mt-2">You have already submitted this form.</p>
                                                )}
                                            </>
                                        ) : (
                                            <>
                                                <div className="flex items-center gap-3 mb-3">
                                                    <FileText size={24} className="text-indigo-400" />
                                                    <span className="bg-amber-500/20 text-amber-300 px-3 py-1 rounded-full text-xs font-bold">Pending</span>
                                                </div>
                                                <h3 className="text-lg font-bold text-white">{form.title}</h3>
                                                <div className="mt-4 flex items-center justify-between text-sm">
                                                    <span className="text-slate-400">{form.questions.length} Fields</span>
                                                    <span className="text-indigo-400 font-medium">Fill Now &rarr;</span>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                );
                            })}
                            {forms.length === 0 && (
                                <div className="col-span-full bg-slate-700/30 rounded-2xl p-12 text-center border-2 border-dashed border-slate-700/50">
                                    <p className="text-slate-400">No forms available for this conference yet.</p>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Travel Plan section */}
                    {selectedConf && (
                        <div className="mt-8">
                            <AuthorTravelPlanView conferenceId={selectedConf._id} />
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

export default function AuthorDashboard() {
    const links = [
        { path: '/author', label: 'My Portal', icon: PenTool },
        { path: '/author/certificates', label: 'My Certificates', icon: Award },
    ];

    return (
        <div className="flex min-h-screen">
            <Sidebar links={links} />
            <div className="flex-1 overflow-auto transition-colors duration-500">
                <Routes>
                    <Route path="/" element={<AuthorFormsView />} />
                    <Route path="/certificates" element={<AuthorCertificatesView />} />
                    <Route path="/*" element={<AuthorFormsView />} />
                </Routes>
            </div>
        </div>
    );
}
