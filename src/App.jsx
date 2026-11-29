import { Routes, Route, Navigate } from 'react-router-dom'
import Home from './pages/Home'
import Login from './pages/Login'
import SignUp from './pages/SignUp'
import Dashboard from './pages/Dashboard'
import Subject from './pages/Subject'
import TopicList from './pages/TopicList'
import Quiz from './pages/Quiz'
import Report from './pages/Report'
import AdminLogin from './pages/AdminLogin'
import AdminPanel from './pages/AdminPanel'
import ProtectedRoute from './components/ProtectedRoute'
import AdminProtectedRoute from './components/AdminProtectedRoute'

const student = (element) => <ProtectedRoute>{element}</ProtectedRoute>

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<SignUp />} />
      <Route path="/dashboard" element={student(<Dashboard />)} />
      <Route path="/subject/:subjectId" element={student(<Subject />)} />
      <Route path="/subject/:subjectId/:unit/:quizType" element={student(<TopicList />)} />
      <Route path="/quiz/:subjectId/:unit/:quizType/:topicId" element={student(<Quiz />)} />
      <Route path="/report/:attemptId" element={student(<Report />)} />
      <Route path="/admin" element={<AdminLogin />} />
      <Route
        path="/admin/panel"
        element={
          <AdminProtectedRoute>
            <AdminPanel />
          </AdminProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
