import { useState } from 'react';
import axios from 'axios';
import API_URL from '../api';
import toast from 'react-hot-toast';
import { UploadCloud, CheckCircle2 } from 'lucide-react';

export default function FormRenderer({ form, conference, onSuccess }) {
    const [answers, setAnswers] = useState({});
    const [files, setFiles] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleInputChange = (questionId, value) => {
        setAnswers(prev => ({ ...prev, [questionId]: value }));
    };

    const handleFileChange = (questionId, file) => {
        setFiles(prev => ({ ...prev, [questionId]: file }));
    };

    const checkCondition = (showIf) => {
        if (!showIf || !showIf.dependencyId) return true;
        const dependentValue = answers[showIf.dependencyId];
        return dependentValue === showIf.matches;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);

        const formData = new FormData();
        formData.append('formId', form._id);
        formData.append('conferenceId', conference._id);
        formData.append('answers', JSON.stringify(answers));

        Object.keys(files).forEach(key => {
            formData.append(key, files[key]);
        });

        try {
            const userInfo = JSON.parse(localStorage.getItem('userInfo'));
            await axios.post(`${API_URL}/api/submissions`, formData, {
                headers: {
                    'Authorization': `Bearer ${userInfo.token}`,
                    'Content-Type': 'multipart/form-data'
                }
            });
            toast.success('Form submitted successfully!');
            if (onSuccess) onSuccess();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Submission failed');
        }
        setIsSubmitting(false);
    };

    const renderField = (q) => {
        if (!checkCondition(q.showIf)) return null;

        // Process dynamic labels (e.g. {{conference_shortName}})
        const label = q.label.replace('{{conference_shortName}}', conference?.shortName || '');

        const baseInputClass = "mt-1 block w-full px-4 py-3 bg-slate-800/70 backdrop-blur-sm border border-slate-600 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-violet-500 transition-all shadow-sm";

        switch (q.type) {
            case 'short_text':
                return (
                    <input type="text" required={q.required} className={baseInputClass}
                        onChange={e => handleInputChange(q.id, e.target.value)} />
                );
            case 'long_text':
                return (
                    <textarea rows="4" required={q.required} className={baseInputClass}
                        onChange={e => handleInputChange(q.id, e.target.value)}></textarea>
                );
            case 'date':
                return (
                    <input type="date" required={q.required} className={baseInputClass}
                        onChange={e => handleInputChange(q.id, e.target.value)} />
                );
            case 'time':
                return (
                    <input type="time" required={q.required} className={baseInputClass}
                        onChange={e => handleInputChange(q.id, e.target.value)} />
                );
            case 'multiple_choice':
            case 'dropdown':
                // Handle dynamic categories for Registration
                let options = q.options;
                
                if (q.options[0] === '__DYNAMIC_CATEGORIES__') {
                    const now = new Date();
                    const earlyBirdDeadline = new Date(conference.earlyBirdDeadline);
                    const isEarlyBird = now <= earlyBirdDeadline;

                    options = conference.registrationCategories.map(c => {
                        const fee = isEarlyBird ? c.earlyBirdFee : c.regularFee;
                        const feeType = isEarlyBird ? 'Early Bird' : 'Regular';
                        return `${c.name} - ₹${fee} (${feeType})`;
                    });
                }

                return (
                    <select required={q.required} className={baseInputClass}
                        onChange={e => handleInputChange(q.id, e.target.value)} defaultValue="">
                        <option value="" disabled>Select an option</option>
                        {options.map((opt, i) => <option key={i} value={opt}>{opt}</option>)}
                    </select>
                );
            case 'file_upload':
                return (
                    <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-slate-600 border-dashed rounded-xl hover:border-indigo-500 transition-colors bg-slate-800/50 relative group">
                        <div className="space-y-1 text-center">
                            {files[q.id] ? (
                                <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
                            ) : (
                                <UploadCloud className="mx-auto h-12 w-12 text-slate-400 group-hover:text-indigo-500 transition-colors" />
                            )}
                            <div className="flex text-sm text-slate-300 justify-center">
                                <label className="relative cursor-pointer bg-slate-800/70 backdrop-blur-sm rounded-md font-medium text-indigo-400 hover:text-indigo-500 focus-within:outline-none">
                                    <span>{files[q.id] ? files[q.id].name : 'Upload a file'}</span>
                                    <input type="file" required={q.required && !files[q.id]} className="sr-only" onChange={e => handleFileChange(q.id, e.target.files[0])} />
                                </label>
                            </div>
                            <p className="text-xs text-slate-400">PDF, PNG, JPG up to 10MB</p>
                        </div>
                    </div>
                );
            default:
                return null;
        }
    };

    return (
        <div className="bg-slate-800/70 backdrop-blur-sm rounded-3xl shadow-xl border border-slate-700/30 overflow-hidden">
            <div className="bg-gradient-to-r from-slate-800 via-slate-800 to-indigo-900/80 px-8 py-10 text-white relative overflow-hidden border-b border-slate-700/30">
                <div className="absolute top-[-50%] right-[-10%] w-[60%] h-[200%] bg-violet-500/5 rounded-full mix-blend-overlay filter blur-[80px]"></div>
                <h2 className="text-3xl font-bold relative z-10">{form.title}</h2>
                <p className="opacity-90 mt-2 relative z-10">{conference.name} ({conference.shortName})</p>
            </div>

            <form onSubmit={handleSubmit} className="p-8 space-y-8">
                {form.questions.map(q => {
                    const content = renderField(q);
                    if (!content) return null;

                    return (
                        <div key={q.id} className="animate-fade-in-up">
                            <label className="block text-sm font-semibold text-slate-200 mb-2">
                                {q.label.replace('{{conference_shortName}}', conference?.shortName || '')}
                                {q.required && <span className="text-red-500 ml-1">*</span>}
                            </label>
                            {content}
                        </div>
                    );
                })}

                <div className="pt-6 border-t border-slate-700/30">
                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full flex justify-center py-4 px-4 border border-transparent rounded-xl shadow-md text-base font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-violet-500 transition-all hover:-translate-y-0.5"
                    >
                        {isSubmitting ? 'Submitting...' : 'Submit Form'}
                    </button>
                </div>
            </form>
        </div>
    );
}
