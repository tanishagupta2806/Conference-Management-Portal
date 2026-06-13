import { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import API_URL from '../api';
import { AuthContext } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Plane, CheckCircle2, Clock, XCircle, Edit3, Loader2, Send } from 'lucide-react';
import FormRenderer from './FormRenderer';

export default function AuthorTravelPlanView({ conferenceId }) {
    const { user } = useContext(AuthContext);
    const [travelData, setTravelData] = useState({ form: null, submission: null, pendingChangeRequest: null });
    const [isLoading, setIsLoading] = useState(true);
    const [showChangeForm, setShowChangeForm] = useState(false);

    const fetchTravelPlan = async () => {
        if (!conferenceId) return;
        setIsLoading(true);
        try {
            const { data } = await axios.get(`${API_URL}/api/travel/${conferenceId}/my`, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            setTravelData(data);
        } catch (err) {
            console.error('Failed to load travel plan');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchTravelPlan();
    }, [conferenceId]);

    const { form, submission, pendingChangeRequest } = travelData;

    if (isLoading) {
        return (
            <div className="flex justify-center items-center h-48">
                <Loader2 className="w-8 h-8 text-sky-500 animate-spin" />
            </div>
        );
    }

    if (!form) {
        return null; // No travel plan form for this conference
    }

    if (!submission) {
        return (
            <div className="bg-slate-800/70 backdrop-blur-sm rounded-2xl border border-slate-700/50 shadow-sm p-6 animate-fade-in-up">
                <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-sky-500/20 text-sky-400 flex items-center justify-center">
                        <Plane size={22} />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-white">Travel Plan</h2>
                        <p className="text-sm text-slate-400">Please submit your travel details.</p>
                    </div>
                </div>
                <p className="text-slate-400 text-sm">
                    You haven't filled out the travel plan form yet. Please fill the <strong>{form.title}</strong> form from the forms section above.
                </p>
            </div>
        );
    }

    // Build display data from form questions and submission answers
    const answers = submission.answers instanceof Map
        ? Object.fromEntries(submission.answers)
        : submission.answers;

    const proposedAnswers = pendingChangeRequest
        ? (pendingChangeRequest.proposedAnswers instanceof Map
            ? Object.fromEntries(pendingChangeRequest.proposedAnswers)
            : pendingChangeRequest.proposedAnswers)
        : null;

    const arrivalQId = form.travelPlanFieldMapping?.arrivalDate;
    const departureQId = form.travelPlanFieldMapping?.departureDate;

    const handleChangeSubmitted = () => {
        setShowChangeForm(false);
        fetchTravelPlan();
        toast.success('Change request submitted for admin approval!');
    };

    return (
        <div className="bg-slate-800/70 backdrop-blur-sm rounded-2xl border border-slate-700/50 shadow-sm overflow-hidden animate-fade-in-up">
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-700/30 flex items-center justify-between bg-gradient-to-r from-sky-50 to-blue-50">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-sky-500/20 text-sky-400 flex items-center justify-center shadow-inner">
                        <Plane size={22} />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-white">Travel Plan</h2>
                        <p className="text-sm text-slate-400">Your submitted travel details</p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    {pendingChangeRequest ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300">
                            <Clock size={13} /> Change Pending
                        </span>
                    ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300">
                            <CheckCircle2 size={13} /> Confirmed
                        </span>
                    )}
                    {!showChangeForm && (
                        <button
                            onClick={() => setShowChangeForm(true)}
                            className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-sky-300 bg-sky-500/20 hover:bg-sky-500/25 rounded-xl transition-colors"
                        >
                            <Edit3 size={15} /> Request Change
                        </button>
                    )}
                </div>
            </div>

            {/* Current Final Details */}
            <div className="p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {form.questions.map(q => {
                        const finalVal = answers[q.id] || 'N/A';
                        const proposedVal = proposedAnswers ? (proposedAnswers[q.id] || 'N/A') : null;
                        const isDateField = q.id === arrivalQId || q.id === departureQId;
                        const hasChanged = proposedVal && proposedVal !== finalVal;

                        return (
                            <div key={q.id} className={`p-4 rounded-xl border ${hasChanged ? 'border-amber-500/30 bg-amber-50/50' : 'border-slate-700/30 bg-slate-700/30'}`}>
                                <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                                    {isDateField && <Plane size={12} className="text-sky-500" />}
                                    {q.label}
                                </div>
                                <div className="text-sm font-semibold text-white">
                                    {Array.isArray(finalVal) ? finalVal.join(', ') : finalVal}
                                </div>
                                {hasChanged && (
                                    <div className="mt-2 pt-2 border-t border-amber-500/30">
                                        <div className="text-[10px] font-bold text-amber-400 uppercase tracking-wider mb-1">Proposed Change:</div>
                                        <div className="text-sm font-semibold text-amber-300">
                                            {Array.isArray(proposedVal) ? proposedVal.join(', ') : proposedVal}
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>

                {/* Change Request Form */}
                {showChangeForm && (
                    <div className="mt-6 pt-6 border-t border-slate-700/50 animate-fade-in">
                        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                            <Edit3 size={18} className="text-sky-400" /> Request Changes
                        </h3>
                        <ChangeRequestForm
                            form={form}
                            currentAnswers={answers}
                            conferenceId={conferenceId}
                            onSubmit={handleChangeSubmitted}
                            onCancel={() => setShowChangeForm(false)}
                        />
                    </div>
                )}
            </div>
        </div>
    );
}

function ChangeRequestForm({ form, currentAnswers, conferenceId, onSubmit, onCancel }) {
    const { user } = useContext(AuthContext);
    const [formAnswers, setFormAnswers] = useState({ ...currentAnswers });
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleFieldChange = (questionId, value) => {
        setFormAnswers(prev => ({ ...prev, [questionId]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            await axios.post(
                `${API_URL}/api/submissions`,
                {
                    formId: form._id,
                    conferenceId,
                    answers: formAnswers
                },
                { headers: { Authorization: `Bearer ${user.token}` } }
            );
            onSubmit();
        } catch (err) {
            // The submission controller handles travel resubmission automatically
            if (err.response?.data?.changeRequest) {
                onSubmit();
            } else {
                toast.error(err.response?.data?.message || 'Failed to submit change request');
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            {form.questions.map(q => (
                <div key={q.id}>
                    <label className="block text-sm font-semibold text-slate-200 mb-1.5">
                        {q.label} {q.required && <span className="text-red-500">*</span>}
                    </label>
                    {q.type === 'short_text' && (
                        <input
                            type="text"
                            value={formAnswers[q.id] || ''}
                            onChange={(e) => handleFieldChange(q.id, e.target.value)}
                            className="w-full border border-slate-700/50 rounded-xl px-4 py-2.5 text-sm focus:ring-sky-500 focus:border-sky-500"
                            required={q.required}
                        />
                    )}
                    {q.type === 'long_text' && (
                        <textarea
                            value={formAnswers[q.id] || ''}
                            onChange={(e) => handleFieldChange(q.id, e.target.value)}
                            className="w-full border border-slate-700/50 rounded-xl px-4 py-2.5 text-sm focus:ring-sky-500 focus:border-sky-500"
                            rows={3}
                            required={q.required}
                        />
                    )}
                    {q.type === 'date' && (
                        <input
                            type="date"
                            value={formAnswers[q.id] || ''}
                            onChange={(e) => handleFieldChange(q.id, e.target.value)}
                            className="w-full border border-slate-700/50 rounded-xl px-4 py-2.5 text-sm focus:ring-sky-500 focus:border-sky-500"
                            required={q.required}
                        />
                    )}
                    {q.type === 'time' && (
                        <input
                            type="time"
                            value={formAnswers[q.id] || ''}
                            onChange={(e) => handleFieldChange(q.id, e.target.value)}
                            className="w-full border border-slate-700/50 rounded-xl px-4 py-2.5 text-sm focus:ring-sky-500 focus:border-sky-500"
                            required={q.required}
                        />
                    )}
                    {(q.type === 'dropdown' || q.type === 'multiple_choice') && (
                        <select
                            value={formAnswers[q.id] || ''}
                            onChange={(e) => handleFieldChange(q.id, e.target.value)}
                            className="w-full border border-slate-700/50 rounded-xl px-4 py-2.5 text-sm focus:ring-sky-500 focus:border-sky-500"
                            required={q.required}
                        >
                            <option value="">Select...</option>
                            {q.options?.map((opt, i) => (
                                <option key={i} value={opt}>{opt}</option>
                            ))}
                        </select>
                    )}
                    {q.type === 'checkbox' && (
                        <div className="space-y-2">
                            {q.options?.map((opt, i) => {
                                const currentVals = Array.isArray(formAnswers[q.id]) ? formAnswers[q.id] : [];
                                return (
                                    <label key={i} className="flex items-center gap-2 text-sm">
                                        <input
                                            type="checkbox"
                                            checked={currentVals.includes(opt)}
                                            onChange={(e) => {
                                                const newVals = e.target.checked
                                                    ? [...currentVals, opt]
                                                    : currentVals.filter(v => v !== opt);
                                                handleFieldChange(q.id, newVals);
                                            }}
                                        />
                                        {opt}
                                    </label>
                                );
                            })}
                        </div>
                    )}
                </div>
            ))}
            <div className="flex gap-3 pt-4">
                <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex items-center gap-2 bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white px-6 py-2.5 rounded-xl font-medium transition-colors"
                >
                    {isSubmitting ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                    Submit Change Request
                </button>
                <button
                    type="button"
                    onClick={onCancel}
                    className="px-6 py-2.5 text-slate-300 hover:bg-slate-700/30 rounded-xl font-medium transition-colors"
                >
                    Cancel
                </button>
            </div>
        </form>
    );
}
