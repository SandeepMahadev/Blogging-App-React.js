import React from 'react'
import { Outlet } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { ToastProvider } from '../components/ToastContext'

const Layout = () => {
  return (
    <ToastProvider>
      <Navbar/>
      <Outlet/>
    </ToastProvider>
  )
}

export default Layout