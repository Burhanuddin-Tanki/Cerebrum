import { Outlet } from 'react-router-dom'
import CereWidget from './CereWidget'

export default function StudentLayout() {
  return (
    <>
      <Outlet />
      <CereWidget />
    </>
  )
}
