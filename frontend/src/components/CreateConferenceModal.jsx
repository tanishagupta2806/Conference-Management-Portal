import { useState, useContext, useEffect } from 'react';
import { X, Plus, Trash2 } from 'lucide-react';
import axios from 'axios';
import API_URL from '../api';
import toast from 'react-hot-toast';
import { AuthContext } from '../context/AuthContext';

export default function CreateConferenceModal({ isOpen, onClose, onSuccess }) {
    const { user } = useContext(AuthContext);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        shortName: '',
        earlyBirdDeadline: '',
    });

    // Dynamic Pricing Tiers
    const [categories, setCategories] = useState([
        { name: 'Student', regularFee: '', earlyBirdFee: '' }
    ]);

    const [templates, setTemplates] = useState([]);
    const [selectedTemplates, setSelectedTemplates] = useState([]);

    useEffect(() => {
        if (isOpen && user?.token) {
            axios.get(`${API_URL}/api/forms/templates`, {
                headers: { Authorization: `Bearer ${user.token}` }
            }).then(res => {
                setTemplates(res.data);
                // Default to all selected to save time
                setSelectedTemplates(res.data.map(t => t._id));
            }).catch(err => {
                toast.error("Failed to load global templates");
            });
        }
    }, [isOpen, user]);

    if (!isOpen) return null;

    const handleChange = (e) => {
        setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const addCategory = () => {
        setCategories([...categories, { name: '', regularFee: '', earlyBirdFee: '' }]);
    };

    const updateCategory = (index, field, value) => {
        const newCats = [...categories];
        if (field === 'regularFee' || field === 'earlyBirdFee') {
            newCats[index][field] = value === '' ? '' : Number(value);
        } else {
            newCats[index][field] = value;
        }
        setCategories(newCats);
    };

    const removeCategory = (index) => {
        setCategories(categories.filter((_, i) => i !== index));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Validation
        if (!formData.name || !formData.shortName || !formData.earlyBirdDeadline) {
            return toast.error("Please fill all basic details.");
        }
        if (categories.some(c => !c.name)) {
            return toast.error("All pricing categories must have a name.");
        }

        setIsSubmitting(true);
        try {
            const payload = {
                ...formData,
                registrationCategories: categories,
                selectedTemplateIds: selectedTemplates
            };

            await axios.post(`${API_URL}/api/conferences`, payload, {
                headers: { Authorization: `Bearer ${user.token}` }
            });

            toast.success("Conference created successfully!");
            onSuccess();
            onClose();
        } catch (err) {
            toast.error(err.response?.data?.message || "Failed to create conference");
        }
        setIsSubmitting(false);
    };

    const baseInput = "w-full px-4 py-2 mt-1 bg-slate-800/70 backdrop-blur-sm border border-slate-600 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-violet-500 shadow-sm";

    return (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
            <div className="bg-slate-800/70 backdrop-blur-sm rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
                {/* Header */}
                <div className="px-8 py-6 border-b border-slate-700/30 flex justify-between items-center bg-slate-800/50">
                    <div>
                        <h2 className="text-2xl font-bold text-white">New Conference</h2>
                        <p className="text-slate-400 text-sm mt-1">Configure event details and pricing tiers.</p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-slate-700/50 rounded-full transition-colors text-slate-400">
                        <X size={20} />
                    </button>
                </div>

                {/* Form Body */}
                <div className="p-8 overflow-y-auto flex-1">
                    <form id="createConfForm" onSubmit={handleSubmit} className="space-y-6">

                        {/* Basic Details */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="md:col-span-2">
                                <label className="block text-sm font-semibold text-slate-200">Full Conference Name</label>
                                <input type="text" name="name" value={formData.name} onChange={handleChange} className={baseInput} placeholder="e.g. 10th Computer Vision and Image Processing" required />
                            </div>
                            <div>
                                <label className="block text-sm font-semibold text-slate-200">Short Name / Acronym</label>
                                <input type="text" name="shortName" value={formData.shortName} onChange={handleChange} className={baseInput} placeholder="e.g. CVIP 2025" required />
                            </div>
                            <div>
                                <label className="block text-sm font-semibold text-slate-200">Early Bird Deadline</label>
                                <input type="date" name="earlyBirdDeadline" value={formData.earlyBirdDeadline} min={new Date(new Date().getTime() - new Date().getTimezoneOffset() * 60000).toISOString().split('T')[0]} onChange={handleChange} className={baseInput} required />
                            </div>
                        </div>

                        <hr className="border-slate-700/30 my-8" />

                        {/* Pricing Tiers */}
                        <div>
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="text-lg font-bold text-white">Pricing Tiers</h3>
                                <button type="button" onClick={addCategory} className="flex items-center gap-1 text-sm text-indigo-400 font-medium hover:text-indigo-300 bg-indigo-500/15 px-3 py-1.5 rounded-lg transition-colors">
                                    <Plus size={16} /> Add Tier
                                </button>
                            </div>

                            <div className="space-y-4">
                                {categories.map((cat, idx) => (
                                    <div key={idx} className="bg-slate-800/50 p-4 border border-slate-700/50 rounded-xl flex gap-4 items-end animate-fade-in-up">
                                        <div className="flex-1">
                                            <label className="block text-xs font-semibold text-slate-400 mb-1">Category Name</label>
                                            <input type="text" value={cat.name} onChange={(e) => updateCategory(idx, 'name', e.target.value)} className={baseInput} placeholder="e.g. Student IEEE Member" required />
                                        </div>
                                        <div className="w-32">
                                            <label className="block text-xs font-semibold text-slate-400 mb-1">Regular Fee (₹)</label>
                                            <input type="number" min="0" value={cat.regularFee} onChange={(e) => updateCategory(idx, 'regularFee', e.target.value)} className={baseInput} placeholder="0" required />
                                        </div>
                                        <div className="w-32">
                                            <label className="block text-xs font-semibold text-slate-400 mb-1">Early Bird Fee (₹)</label>
                                            <input type="number" min="0" value={cat.earlyBirdFee} onChange={(e) => updateCategory(idx, 'earlyBirdFee', e.target.value)} className={baseInput} placeholder="0" required />
                                        </div>
                                        <button type="button" onClick={() => removeCategory(idx)} className="p-2 mb-1 text-red-400 hover:text-red-600 hover:bg-red-500/10 rounded-lg transition-colors" disabled={categories.length === 1}>
                                            <Trash2 size={20} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <hr className="border-slate-700/30 my-8" />

                        {/* Base Forms */}
                        <div>
                            <div className="mb-4">
                                <h3 className="text-lg font-bold text-white">Base Forms to Dispatch</h3>
                                <p className="text-xs text-slate-400 mt-1">Select the global templates that should be cloned and attached to this specific conference.</p>
                            </div>

                            <div className="space-y-3">
                                {templates.map(template => (
                                    <label key={template._id} className="flex items-center gap-4 p-4 bg-slate-800/50 border border-slate-700/50 rounded-xl cursor-pointer hover:bg-slate-700/30 hover:border-indigo-300 transition-colors animate-fade-in">
                                        <input
                                            type="checkbox"
                                            className="w-5 h-5 text-indigo-400 rounded border-slate-600 focus:ring-violet-500 transition-all cursor-pointer"
                                            checked={selectedTemplates.includes(template._id)}
                                            onChange={(e) => {
                                                if (e.target.checked) {
                                                    setSelectedTemplates(prev => [...prev, template._id]);
                                                } else {
                                                    setSelectedTemplates(prev => prev.filter(id => id !== template._id));
                                                }
                                            }}
                                        />
                                        <div className="flex-1">
                                            <p className="font-bold text-slate-100 text-sm">{template.title}</p>
                                            <p className="text-xs font-medium text-slate-400 mt-0.5 uppercase tracking-wide">
                                                Target: {template.targetRole.join(', ')} <span className="mx-2">&bull;</span> {template.questions.length} Fields
                                            </p>
                                        </div>
                                    </label>
                                ))}
                                {templates.length === 0 && (
                                    <p className="text-center text-sm text-slate-400 py-4 italic border border-slate-700/50 border-dashed rounded-xl">No global base templates found in the system.</p>
                                )}
                            </div>
                        </div>

                    </form>
                </div>

                {/* Footer Controls */}
                <div className="px-8 py-5 border-t border-slate-700/30 bg-slate-800/50 flex justify-end gap-3">
                    <button type="button" onClick={onClose} className="px-5 py-2.5 text-sm font-semibold text-slate-300 hover:bg-slate-700/50 rounded-xl transition-all">
                        Cancel
                    </button>
                    <button type="submit" form="createConfForm" disabled={isSubmitting} className="px-6 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 rounded-xl shadow-lg shadow-indigo-500/30 transition-all hover:-translate-y-0.5 disabled:opacity-50">
                        {isSubmitting ? 'Creating...' : 'Create Conference'}
                    </button>
                </div>
            </div>
        </div>
    );
}
