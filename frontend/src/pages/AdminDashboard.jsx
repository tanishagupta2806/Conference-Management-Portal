import { LayoutDashboard, Users, FileText, Download, BookOpen, Trash2, Edit2, Loader2, Award, Plane } from 'lucide-react';
import { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import API_URL from '../api';
import { AuthContext } from '../context/AuthContext';
import AdminPapersView from '../components/AdminPapersView';
import Sidebar from '../components/Sidebar';
import { Routes, Route } from 'react-router-dom';
import AdminFormTemplates from '../components/AdminFormTemplates';
import AdminDataExport from '../components/AdminDataExport';
import AdminChairsView from '../components/AdminChairsView';
import AdminAuthorsView from '../components/AdminAuthorsView';
import AdminCertificatesView from '../components/AdminCertificatesView';
import AdminTravelApprovalView from '../components/AdminTravelApprovalView';
import toast from 'react-hot-toast';

import CreateConferenceModal from '../components/CreateConferenceModal';
import ManageConferenceFormsModal from '../components/ManageConferenceFormsModal';
import EditConferenceModal from '../components/EditConferenceModal';

function ConferencesView() {
    const { user } = useContext(AuthContext);
    const [conferences, setConferences] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [managingConference, setManagingConference] = useState(null);
    const [editingConference, setEditingConference] = useState(null);

    const fetchConfs = async () => {
        try {
            const { data } = await axios.get(`${API_URL}/api/conferences`, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            setConferences(data);
        } catch (err) {
            toast.error('Failed to load conferences');
        } finally {
            setIsLoading(false);
        }
    };

    const handleDelete = async (id, name) => {
        if (window.confirm(`Are you sure you want to delete "${name}"? All associated forms, submissions, and papers will be permanently deleted. This action cannot be undone.`)) {
            try {
                await axios.delete(`${API_URL}/api/conferences/${id}`, {
                    headers: { Authorization: `Bearer ${user.token}` }
                });
                toast.success('Conference deleted successfully');
                fetchConfs();
            } catch (err) {
                toast.error(err.response?.data?.message || 'Failed to delete conference');
            }
        }
    };

    useEffect(() => {
        fetchConfs();
    }, [user]);

    return (
        <div className="p-4 sm:p-8 mobile-content-padding lg:!pt-8">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4 animate-fade-in">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Conferences</h1>
                    <p className="text-slate-400 mt-1 text-sm sm:text-base">Manage global conference events and pricing tiers.</p>
                </div>
                <button
                    onClick={() => setIsCreateModalOpen(true)}
                    className="bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white px-6 py-2.5 rounded-xl text-sm font-medium shadow-lg shadow-indigo-500/30 transition-all hover:-translate-y-0.5"
                >
                    + New Conference
                </button>
            </div>

            {isLoading ? (
                <div className="flex justify-center items-center h-64"><Loader2 className="w-8 h-8 text-indigo-500 animate-spin" /></div>
            ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {conferences.map((conf, i) => (
                    <div key={conf._id} className="bg-slate-800/70 backdrop-blur-sm border border-slate-700/50 rounded-2xl p-6 shadow-xl shadow-black/20 hover:shadow-2xl hover:border-violet-500/30 transition-all cursor-pointer animate-fade-in-up" style={{ animationDelay: `${i * 100}ms` }}>
                        <div className="flex justify-between items-start mb-4">
                            <div className="bg-gradient-to-r from-indigo-500/20 to-violet-500/20 text-indigo-300 text-xs font-bold px-3 py-1 rounded-full border border-indigo-500/30">{conf.shortName}</div>
                            <div className="flex gap-1">
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setEditingConference(conf);
                                    }}
                                    className="text-indigo-400 hover:text-indigo-300 p-1.5 hover:bg-indigo-500/10 rounded-lg transition-colors"
                                    title="Edit Conference"
                                >
                                    <Edit2 size={16} />
                                </button>
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleDelete(conf._id, conf.name);
                                    }}
                                    className="text-red-400 hover:text-red-300 p-1.5 hover:bg-red-500/10 rounded-lg transition-colors"
                                    title="Delete Conference"
                                >
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        </div>
                        <h3 className="text-xl font-bold text-white mb-2">{conf.name}</h3>
                        <p className="text-sm text-slate-400 mb-6">Early Bird ends: {new Date(conf.earlyBirdDeadline).toLocaleDateString()}</p>

                        <div className="pt-4 border-t border-slate-700/50 flex justify-between items-center">
                            <span className="text-sm font-medium text-slate-400">{conf.registrationCategories?.length || 0} Pricing Tiers</span>
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setManagingConference(conf);
                                }}
                                className="text-violet-400 hover:text-violet-300 font-medium text-sm"
                            >Manage →</button>
                        </div>
                    </div>
                ))}

                {conferences.length === 0 && (
                    <div className="col-span-full bg-indigo-500/10 border border-indigo-500/20 rounded-2xl p-12 text-center">
                        <p className="text-indigo-300 font-medium">No conferences found. Create one to get started.</p>
                    </div>
                )}
            </div>
            )}

            <CreateConferenceModal
                isOpen={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
                onSuccess={fetchConfs}
            />

            <ManageConferenceFormsModal
                isOpen={!!managingConference}
                onClose={() => setManagingConference(null)}
                conference={managingConference}
            />

            <EditConferenceModal
                isOpen={!!editingConference}
                onClose={() => setEditingConference(null)}
                onSuccess={() => {
                    setEditingConference(null);
                    fetchConfs();
                }}
                conference={editingConference}
            />
        </div>
    );
}

export default function AdminDashboard() {
    const links = [
        { path: '/admin', label: 'Conferences', icon: LayoutDashboard },
        { path: '/admin/papers', label: 'Papers master', icon: BookOpen },
        { path: '/admin/chairs', label: 'Chair Access', icon: Users },
        { path: '/admin/authors', label: 'Author Access', icon: Users },
        { path: '/admin/certificates', label: 'Certificates', icon: Award },
        { path: '/admin/travel', label: 'Travel Plans', icon: Plane },
        { path: '/admin/forms', label: 'Form Templates', icon: FileText },
        { path: '/admin/export', label: 'Data Export', icon: Download }
    ];

    return (
        <div className="flex min-h-screen">
            <Sidebar links={links} />
            <div className="flex-1 overflow-auto transition-colors duration-500">
                <Routes>
                    <Route path="/" element={<ConferencesView />} />
                    <Route path="/papers" element={<AdminPapersView />} />
                    <Route path="/chairs" element={<AdminChairsView />} />
                    <Route path="/authors" element={<AdminAuthorsView />} />
                    <Route path="/certificates" element={<AdminCertificatesView />} />
                    <Route path="/travel" element={<AdminTravelApprovalView />} />
                    <Route path="/forms" element={<AdminFormTemplates />} />
                    <Route path="/export" element={<AdminDataExport />} />
                </Routes>
            </div>
        </div>
    );
}
