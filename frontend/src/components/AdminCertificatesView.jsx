import { useState, useEffect, useContext, useRef } from 'react';
import axios from 'axios';
import API_URL from '../api';
import { AuthContext } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Award, Upload, Trash2, Loader2, AlertCircle, FileText, Info, CheckCircle2, XCircle, Files, User } from 'lucide-react';

export default function AdminCertificatesView() {
    const { user } = useContext(AuthContext);
    const [conferences, setConferences] = useState([]);
    const [selectedConfId, setSelectedConfId] = useState('');
    const [certificates, setCertificates] = useState([]);
    const [authorEmail, setAuthorEmail] = useState('');
    const [allowlistedAuthors, setAllowlistedAuthors] = useState([]);
    const [isUploading, setIsUploading] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const fileInputRef = useRef(null);

    // Bulk upload state
    const [activeTab, setActiveTab] = useState('individual'); // 'individual' | 'bulk'
    const [bulkFiles, setBulkFiles] = useState([]);
    const [isBulkUploading, setIsBulkUploading] = useState(false);
    const [bulkResults, setBulkResults] = useState(null); // { success: [], failed: [] }
    const bulkInputRef = useRef(null);
    const [isDragOver, setIsDragOver] = useState(false);

    useEffect(() => {
        axios.get(`${API_URL}/api/conferences`, {
            headers: { Authorization: `Bearer ${user.token}` }
        }).then(res => setConferences(res.data))
          .catch(() => toast.error('Failed to load conferences'));
    }, [user]);

    useEffect(() => {
        if (!selectedConfId) {
            setCertificates([]);
            setAllowlistedAuthors([]);
            return;
        }
        fetchCertificates();
        fetchAllowlistedAuthors();
    }, [selectedConfId]);

    const fetchCertificates = async () => {
        setIsLoading(true);
        try {
            const { data } = await axios.get(`${API_URL}/api/certificates/${selectedConfId}`, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            setCertificates(data);
        } catch (err) {
            toast.error('Failed to load certificates');
        } finally {
            setIsLoading(false);
        }
    };

    const fetchAllowlistedAuthors = async () => {
        try {
            const { data } = await axios.get(`${API_URL}/api/conferences/${selectedConfId}/allowlist`, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            setAllowlistedAuthors(data.sort((a, b) => a.email.localeCompare(b.email)));
        } catch (err) {
            console.error('Failed to load allowlisted authors');
        }
    };

    // === Individual Upload ===
    const handleUpload = async (e) => {
        e.preventDefault();
        const file = fileInputRef.current?.files?.[0];

        if (!authorEmail) {
            toast.error('Please select an author');
            return;
        }
        if (!file) {
            toast.error('Please select a certificate file');
            return;
        }

        setIsUploading(true);
        const formData = new FormData();
        formData.append('certificate', file);
        formData.append('authorEmail', authorEmail);

        try {
            await axios.post(`${API_URL}/api/certificates/${selectedConfId}/upload`, formData, {
                headers: {
                    Authorization: `Bearer ${user.token}`,
                    'Content-Type': 'multipart/form-data'
                }
            });
            toast.success('Certificate uploaded successfully');
            setAuthorEmail('');
            if (fileInputRef.current) fileInputRef.current.value = '';
            fetchCertificates();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to upload certificate');
        } finally {
            setIsUploading(false);
        }
    };

    // === Bulk Upload ===
    const handleBulkFileSelect = (e) => {
        const files = Array.from(e.target.files || []);
        setBulkFiles(files);
        setBulkResults(null);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragOver(false);
        const files = Array.from(e.dataTransfer.files);
        setBulkFiles(files);
        setBulkResults(null);
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        setIsDragOver(true);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        setIsDragOver(false);
    };

    const handleBulkUpload = async () => {
        if (bulkFiles.length === 0) {
            toast.error('Please select certificate files');
            return;
        }

        setIsBulkUploading(true);
        setBulkResults(null);

        const formData = new FormData();
        bulkFiles.forEach(file => {
            formData.append('certificates', file);
        });

        try {
            const { data } = await axios.post(`${API_URL}/api/certificates/${selectedConfId}/bulk-upload`, formData, {
                headers: {
                    Authorization: `Bearer ${user.token}`,
                    'Content-Type': 'multipart/form-data'
                }
            });
            setBulkResults(data);
            const successCount = data.success.reduce((acc, s) => acc + s.assignedTo.length, 0);
            if (data.failed.length === 0) {
                toast.success(`All ${bulkFiles.length} files processed! ${successCount} certificates assigned.`);
            } else {
                toast(`${data.success.length} succeeded, ${data.failed.length} failed`, { icon: '⚠️' });
            }
            setBulkFiles([]);
            if (bulkInputRef.current) bulkInputRef.current.value = '';
            fetchCertificates();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Bulk upload failed');
        } finally {
            setIsBulkUploading(false);
        }
    };

    const handleDelete = async (id) => {

        try {
            await axios.delete(`${API_URL}/api/certificates/${id}`, {
                headers: { Authorization: `Bearer ${user.token}` }
            });
            toast.success('Certificate deleted');
            fetchCertificates();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to delete certificate');
        }
    };

    const selectedConf = conferences.find(c => c._id === selectedConfId);

    return (
        <div className="p-4 sm:p-8 max-w-6xl mx-auto animate-fade-in relative z-10 mobile-content-padding lg:!pt-8">
            <div className="flex items-center gap-3 mb-8">
                <div className="w-12 h-12 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shadow-inner">
                    <Award size={28} strokeWidth={2.5} />
                </div>
                <div>
                    <h1 className="text-3xl font-bold text-white tracking-tight">Certificates</h1>
                    <p className="text-slate-400 mt-1">Upload and manage certificates for conference authors.</p>
                </div>
            </div>

            {/* Conference Selector */}
            <div className="bg-slate-800/70 backdrop-blur-sm p-6 rounded-2xl shadow-sm border border-slate-700/50 mb-8">
                <label className="block text-sm font-semibold text-slate-200 mb-2">Select Conference</label>
                <select
                    value={selectedConfId}
                    onChange={(e) => { setSelectedConfId(e.target.value); setAuthorEmail(''); setBulkResults(null); setBulkFiles([]); }}
                    className="w-full bg-slate-800/50 border border-slate-700/50 text-white rounded-xl px-4 py-3 focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all shadow-sm max-w-md"
                >
                    <option value="">-- Choose a Conference --</option>
                    {conferences.map(conf => (
                        <option key={conf._id} value={conf._id}>{conf.name} ({conf.shortName})</option>
                    ))}
                </select>
            </div>

            {selectedConfId && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-fade-in-up">
                    {/* Upload Panel */}
                    <div className="lg:col-span-1 space-y-6">
                        {/* Tab Switcher */}
                        <div className="flex bg-slate-800/70 backdrop-blur-sm rounded-xl p-1 border border-slate-700/40">
                            <button
                                onClick={() => { setActiveTab('individual'); setBulkResults(null); }}
                                className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                                    activeTab === 'individual'
                                        ? 'bg-amber-500/20 text-amber-300 shadow-sm'
                                        : 'text-slate-400 hover:text-slate-200'
                                }`}
                            >
                                <User size={16} />
                                Individual
                            </button>
                            <button
                                onClick={() => setActiveTab('bulk')}
                                className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                                    activeTab === 'bulk'
                                        ? 'bg-violet-500/20 text-violet-300 shadow-sm'
                                        : 'text-slate-400 hover:text-slate-200'
                                }`}
                            >
                                <Files size={16} />
                                Bulk Upload
                            </button>
                        </div>

                        {/* === Individual Upload Tab === */}
                        {activeTab === 'individual' && (
                            <div className="bg-slate-800/70 backdrop-blur-sm p-6 rounded-2xl border border-amber-500/20 relative overflow-hidden">
                                <h2 className="text-lg font-bold text-amber-200 mb-4 flex items-center gap-2 relative z-10">
                                    <Upload size={20} className="text-amber-400" /> Upload Certificate
                                </h2>
                                <form onSubmit={handleUpload} className="space-y-4 relative z-10">
                                    <div>
                                        <label className="block text-sm font-semibold text-amber-300 mb-1">Author</label>
                                        <select
                                            value={authorEmail}
                                            onChange={(e) => setAuthorEmail(e.target.value)}
                                            className="w-full bg-slate-700/50 border border-slate-600/50 text-white rounded-xl px-4 py-3 focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all font-medium"
                                            required
                                        >
                                            <option value="">-- Select Author --</option>
                                            {allowlistedAuthors.map(a => (
                                                <option key={a._id} value={a.email}>{a.email}</option>
                                            ))}
                                        </select>
                                        {allowlistedAuthors.length === 0 && (
                                            <p className="text-xs text-amber-400 mt-1">No authors with access found for this conference.</p>
                                        )}
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold text-amber-300 mb-1">Certificate File</label>
                                        <input
                                            type="file"
                                            accept=".pdf,.jpg,.jpeg,.png"
                                            ref={fileInputRef}
                                            className="w-full bg-slate-700/50 border border-slate-600/50 rounded-xl px-4 py-2.5 text-sm file:mr-3 file:py-1.5 file:px-4 file:rounded-lg file:border-0 file:bg-amber-500/20 file:text-amber-300 file:font-semibold file:cursor-pointer hover:file:bg-amber-500/30 transition-all"
                                            required
                                        />
                                    </div>
                                    <button
                                        type="submit"
                                        disabled={isUploading}
                                        className="w-full bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white py-3 rounded-xl font-medium shadow-md shadow-amber-500/20 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                                    >
                                        {isUploading ? (
                                            <><Loader2 size={18} className="animate-spin" /> Uploading...</>
                                        ) : (
                                            <><Upload size={18} /> Upload Certificate</>
                                        )}
                                    </button>
                                </form>
                            </div>
                        )}

                        {/* === Bulk Upload Tab === */}
                        {activeTab === 'bulk' && (
                            <div className="space-y-4">
                                {/* Naming Convention Instructions */}
                                <div className="bg-slate-800/70 backdrop-blur-sm p-5 rounded-2xl border border-indigo-500/20">
                                    <h3 className="text-sm font-bold text-indigo-300 mb-3 flex items-center gap-2">
                                        <Info size={16} className="text-indigo-400" />
                                        File Naming Convention
                                    </h3>
                                    <div className="space-y-3 text-sm">
                                        <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-700/30">
                                            <div className="flex items-start gap-2">
                                                <span className="bg-emerald-500/20 text-emerald-400 text-xs font-bold px-2 py-0.5 rounded-md whitespace-nowrap mt-0.5">EMAIL</span>
                                                <div>
                                                    <code className="text-violet-300 text-xs">alice@university.edu.pdf</code>
                                                    <p className="text-slate-400 text-xs mt-1">Assigns to that specific author</p>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-700/30">
                                            <div className="flex items-start gap-2">
                                                <span className="bg-blue-500/20 text-blue-400 text-xs font-bold px-2 py-0.5 rounded-md whitespace-nowrap mt-0.5">PAPER</span>
                                                <div>
                                                    <code className="text-violet-300 text-xs">102.pdf</code>
                                                    <p className="text-slate-400 text-xs mt-1">Assigns to all authors of paper #102</p>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-700/30">
                                            <div className="flex items-start gap-2">
                                                <span className="bg-amber-500/20 text-amber-400 text-xs font-bold px-2 py-0.5 rounded-md whitespace-nowrap mt-0.5">ALL</span>
                                                <div>
                                                    <code className="text-violet-300 text-xs">ALL.pdf</code>
                                                    <p className="text-slate-400 text-xs mt-1">Assigns to every author in the conference</p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    <p className="text-slate-500 text-xs mt-3 italic">Supported formats: .pdf, .jpg, .jpeg, .png</p>
                                </div>

                                {/* Drop Zone */}
                                <div
                                    className={`bg-slate-800/70 backdrop-blur-sm p-6 rounded-2xl border-2 border-dashed transition-all cursor-pointer ${
                                        isDragOver
                                            ? 'border-violet-400 bg-violet-500/10'
                                            : 'border-slate-600/50 hover:border-violet-500/40'
                                    }`}
                                    onDrop={handleDrop}
                                    onDragOver={handleDragOver}
                                    onDragLeave={handleDragLeave}
                                    onClick={() => bulkInputRef.current?.click()}
                                >
                                    <input
                                        type="file"
                                        ref={bulkInputRef}
                                        accept=".pdf,.jpg,.jpeg,.png"
                                        multiple
                                        onChange={handleBulkFileSelect}
                                        className="hidden"
                                    />
                                    <div className="text-center">
                                        <Files size={36} className={`mx-auto mb-3 ${isDragOver ? 'text-violet-400' : 'text-slate-500'}`} />
                                        <p className="text-slate-300 font-medium text-sm">
                                            {bulkFiles.length > 0 ? (
                                                <span className="text-violet-300">{bulkFiles.length} file{bulkFiles.length !== 1 ? 's' : ''} selected</span>
                                            ) : (
                                                'Drop files here or click to browse'
                                            )}
                                        </p>
                                        <p className="text-slate-500 text-xs mt-1">Up to 50 files at once</p>
                                    </div>
                                </div>

                                {/* Selected Files Preview */}
                                {bulkFiles.length > 0 && (
                                    <div className="bg-slate-800/70 backdrop-blur-sm p-4 rounded-2xl border border-slate-700/40 max-h-48 overflow-y-auto">
                                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Selected Files</p>
                                        <div className="space-y-1">
                                            {bulkFiles.map((file, i) => {
                                                const ext = file.name.split('.').pop();
                                                const key = file.name.replace(`.${ext}`, '').trim();
                                                let badge = { label: 'PAPER', color: 'blue' };
                                                if (key.toUpperCase() === 'ALL') badge = { label: 'ALL', color: 'amber' };
                                                else if (key.includes('@')) badge = { label: 'EMAIL', color: 'emerald' };

                                                return (
                                                    <div key={i} className="flex items-center gap-2 text-xs py-1.5 px-2 rounded-lg hover:bg-slate-700/30">
                                                        <FileText size={14} className="text-slate-500 shrink-0" />
                                                        <span className="text-slate-300 truncate flex-1">{file.name}</span>
                                                        <span className={`bg-${badge.color}-500/20 text-${badge.color}-400 text-[10px] font-bold px-1.5 py-0.5 rounded`}>
                                                            {badge.label}
                                                        </span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                {/* Upload Button */}
                                <button
                                    onClick={handleBulkUpload}
                                    disabled={isBulkUploading || bulkFiles.length === 0}
                                    className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-50 text-white py-3 rounded-xl font-medium shadow-lg shadow-violet-500/20 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                                >
                                    {isBulkUploading ? (
                                        <><Loader2 size={18} className="animate-spin" /> Processing {bulkFiles.length} files...</>
                                    ) : (
                                        <><Upload size={18} /> Upload {bulkFiles.length > 0 ? `${bulkFiles.length} Files` : 'Files'}</>
                                    )}
                                </button>

                                {/* Results Summary */}
                                {bulkResults && (
                                    <div className="bg-slate-800/70 backdrop-blur-sm p-5 rounded-2xl border border-slate-700/40 space-y-4 animate-fade-in">
                                        <h3 className="text-sm font-bold text-slate-200">Upload Results</h3>

                                        {/* Success */}
                                        {bulkResults.success.length > 0 && (
                                            <div className="space-y-2">
                                                <p className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1">
                                                    <CheckCircle2 size={14} /> Successful ({bulkResults.success.length})
                                                </p>
                                                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                                                    {bulkResults.success.map((s, i) => (
                                                        <div key={i} className="bg-emerald-500/10 border border-emerald-500/20 p-2.5 rounded-xl text-xs">
                                                            <div className="flex items-center gap-2 mb-1">
                                                                <FileText size={12} className="text-emerald-400 shrink-0" />
                                                                <span className="text-emerald-300 font-medium truncate">{s.filename}</span>
                                                                <span className={`ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                                                    s.routeType === 'EMAIL' ? 'bg-emerald-500/20 text-emerald-400' :
                                                                    s.routeType === 'PAPER' ? 'bg-blue-500/20 text-blue-400' :
                                                                    'bg-amber-500/20 text-amber-400'
                                                                }`}>{s.routeType}</span>
                                                            </div>
                                                            <p className="text-slate-400 pl-5">→ {s.assignedTo.join(', ')}</p>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {/* Failures */}
                                        {bulkResults.failed.length > 0 && (
                                            <div className="space-y-2">
                                                <p className="text-xs font-bold text-red-400 uppercase tracking-wider flex items-center gap-1">
                                                    <XCircle size={14} /> Failed ({bulkResults.failed.length})
                                                </p>
                                                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                                                    {bulkResults.failed.map((f, i) => (
                                                        <div key={i} className="bg-red-500/10 border border-red-500/20 p-2.5 rounded-xl text-xs">
                                                            <div className="flex items-center gap-2">
                                                                <XCircle size={12} className="text-red-400 shrink-0" />
                                                                <span className="text-red-300 font-medium truncate">{f.filename}</span>
                                                            </div>
                                                            <p className="text-slate-400 pl-5 mt-0.5">{f.reason}</p>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Certificates Table */}
                    <div className="lg:col-span-2">
                        <div className="bg-slate-800/70 backdrop-blur-sm rounded-2xl shadow-sm border border-slate-700/50 overflow-hidden">
                            <div className="px-6 py-4 border-b border-slate-700/30 flex justify-between items-center bg-slate-700/30">
                                <h2 className="text-lg font-bold text-slate-100">Uploaded Certificates</h2>
                                <span className="bg-amber-500/20 text-amber-300 text-xs font-bold px-3 py-1 rounded-full">
                                    {certificates.length} Records
                                </span>
                            </div>

                            <div className="max-h-[500px] overflow-y-auto w-full">
                                {isLoading ? (
                                    <div className="flex justify-center items-center h-48"><Loader2 className="w-8 h-8 text-amber-500 animate-spin" /></div>
                                ) : certificates.length === 0 ? (
                                    <div className="p-12 flex flex-col items-center justify-center text-slate-400 gap-3">
                                        <AlertCircle size={48} strokeWidth={1} />
                                        <p>No certificates uploaded yet for this conference.</p>
                                    </div>
                                ) : (
                                    <table className="w-full text-left border-collapse">
                                        <thead className="bg-slate-800/50 border-b border-slate-700/30 sticky top-0 z-10">
                                            <tr>
                                                <th className="px-6 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider">Author Email</th>
                                                <th className="px-6 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider">File Name</th>
                                                <th className="px-6 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider">Uploaded</th>
                                                <th className="px-6 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider text-right">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-700/30">
                                            {certificates.map((cert) => (
                                                <tr key={cert._id} className="hover:bg-slate-800/50 transition-colors">
                                                    <td className="px-6 py-4">
                                                        <div className="font-medium text-white">{cert.authorEmail}</div>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <a
                                                            href={`${API_URL}/${cert.filePath}`}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="flex items-center gap-2 text-indigo-400 hover:text-indigo-300 font-medium text-sm"
                                                        >
                                                            <FileText size={16} />
                                                            {cert.originalName}
                                                        </a>
                                                    </td>
                                                    <td className="px-6 py-4 text-sm text-slate-400">
                                                        {new Date(cert.createdAt).toLocaleDateString()}
                                                    </td>
                                                    <td className="px-6 py-4 text-right">
                                                        <button
                                                            onClick={() => handleDelete(cert._id)}
                                                            className="text-red-400 hover:text-red-600 hover:bg-red-500/10 p-2 rounded-lg transition-colors"
                                                            title="Delete Certificate"
                                                        >
                                                            <Trash2 size={18} />
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
