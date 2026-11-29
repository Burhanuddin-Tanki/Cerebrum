import { Routes, Route, Navigate } from 'react-router-dom'
import Home from './pages/Home'
import Login from './pages/Login'
import SignUp from './pages/SignUp'
import Dashboard from './pages/Dashboard'
import Progress from './pages/Progress'
import Subject from './pages/Subject'
import TopicList from './pages/TopicList'
import Quiz from './pages/Quiz'
import Report from './pages/Report'
import AdminLogin from './pages/AdminLogin'
import AdminPanel from './pages/AdminPanel'
import ProtectedRoute from './components/ProtectedRoute'
import AdminProtectedRoute from './components/AdminProtectedRoute'
import StudentLayout from './components/StudentLayout'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<SignUp />} />
      <Route
        element={
          <ProtectedRoute>
            <StudentLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/progress" element={<Progress />} />
        <Route path="/subject/:subjectId" element={<Subject />} />
        <Route path="/subject/:subjectId/:unit/:quizType" element={<TopicList />} />
        <Route path="/quiz/:subjectId/:unit/:quizType/:topicId" element={<Quiz />} />
        <Route path="/report/:attemptId" element={<Report />} />
      </Route>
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
