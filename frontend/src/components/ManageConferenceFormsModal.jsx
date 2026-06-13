import { useState, useEffect, useContext } from 'react';
import { X, Trash2, Plus, ClipboardCheck, ChevronDown, Plane } from 'lucide-react';
import axios from 'axios';
import API_URL from '../api';
import toast from 'react-hot-toast';
import { AuthContext } from '../context/AuthContext';

export default function ManageConferenceFormsModal({ isOpen, onClose, conference }) {
    const { user } = useContext(AuthContext);
    const [forms, setForms] = useState([]);
    const [templates, setTemplates] = useState([]);
    const [loading, setLoading] = useState(true);

    // Registration form mapping state
    const [mappingFormId, setMappingFormId] = useState(null); // form ID currently being mapped
    const [mapping, setMapping] = useState({ email: '', paperId: '', paperTitle: '' });

    // Travel plan mapping state
    const [travelMappingFormId, setTravelMappingFormId] = useState(null);
    const [travelMapping, setTravelMapping] = useState({ arrivalDate: '', departureDate: '' });

    const headers = { Authorization: `Bearer ${user.token}` };

    const fetchData = async () => {
        setLoading(true);
        try {
            const [formsRes, templatesRes] = await Promise.all([
                axios.get(`${API_URL}/api/forms/${conference._id}`, { headers }),
                axios.get(`${API_URL}/api/forms/templates`, { headers })
            ]);
            setForms(formsRes.data);
            setTemplates(templatesRes.data);
        } catch (err) {
            toast.error('Failed to load data');
        }
        setLoading(false);
    };

    useEffect(() => {
        if (isOpen && conference) fetchData();
    }, [isOpen, conference]);

    if (!isOpen || !conference) return null;

    const handleAddTemplate = async (templateId) => {
        try {
            await axios.post(
                `${API_URL}/api/conferences/${conference._id}/add-form`,
                { templateId },
                { headers }
            );
            toast.success('Form added to conference');
            fetchData();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to add form');
        }
    };

    const handleDeleteForm = async (formId, formTitle) => {
        if (!window.confirm(`Delete "${formTitle}" from this conference? Any existing submissions for this form will remain but the form will be removed.`)) return;
        try {
            await axios.delete(`${API_URL}/api/forms/${formId}`, { headers });
            toast.success('Form removed');
            fetchData();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to delete form');
        }
    };

    const openMappingUI = (form) => {
        setMappingFormId(form._id);
        // Pre-fill if already marked
        if (form.isRegistrationForm && form.registrationFieldMapping) {
            setMapping({
                email: form.registrationFieldMapping.email || '',
                paperId: form.registrationFieldMapping.paperId || '',
                paperTitle: form.registrationFieldMapping.paperTitle || ''
            });
        } else {
            setMapping({ email: '', paperId: '', paperTitle: '' });
        }
    };

    const handleMarkRegistration = async () => {
        if (!mapping.email || !mapping.paperId || !mapping.paperTitle) {
            toast.error('Please map all three fields');
            return;
        }
        try {
            await axios.put(
                `${API_URL}/api/forms/${mappingFormId}/mark-registration`,
                mapping,
                { headers }
            );
            toast.success('Form marked as Registration Form!');
            setMappingFormId(null);
            fetchData();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to mark form');
        }
    };

    const openTravelMappingUI = (form) => {
        setTravelMappingFormId(form._id);
        if (form.isTravelPlanForm && form.travelPlanFieldMapping) {
            setTravelMapping({
                arrivalDate: form.travelPlanFieldMapping.arrivalDate || '',
                departureDate: form.travelPlanFieldMapping.departureDate || ''
            });
        } else {
            setTravelMapping({ arrivalDate: '', departureDate: '' });
        }
    };

    const handleMarkTravelPlan = async () => {
        if (!travelMapping.arrivalDate || !travelMapping.departureDate) {
            toast.error('Please map both date fields');
            return;
        }
        try {
            await axios.put(
                `${API_URL}/api/forms/${travelMappingFormId}/mark-travel-plan`,
                travelMapping,
                { headers }
            );
            toast.success('Form marked as Travel Plan!');
            setTravelMappingFormId(null);
            fetchData();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to mark form');
        }
    };

    const currentMappingForm = forms.find(f => f._id === mappingFormId);
    const currentTravelMappingForm = forms.find(f => f._id === travelMappingFormId);

    return (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
            <div className="bg-slate-800/70 backdrop-blur-sm rounded-3xl shadow-2xl w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col">
                {/* Header */}
                <div className="px-8 py-6 border-b border-slate-700/30 flex justify-between items-center bg-slate-800/50">
                    <div>
                        <h2 className="text-2xl font-bold text-white">Manage Forms</h2>
                        <p className="text-slate-400 text-sm mt-1">{conference.name} ({conference.shortName})</p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-slate-700/50 rounded-full transition-colors text-slate-400">
                        <X size={20} />
                    </button>
                </div>

                <div className="p-8 overflow-y-auto flex-1 space-y-8">
                    {loading ? (
                        <p className="text-center text-slate-400 py-8">Loading...</p>
                    ) : (
                        <>
                            {/* Current Forms */}
                            <div>
                                <h3 className="text-lg font-bold text-white mb-4">Current Forms ({forms.length})</h3>
                                {forms.length === 0 ? (
                                    <p className="text-sm text-slate-400 italic border border-dashed border-slate-700/50 rounded-xl p-6 text-center">
                                        No forms attached to this conference.
                                    </p>
                                ) : (
                                    <div className="space-y-3">
                                        {forms.map(form => (
                                            <div key={form._id} className={`p-4 border rounded-xl transition-colors ${form.isRegistrationForm ? 'bg-emerald-500/15 border-emerald-200' : form.isTravelPlanForm ? 'bg-sky-500/15 border-sky-200' : 'bg-slate-800/70 backdrop-blur-sm border-slate-700/50 hover:border-slate-600'}`}>
                                                <div className="flex items-center justify-between">
                                                    <div>
                                                        <div className="flex items-center gap-2 flex-wrap">
                                                            <p className="font-semibold text-slate-100 text-sm">{form.title}</p>
                                                            {form.isRegistrationForm && (
                                                                <span className="text-[10px] font-bold text-emerald-300 bg-emerald-500/20 px-2 py-0.5 rounded-full">REGISTRATION FORM</span>
                                                            )}
                                                            {form.isTravelPlanForm && (
                                                                <span className="text-[10px] font-bold text-sky-300 bg-sky-500/20 px-2 py-0.5 rounded-full">TRAVEL PLAN</span>
                                                            )}
                                                        </div>
                                                        <p className="text-xs text-slate-400 mt-0.5">
                                                            Target: {form.targetRole?.join(', ')} &bull; {form.questions?.length || 0} fields
                                                        </p>
                                                    </div>
                                                    <div className="flex items-center gap-1 flex-wrap">
                                                        <button
                                                            onClick={() => openMappingUI(form)}
                                                            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${form.isRegistrationForm ? 'text-emerald-300 bg-emerald-500/20 hover:bg-emerald-500/25' : 'text-indigo-400 bg-indigo-500/15 hover:bg-indigo-500/25'}`}
                                                            title="Mark as Registration Form"
                                                        >
                                                            <ClipboardCheck size={14} />
                                                            {form.isRegistrationForm ? 'Edit Mapping' : 'Mark as Reg. Form'}
                                                        </button>
                                                        <button
                                                            onClick={() => openTravelMappingUI(form)}
                                                            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${form.isTravelPlanForm ? 'text-sky-300 bg-sky-500/20 hover:bg-sky-500/25' : 'text-violet-600 bg-violet-50 hover:bg-violet-100'}`}
                                                            title="Mark as Travel Plan Form"
                                                        >
                                                            <Plane size={14} />
                                                            {form.isTravelPlanForm ? 'Edit Travel Mapping' : 'Mark as Travel Plan'}
                                                        </button>
                                                        <button
                                                            onClick={() => handleDeleteForm(form._id, form.title)}
                                                            className="p-2 text-red-400 hover:text-red-600 hover:bg-red-500/10 rounded-lg transition-colors"
                                                            title="Remove form"
                                                        >
                                                            <Trash2 size={18} />
                                                        </button>
                                                    </div>
                                                </div>

                                                {/* Mapping UI */}
                                                {mappingFormId === form._id && currentMappingForm && (
                                                    <div className="mt-4 pt-4 border-t border-slate-700/50 space-y-3 animate-fade-in">
                                                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Map Form Fields to Paper Data</p>
                                                        {['email', 'paperId', 'paperTitle'].map(field => (
                                                            <div key={field} className="flex items-center gap-3">
                                                                <label className="text-sm font-medium text-slate-200 w-24 capitalize">
                                                                    {field === 'paperId' ? 'Paper ID' : field === 'paperTitle' ? 'Paper Title' : 'Email'}
                                                                </label>
                                                                <div className="relative flex-1">
                                                                    <select
                                                                        value={mapping[field]}
                                                                        onChange={(e) => setMapping({ ...mapping, [field]: e.target.value })}
                                                                        className="w-full appearance-none pl-3 pr-8 py-2 text-sm border border-slate-700/50 rounded-lg bg-slate-700/50 focus:border-violet-500 focus:ring-1 focus:ring-violet-500 outline-none"
                                                                    >
                                                                        <option value="">Select question...</option>
                                                                        {currentMappingForm.questions.map(q => (
                                                                            <option key={q.id} value={q.id}>{q.label}</option>
                                                                        ))}
                                                                    </select>
                                                                    <ChevronDown size={14} className="absolute right-2.5 top-3 text-slate-400 pointer-events-none" />
                                                                </div>
                                                            </div>
                                                        ))}
                                                        <div className="flex gap-2 pt-2">
                                                            <button onClick={handleMarkRegistration} className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors">
                                                                Confirm Mapping
                                                            </button>
                                                            <button onClick={() => setMappingFormId(null)} className="px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-700/30 rounded-lg transition-colors">
                                                                Cancel
                                                            </button>
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Travel Plan Mapping UI */}
                                                {travelMappingFormId === form._id && currentTravelMappingForm && (
                                                    <div className="mt-4 pt-4 border-t border-slate-700/50 space-y-3 animate-fade-in">
                                                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Map Travel Date Fields</p>
                                                        {['arrivalDate', 'departureDate'].map(field => (
                                                            <div key={field} className="flex items-center gap-3">
                                                                <label className="text-sm font-medium text-slate-200 w-32">
                                                                    {field === 'arrivalDate' ? 'Arrival Date' : 'Departure Date'}
                                                                </label>
                                                                <div className="relative flex-1">
                                                                    <select
                                                                        value={travelMapping[field]}
                                                                        onChange={(e) => setTravelMapping({ ...travelMapping, [field]: e.target.value })}
                                                                        className="w-full appearance-none pl-3 pr-8 py-2 text-sm border border-slate-700/50 rounded-lg bg-slate-700/50 focus:border-violet-500 focus:ring-1 focus:ring-violet-500 outline-none"
                                                                    >
                                                                        <option value="">Select question...</option>
                                                                        {currentTravelMappingForm.questions.map(q => (
                                                                            <option key={q.id} value={q.id}>{q.label}</option>
                                                                        ))}
                                                                    </select>
                                                                    <ChevronDown size={14} className="absolute right-2.5 top-3 text-slate-400 pointer-events-none" />
                                                                </div>
                                                            </div>
                                                        ))}
                                                        <div className="flex gap-2 pt-2">
                                                            <button onClick={handleMarkTravelPlan} className="px-4 py-2 text-sm font-medium text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-colors">
                                                                Confirm Travel Mapping
                                                            </button>
                                                            <button onClick={() => setTravelMappingFormId(null)} className="px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-700/30 rounded-lg transition-colors">
                                                                Cancel
                                                            </button>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <hr className="border-slate-700/30" />

                            {/* Add from Templates */}
                            <div>
                                <h3 className="text-lg font-bold text-white mb-4">Add from Templates</h3>
                                {templates.length === 0 ? (
                                    <p className="text-sm text-slate-400 italic border border-dashed border-slate-700/50 rounded-xl p-6 text-center">
                                        No global templates available.
                                    </p>
                                ) : (
                                    <div className="space-y-3">
                                        {templates.map(template => (
                                            <div key={template._id} className="flex items-center justify-between p-4 bg-slate-800/50 border border-slate-700/50 rounded-xl hover:border-indigo-300 transition-colors">
                                                <div>
                                                    <p className="font-semibold text-slate-100 text-sm">{template.title}</p>
                                                    <p className="text-xs text-slate-400 mt-0.5">
                                                        Target: {template.targetRole?.join(', ')} &bull; {template.questions?.length || 0} fields
                                                    </p>
                                                </div>
                                                <button
                                                    onClick={() => handleAddTemplate(template._id)}
                                                    className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-indigo-400 bg-indigo-500/15 hover:bg-indigo-500/20 rounded-lg transition-colors"
                                                >
                                                    <Plus size={16} /> Add
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </div>

                {/* Footer */}
                <div className="px-8 py-5 border-t border-slate-700/30 bg-slate-800/50 flex justify-end">
                    <button onClick={onClose} className="px-5 py-2.5 text-sm font-semibold text-slate-300 hover:bg-slate-700/50 rounded-xl transition-all">
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}
