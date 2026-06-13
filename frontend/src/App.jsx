import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { Toaster } from 'react-hot-toast';

// Pages (to be created)
import Login from './pages/Login';
import SuperAdminDashboard from './pages/SuperAdminDashboard';
import AdminDashboard from './pages/AdminDashboard';
import ChairDashboard from './pages/ChairDashboard';
import AuthorDashboard from './pages/AuthorDashboard';

const PrivateRoute = ({ children, roleRequired }) => {
    const userInfo = JSON.parse(localStorage.getItem('userInfo'));
    if (!userInfo) return <Navigate to="/login" />;
    if (roleRequired && userInfo.role !== roleRequired) return <Navigate to="/login" />;
    return children;
};

function App() {
    return (
        <ThemeProvider>
            <AuthProvider>
                <div className="min-h-screen font-sans selection:bg-indigo-500 selection:text-white transition-colors duration-500">
                    <Routes>
                    <Route path="/login" element={<Login />} />

                    <Route path="/superadmin/*" element={
                        <PrivateRoute roleRequired="SUPER_ADMIN"><SuperAdminDashboard /></PrivateRoute>
                    } />

                    <Route path="/admin/*" element={
                        <PrivateRoute roleRequired="ADMIN"><AdminDashboard /></PrivateRoute>
                    } />

                    <Route path="/chair/*" element={
                        <PrivateRoute roleRequired="CHAIR"><ChairDashboard /></PrivateRoute>
                    } />

                    <Route path="/author/*" element={
                        <PrivateRoute roleRequired="AUTHOR"><AuthorDashboard /></PrivateRoute>
                    } />

                    <Route path="/" element={<Navigate to="/login" />} />
                </Routes>
            </div>
            <Toaster position="top-right" />
        </AuthProvider>
        </ThemeProvider>
    );
}

export default App;
