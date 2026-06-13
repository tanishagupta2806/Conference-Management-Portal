import { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import API_URL from '../api';
import { AuthContext } from '../context/AuthContext';
import { PlusCircle, FileText, Settings, Type, AlignLeft, Calendar, Clock, List, UploadCloud, Trash2, RefreshCcw, Copy, Loader2 } from 'lucide-react';
import FormBuilderModal from './FormBuilderModal';
import toast from 'react-hot-toast';

export default function AdminFormTemplates() {
    const { user } = useContext(AuthContext);
    const [templates, setTemplates] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    const fetchTemplates = async () => {
        try {
            // In a real iteration, you would build an endpoint '/api/forms/templates' 
            // For now, we will fetch all forms and filter by isTemplate
            const { data } = await axios.get(`${API_URL}/api/forms/templates`, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            setTemplates(data);
        } catch (err) {
            toast.error('Failed to load form templates');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchTemplates();
    }, [user]);

    const getIconForType = (type) => {
        switch (type) {
            case 'short_text': return <Type size={16} />;
            case 'long_text': return <AlignLeft size={16} />;
            case 'date': return <Calendar size={16} />;
            case 'time': return <Clock size={16} />;
            case 'multiple_choice': return <List size={16} />;
            case 'dropdown': return <List size={16} />;
            case 'file_upload': return <UploadCloud size={16} />;
            default: return <FileText size={16} />;
        }
    };

    const [openMenuId, setOpenMenuId] = useState(null);
    const [isBuilderOpen, setIsBuilderOpen] = useState(false);
    const [editingTemplate, setEditingTemplate] = useState(null);

    const handleDeleteTemplate = async (templateId) => {
        if (!window.confirm("Are you sure you want to permanently delete this form template?")) return;
        try {
            await axios.delete(`${API_URL}/api/forms/${templateId}`, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            toast.success("Template deleted!");
            fetchTemplates();
        } catch (error) {
            toast.error("Failed to delete template");
        }
    };

    const handleToggleRole = async (template) => {
        const newRole = template.targetRole.includes('AUTHOR') ? ['CHAIR'] : ['AUTHOR'];
        try {
            await axios.put(`${API_URL}/api/forms/${template._id}`, { targetRole: newRole }, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            toast.success(`Target role changed to ${newRole[0]}`);
            fetchTemplates();
        } catch (error) {
            toast.error("Failed to update role");
        }
        setOpenMenuId(null);
    };

    const handleDuplicate = async (template) => {
        try {
            await axios.post(`${API_URL}/api/forms`, {
                title: `${template.title} (Copy)`,
                questions: template.questions,
                targetRole: template.targetRole,
                isTemplate: true
            }, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            toast.success("Template duplicated!");
            fetchTemplates();
        } catch (error) {
            toast.error("Failed to duplicate template");
        }
        setOpenMenuId(null);
    };

    const handleCreateNew = () => {
        setEditingTemplate(null);
        setIsBuilderOpen(true);
    };

    const handleEdit = (template) => {
        setEditingTemplate(template);
        setIsBuilderOpen(true);
    };

    return (
        <div className="p-4 sm:p-8 animate-fade-in mobile-content-padding lg:!pt-8">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-white tracking-tight">Form Templates</h1>
                    <p className="text-slate-400 mt-1">Manage the global JSON schemas for base forms.</p>
                </div>
                <button
                    onClick={handleCreateNew}
                    className="flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white px-6 py-2.5 rounded-xl text-sm font-medium shadow-lg shadow-indigo-500/30 transition-all hover:-translate-y-0.5"
                >
                    <PlusCircle size={18} /> New Template
                </button>
            </div>

            {isLoading ? (
                <div className="flex justify-center items-center h-64"><Loader2 className="w-8 h-8 text-indigo-500 animate-spin" /></div>
            ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {templates.map((template, idx) => (
                    <div key={template._id} className="bg-slate-800/70 backdrop-blur-sm border border-slate-700/30 rounded-3xl p-6 shadow-xl shadow-black/50 hover:shadow-2xl transition-all animate-fade-in-up" style={{ animationDelay: `${idx * 100}ms` }}>
                        <div className="flex justify-between items-start mb-4 relative">
                            <div className="flex gap-2">
                                {template.targetRole.map(role => (
                                    <span key={role} className="bg-indigo-500/15 text-indigo-400 text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                                        Target: {role.toLowerCase()}
                                    </span>
                                ))}
                            </div>
                            <button
                                onClick={() => setOpenMenuId(openMenuId === template._id ? null : template._id)}
                                className="text-slate-400 hover:text-indigo-400 transition-colors p-2 hover:bg-indigo-500/15 rounded-lg"
                            >
                                <Settings size={18} />
                            </button>

                            {openMenuId === template._id && (
                                <div className="absolute right-0 top-10 w-48 bg-slate-800/70 backdrop-blur-sm rounded-xl shadow-xl shadow-black/50 border border-slate-700/30 py-2 z-10 animate-fade-in-up">
                                    <button
                                        onClick={() => handleToggleRole(template)}
                                        className="w-full text-left px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800/50 hover:text-indigo-400 flex items-center gap-2 transition-colors border-b border-slate-700/30"
                                    >
                                        <RefreshCcw size={16} /> Change Target Role
                                    </button>
                                    <button
                                        onClick={() => handleDuplicate(template)}
                                        className="w-full text-left px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800/50 hover:text-indigo-400 flex items-center gap-2 transition-colors border-b border-slate-700/30"
                                    >
                                        <Copy size={16} /> Duplicate Template
                                    </button>
                                    <button
                                        onClick={() => handleDeleteTemplate(template._id)}
                                        className="w-full text-left px-4 py-2 text-sm font-medium text-red-500 hover:bg-red-500/10 flex items-center gap-2 transition-colors"
                                    >
                                        <Trash2 size={16} /> Delete Template
                                    </button>
                                </div>
                            )}
                        </div>

                        <h3 className="text-xl font-bold text-white mb-2">{template.title}</h3>
                        <p className="text-sm text-slate-400 mb-6 flex items-center gap-2">
                            <span className="font-semibold text-slate-200">{template.questions.length}</span> dynamic fields configured.
                        </p>

                        <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/30">
                            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Schema Preview</h4>
                            <div className="space-y-2">
                                {template.questions && template.questions.slice(0, 4).map(q => (
                                    <div key={q.id} className="flex items-center gap-3 text-sm text-slate-300 bg-slate-800/70 backdrop-blur-sm p-2 rounded-lg border border-slate-700/30">
                                        <div className="text-indigo-400">{getIconForType(q.type)}</div>
                                        <span className="flex-1 truncate font-medium text-slate-200">{q.label}</span>
                                        {q.required && <span className="text-[10px] font-bold text-red-500 bg-red-500/10 px-2 py-0.5 rounded">REQUIRED</span>}
                                        {!q.required && <span className="text-[10px] font-bold text-slate-400 bg-slate-700/30 px-2 py-0.5 rounded">OPTIONAL</span>}
                                    </div>
                                ))}
                                {template.questions && template.questions.length > 4 && (
                                    <div className="text-xs font-medium text-slate-400 text-center pt-2">
                                        + {template.questions.length - 4} more fields configured in JSON
                                    </div>
                                )}
                                {(!template.questions || template.questions.length === 0) && (
                                    <div className="text-sm text-slate-400 italic text-center py-2">No fields configured yet.</div>
                                )}
                            </div>
                        </div>

                        <div className="mt-6 flex justify-end">
                            <button
                                onClick={() => handleEdit(template)}
                                className="text-indigo-400 font-medium text-sm hover:text-indigo-300 transition-colors"
                            >
                                Edit JSON Schema &rarr;
                            </button>
                        </div>
                    </div>
                ))}
            </div>
            )}

            <FormBuilderModal
                isOpen={isBuilderOpen}
                onClose={(shouldRefresh) => {
                    setIsBuilderOpen(false);
                    if (shouldRefresh) fetchTemplates();
                }}
                initialForm={editingTemplate}
                isTemplate={true}
            />
        </div>
    );
}
