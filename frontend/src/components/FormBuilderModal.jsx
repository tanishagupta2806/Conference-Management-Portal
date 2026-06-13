import { useState, useEffect } from 'react';
import { X, Plus, Trash2, ArrowUp, ArrowDown, Save, Settings, FileText } from 'lucide-react';
import axios from 'axios';
import API_URL from '../api';
import toast from 'react-hot-toast';

export default function FormBuilderModal({ isOpen, onClose, initialForm = null, isTemplate = true, targetRole = ['AUTHOR'], conferenceId = null }) {
    const [title, setTitle] = useState('');
    const [questions, setQuestions] = useState([]);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (isOpen) {
            if (initialForm) {
                setTitle(initialForm.title);
                setQuestions(initialForm.questions || []);
            } else {
                setTitle('');
                setQuestions([]);
            }
        }
    }, [isOpen, initialForm]);

    if (!isOpen) return null;

    const handleAddQuestion = () => {
        const newId = `q${Date.now()}`;
        setQuestions([...questions, {
            id: newId,
            label: '',
            type: 'short_text',
            required: false,
            options: [],
            showIf: { dependencyId: '', matches: '' }
        }]);
    };

    const updateQuestion = (index, field, value) => {
        const newQs = [...questions];
        newQs[index][field] = value;
        setQuestions(newQs);
    };

    const removeQuestion = (index) => {
        setQuestions(questions.filter((_, i) => i !== index));
    };

    const moveQuestion = (index, dir) => {
        if (index + dir < 0 || index + dir >= questions.length) return;
        const newQs = [...questions];
        const temp = newQs[index];
        newQs[index] = newQs[index + dir];
        newQs[index + dir] = temp;
        setQuestions(newQs);
    };

    const handleSave = async () => {
        if (!title.trim()) return toast.error("Form title is required");

        setIsSaving(true);
        try {
            const token = JSON.parse(localStorage.getItem('userInfo'))?.token;
            const payload = {
                title,
                questions,
                targetRole,
                conferenceId,
                isTemplate
            };

            if (initialForm?._id) {
                // Update
                await axios.put(`${API_URL}/api/forms/${initialForm._id}`, payload, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                toast.success("Form Template updated!");
            } else {
                // Create new
                await axios.post(`${API_URL}/api/forms`, payload, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                toast.success("Form Template created!");
            }
            onClose(true); // Signal success
        } catch (err) {
            toast.error(err.response?.data?.message || "Failed to save form schema");
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-slate-800/70 backdrop-blur-sm rounded-3xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col animate-fade-in-up">

                {/* Header */}
                <div className="p-6 border-b border-slate-700/30 flex justify-between items-center bg-slate-800/50 border-t-2 border-indigo-500 rounded-t-3xl">
                    <div>
                        <h2 className="text-2xl font-bold text-slate-100 tracking-tight">
                            {initialForm ? 'Edit Form Schema' : 'Create New Form'}
                        </h2>
                        <p className="text-sm text-slate-400 mt-1">Configure the dynamic JSON questions for this form.</p>
                    </div>
                    <button onClick={() => onClose()} className="p-2 hover:bg-slate-700/50 text-slate-400 hover:text-slate-300 rounded-full transition-colors">
                        <X size={24} />
                    </button>
                </div>

                {/* Body - Scrollable */}
                <div className="flex-1 overflow-y-auto p-6 bg-slate-700/30">

                    <div className="mb-8 bg-slate-800/70 backdrop-blur-sm p-6 rounded-2xl border border-slate-700/30 shadow-sm">
                        <label className="block text-sm font-semibold text-slate-200 mb-2">Form Title</label>
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            className="w-full px-4 py-3 rounded-xl border border-slate-700/50 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10 outline-none transition-all text-slate-100"
                            placeholder="e.g. Guest Travel Plan"
                        />
                    </div>

                    <div className="space-y-4">
                        <h3 className="text-lg font-bold text-slate-100 mb-4 flex items-center gap-2">
                            <Settings size={20} className="text-indigo-500" />
                            Form Fields
                        </h3>

                        {questions.map((q, idx) => (
                            <div key={q.id || idx} className="bg-slate-800/70 backdrop-blur-sm p-5 rounded-2xl border border-slate-700/50 shadow-sm flex gap-4 transition-all hover:border-indigo-300 group">

                                {/* Controls */}
                                <div className="flex flex-col gap-2 items-center justify-center border-r border-slate-700/30 pr-4">
                                    <button onClick={() => moveQuestion(idx, -1)} disabled={idx === 0} className="p-1.5 text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/15 rounded-lg disabled:opacity-30 disabled:hover:bg-transparent">
                                        <ArrowUp size={16} />
                                    </button>
                                    <span className="text-xs font-bold text-slate-300">{idx + 1}</span>
                                    <button onClick={() => moveQuestion(idx, 1)} disabled={idx === questions.length - 1} className="p-1.5 text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/15 rounded-lg disabled:opacity-30 disabled:hover:bg-transparent">
                                        <ArrowDown size={16} />
                                    </button>
                                </div>

                                {/* Field Config */}
                                <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="col-span-full">
                                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Question Label</label>
                                        <input
                                            type="text"
                                            value={q.label}
                                            onChange={(e) => updateQuestion(idx, 'label', e.target.value)}
                                            placeholder="What is your name?"
                                            className="w-full px-4 py-2 bg-slate-800/50 border border-slate-700/50 rounded-lg focus:border-violet-500 focus:bg-slate-700 outline-none transition-colors"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Input Type</label>
                                        <select
                                            value={q.type}
                                            onChange={(e) => updateQuestion(idx, 'type', e.target.value)}
                                            className="w-full px-4 py-2 border border-slate-700/50 rounded-lg focus:border-violet-500 outline-none"
                                        >
                                            <option value="short_text">Short Text</option>
                                            <option value="long_text">Long Text</option>
                                            <option value="multiple_choice">Multiple Choice</option>
                                            <option value="dropdown">Dropdown</option>
                                            <option value="checkbox">Checkboxes</option>
                                            <option value="file_upload">File Upload</option>
                                            <option value="date">Date</option>
                                            <option value="time">Time</option>
                                        </select>
                                    </div>

                                    <div className="flex items-center gap-3 pt-6">
                                        <label className="relative inline-flex items-center cursor-pointer">
                                            <input type="checkbox" checked={!!q.required} onChange={(e) => updateQuestion(idx, 'required', e.target.checked)} className="sr-only peer" />
                                            <div className="w-11 h-6 bg-slate-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-200 after:border-slate-600 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                                            <span className="ml-3 text-sm font-medium text-slate-200">Required Field</span>
                                        </label>
                                    </div>

                                    {(q.type === 'multiple_choice' || q.type === 'dropdown' || q.type === 'checkbox') && (
                                        <div className="col-span-full mt-2 p-4 bg-indigo-50/50 rounded-xl border border-indigo-500/20 animate-fade-in">
                                            <label className="block text-xs font-bold text-indigo-400 uppercase tracking-wider mb-2">Configure Options (Comma Separated)</label>
                                            <input
                                                type="text"
                                                value={Array.isArray(q.options) ? q.options.join(', ') : ''}
                                                onChange={(e) => updateQuestion(idx, 'options', e.target.value.split(',').map(s => s.trim()))}
                                                placeholder="e.g. Yes, No, Maybe"
                                                className="w-full px-4 py-2 bg-slate-800/70 backdrop-blur-sm border border-indigo-500/30 rounded-lg focus:border-violet-500 focus:ring-2 focus:ring-indigo-200 outline-none text-sm transition-all"
                                            />
                                        </div>
                                    )}
                                </div>

                                {/* Delete */}
                                <div className="pl-4 border-l border-slate-700/30 flex items-center">
                                    <button onClick={() => removeQuestion(idx)} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-colors">
                                        <Trash2 size={20} />
                                    </button>
                                </div>
                            </div>
                        ))}

                        {questions.length === 0 && (
                            <div className="text-center py-12 bg-slate-800/70 backdrop-blur-sm rounded-2xl border border-slate-700/50 border-dashed">
                                <FileText size={48} className="mx-auto text-slate-300 mb-4" />
                                <p className="text-slate-400 font-medium">No fields added to this schema yet.</p>
                            </div>
                        )}

                        <button
                            onClick={handleAddQuestion}
                            className="w-full py-4 border-2 border-dashed border-indigo-500/30 text-indigo-400 rounded-2xl font-bold hover:bg-indigo-500/15 hover:border-indigo-400 transition-all flex items-center justify-center gap-2"
                        >
                            <Plus size={20} /> Add New Field
                        </button>
                    </div>

                </div>

                {/* Footer */}
                <div className="p-6 border-t border-slate-700/30 bg-slate-800/90 flex justify-end gap-3 rounded-b-3xl">
                    <button
                        onClick={() => onClose()}
                        className="px-6 py-2.5 rounded-xl font-medium text-slate-300 hover:bg-slate-700/30 transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleSave}
                        disabled={isSaving}
                        className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-2.5 rounded-xl font-medium shadow-lg shadow-indigo-500/30 transition-all disabled:opacity-50"
                    >
                        {isSaving ? 'Saving...' : <><Save size={18} /> Save Schema</>}
                    </button>
                </div>

            </div>
        </div>
    );
}
