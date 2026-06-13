import { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import API_URL from '../api';
import { AuthContext } from '../context/AuthContext';
import { ChairConferenceContext } from '../pages/ChairDashboard';
import { Loader2, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import FormRenderer from './FormRenderer';

export default function ChairFillForms() {
    const { user } = useContext(AuthContext);
    const { selectedConfId, selectedConference } = useContext(ChairConferenceContext);
    const [forms, setForms] = useState([]);
    const [conference, setConference] = useState(null);
    const [completedForms, setCompletedForms] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    const fetchData = async () => {
        if (!selectedConfId) return;
        setIsLoading(true);

        try {
            // Fetch forms for CHAIR to fill
            const formsRes = await axios.get(`${API_URL}/api/forms/${selectedConfId}?purpose=fill`, {
                headers: { Authorization: `Bearer ${user.token}` }
            });

            // Check submission status for these forms
            const subsRes = await axios.get(`${API_URL}/api/submissions/${selectedConfId}/my`, {
                headers: { Authorization: `Bearer ${user.token}` }
            });

            setForms(formsRes.data);
            setConference(selectedConference);
            setCompletedForms(subsRes.data.map(sub => sub.formId._id || sub.formId));
        } catch (error) {
            toast.error("Failed to fetch pending forms");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [selectedConfId]);

    if (isLoading) {
        return <div className="p-4 sm:p-8 flex justify-center mobile-content-padding lg:!pt-8 h-64 items-center"><Loader2 className="w-8 h-8 animate-spin text-indigo-500" /></div>;
    }

    return (
        <div className="p-4 sm:p-8 animate-fade-in max-w-4xl mx-auto mobile-content-padding lg:!pt-8">
            <h1 className="text-3xl font-bold text-white tracking-tight mb-2">Fill Forms</h1>
            <p className="text-slate-400 mb-8">Complete any mandatory administrative forms assigned to the Chair.</p>

            {forms.length === 0 ? (
                <div className="bg-slate-800/70 backdrop-blur-sm border border-slate-700/50 rounded-2xl p-12 text-center shadow-sm">
                    <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500 mb-4 opacity-70" />
                    <h3 className="text-lg font-bold text-slate-200 mb-1">You're all caught up!</h3>
                    <p className="text-slate-400">No pending forms require your attention at this time.</p>
                </div>
            ) : (
                <div className="space-y-12">
                    {forms.map((form) => {
                        const isCompleted = completedForms.includes(form._id);

                        return (
                            <div key={form._id} className="relative">
                                {isCompleted ? (
                                    <div className="bg-emerald-500/15 border border-emerald-500/20 rounded-3xl p-8 flex items-center gap-6 shadow-sm">
                                        <div className="bg-emerald-500 rounded-full p-4 text-white shadow-lg shadow-emerald-500/30">
                                            <CheckCircle2 size={32} />
                                        </div>
                                        <div>
                                            <h3 className="text-xl font-bold text-emerald-900">{form.title}</h3>
                                            <p className="text-emerald-300 mt-1">You have successfully submitted this form.</p>
                                        </div>
                                    </div>
                                ) : (
                                    <FormRenderer
                                        form={form}
                                        conference={conference}
                                        onSuccess={fetchData}
                                    />
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
