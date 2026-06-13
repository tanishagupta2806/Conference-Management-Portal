import { useState, useContext, useEffect } from 'react';
import { X, Plus, Trash2 } from 'lucide-react';
import axios from 'axios';
import API_URL from '../api';
import toast from 'react-hot-toast';
import { AuthContext } from '../context/AuthContext';

export default function EditConferenceModal({ isOpen, onClose, onSuccess, conference }) {
    const { user } = useContext(AuthContext);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        shortName: '',
        earlyBirdDeadline: '',
    });

    const [categories, setCategories] = useState([]);

    useEffect(() => {
        if (conference && isOpen) {
            setFormData({
                name: conference.name || '',
                shortName: conference.shortName || '',
                // Format date for date input YYYY-MM-DD
                earlyBirdDeadline: conference.earlyBirdDeadline ? new Date(conference.earlyBirdDeadline).toISOString().split('T')[0] : '',
            });
            setCategories(conference.registrationCategories?.length ? [...conference.registrationCategories] : [{ name: 'Student', regularFee: '', earlyBirdFee: '' }]);
        }
    }, [conference, isOpen]);

    if (!isOpen || !conference) return null;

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
                registrationCategories: categories
            };

            await axios.put(`${API_URL}/api/conferences/${conference._id}`, payload, {
                headers: { Authorization: `Bearer ${user.token}` }
            });

            toast.success("Conference updated successfully!");
            onSuccess();
            onClose();
        } catch (err) {
            toast.error(err.response?.data?.message || "Failed to update conference");
        }
        setIsSubmitting(false);
    };

    const baseInput = "w-full px-4 py-2 mt-1 bg-slate-800/70 backdrop-blur-sm border border-slate-600 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-violet-500 shadow-sm";

    return (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
            <div className="bg-slate-800/70 backdrop-blur-sm rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
                <div className="px-8 py-6 border-b border-slate-700/30 flex justify-between items-center bg-slate-800/50">
                    <div>
                        <h2 className="text-2xl font-bold text-white">Edit Conference</h2>
                        <p className="text-slate-400 text-sm mt-1">Update event details and pricing tiers.</p>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-slate-700/50 rounded-full transition-colors text-slate-400">
                        <X size={20} />
                    </button>
                </div>

                <div className="p-8 overflow-y-auto flex-1">
                    <form id="editConfForm" onSubmit={handleSubmit} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="md:col-span-2">
                                <label className="block text-sm font-semibold text-slate-200">Full Conference Name</label>
                                <input type="text" name="name" value={formData.name} onChange={handleChange} className={baseInput} required />
                            </div>
                            <div>
                                <label className="block text-sm font-semibold text-slate-200">Short Name / Acronym</label>
                                <input type="text" name="shortName" value={formData.shortName} onChange={handleChange} className={baseInput} required />
                            </div>
                            <div>
                                <label className="block text-sm font-semibold text-slate-200">Early Bird Deadline</label>
                                <input type="date" name="earlyBirdDeadline" value={formData.earlyBirdDeadline} onChange={handleChange} className={baseInput} required />
                            </div>
                        </div>

                        <hr className="border-slate-700/30 my-8" />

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
                    </form>
                </div>

                <div className="px-8 py-5 border-t border-slate-700/30 bg-slate-800/50 flex justify-end gap-3">
                    <button type="button" onClick={onClose} className="px-5 py-2.5 text-sm font-semibold text-slate-300 hover:bg-slate-700/50 rounded-xl transition-all">
                        Cancel
                    </button>
                    <button type="submit" form="editConfForm" disabled={isSubmitting} className="px-6 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-lg shadow-indigo-500/30 transition-all hover:-translate-y-0.5 disabled:opacity-50">
                        {isSubmitting ? 'Updating...' : 'Save Changes'}
                    </button>
                </div>
            </div>
        </div>
    );
}
