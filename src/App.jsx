import { useEffect, useRef, useState } from "react"
import { onAuthStateChanged } from "firebase/auth"
import { onDisconnect, onValue, ref, set } from "firebase/database"
import { BrowserRouter, Link, NavLink, Route, Routes } from "react-router-dom"
import { auth, database } from "./firebase"
import { LetterAvatar } from "./utils/avatars.jsx"

import Home from "./pages/Home"
import Tasks from "./pages/Tasks"
import Messages from "./pages/Messages"
import Auth from "./pages/Auth"
import Profile from "./pages/Profile"
import Notifications from "./pages/Notifications"
import MyTasks from "./pages/MyTasks"
import CreateTask from "./pages/CreateTask"
import MyApplications from "./pages/MyApplications"
import Admin from "./pages/Admin"

function App() {
  const [currentUser, setCurrentUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [unreadNotifications, setUnreadNotifications] = useState(0)
  const glowCurrent = useRef({ x: window.innerWidth * 0.5, y: window.innerHeight * 0.35 })
  const glowTarget = useRef({ x: window.innerWidth * 0.5, y: window.innerHeight * 0.35 })
  const glowFrame = useRef(0)

  useEffect(() => {
    const animateGlow = () => {
      const current = glowCurrent.current
      const target = glowTarget.current

      current.x += (target.x - current.x) * 0.12
      current.y += (target.y - current.y) * 0.12
      document.documentElement.style.setProperty("--glow-x", `${current.x}px`)
      document.documentElement.style.setProperty("--glow-y", `${current.y}px`)

      if (Math.abs(target.x - current.x) + Math.abs(target.y - current.y) > 0.5) {
        glowFrame.current = window.requestAnimationFrame(animateGlow)
      } else {
        glowFrame.current = 0
      }
    }

    const handlePointerMove = (event) => {
      glowTarget.current = { x: event.clientX, y: event.clientY }
      if (!glowFrame.current) glowFrame.current = window.requestAnimationFrame(animateGlow)
    }

    window.addEventListener("pointermove", handlePointerMove, { passive: true })

    return () => {
      window.removeEventListener("pointermove", handlePointerMove)
      if (glowFrame.current) window.cancelAnimationFrame(glowFrame.current)
    }
  }, [])

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user)
      setProfile(null)
      setUnreadNotifications(0)
    })

    return unsubscribe
  }, [])

  useEffect(() => {
    if (!currentUser) return undefined

    const profileRef = ref(database, `users/${currentUser.uid}`)
    const unsubscribe = onValue(profileRef, (snapshot) => {
      const data = snapshot.val() || {}
      setProfile({ uid: currentUser.uid, email: currentUser.email, ...data })
      document.body.classList.toggle("dark-mode", data.theme === "dark")
    })

    return unsubscribe
  }, [currentUser])

  useEffect(() => {
    if (!currentUser) return undefined

    const onlineRef = ref(database, `users/${currentUser.uid}/online`)
    set(onlineRef, true)
    onDisconnect(onlineRef).set(false)

    return () => {
      set(onlineRef, false)
    }
  }, [currentUser])

  useEffect(() => {
    if (!currentUser) return undefined

    const notificationsRef = ref(database, `notifications/${currentUser.uid}`)
    const unsubscribe = onValue(notificationsRef, (snapshot) => {
      const data = snapshot.val() || {}
      setUnreadNotifications(Object.values(data).filter((item) => !item.read).length)
    })

    return unsubscribe
  }, [currentUser])

  const getNavLinkStyle = ({ isActive }) => ({
    color: "white",
    textDecoration: "none",
    fontSize: "15px",
    fontWeight: "700",
    padding: "10px 11px",
    borderRadius: "8px",
    background: isActive ? "rgba(37,99,235,0.95)" : "transparent",
    transition: "background 0.2s ease, transform 0.2s ease, color 0.2s ease"
  })

  const notificationStyle = ({ isActive }) => ({
    ...getNavLinkStyle({ isActive }),
    display: "flex",
    alignItems: "center",
    gap: "7px"
  })

  return (
    <BrowserRouter>
      <div className="liquid-gradient-background" aria-hidden="true">
        <div className="aurora-layer aurora-layer-one" />
        <div className="aurora-layer aurora-layer-two" />
        <div className="liquid-blob liquid-blob-one" />
        <div className="liquid-blob liquid-blob-two" />
        <div className="liquid-blob liquid-blob-three" />
        <div className="liquid-blob liquid-blob-four" />
        <div className="liquid-blob liquid-blob-five" />
        <div className="particle-layer particle-layer-one" />
        <div className="particle-layer particle-layer-two" />
        <div className="liquid-mouse-glow" />
      </div>

      <nav className="campusaid-navbar" style={{
        position: "sticky",
        top: "0",
        width: "100%",
        padding: "16px clamp(18px,4vw,40px)",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: "18px",
        background: "rgba(15,23,42,0.86)",
        color: "white",
        zIndex: "1000",
        boxSizing: "border-box",
        flexWrap: "wrap"
      }}>
        <Link to="/home" style={{ color: "white", textDecoration: "none" }}>
          <h1 style={{ fontSize: "28px", fontWeight: "bold", margin: "0" }}>CampusAid</h1>
        </Link>

        <div className="campusaid-navbar-links" style={{
          display: "flex",
          gap: "8px",
          alignItems: "center",
          flexWrap: "wrap",
          justifyContent: "flex-end"
        }}>
          <NavLink to="/home" style={getNavLinkStyle} className="campusaid-nav-link">Home</NavLink>
          <NavLink to="/tasks" style={getNavLinkStyle} className="campusaid-nav-link">Tasks</NavLink>
          <NavLink to="/create-task" style={getNavLinkStyle} className="campusaid-nav-link">Create Task</NavLink>
          <NavLink to="/my-applications" style={getNavLinkStyle} className="campusaid-nav-link">Applications</NavLink>
          <NavLink to="/messages" style={getNavLinkStyle} className="campusaid-nav-link">Messages</NavLink>
          {profile?.role === "admin" && (
            <NavLink to="/admin" style={getNavLinkStyle} className="campusaid-nav-link">Admin</NavLink>
          )}

          <NavLink to="/notifications" aria-label="Notifications" title="Notifications" style={notificationStyle} className="campusaid-nav-link">
            <span style={{ fontSize: "19px", lineHeight: 1 }}>&#128276;</span>
            <span>Notifications</span>
            <span style={{
              minWidth: "22px",
              height: "22px",
              borderRadius: "999px",
              background: "#2563EB",
              color: "white",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "12px",
              fontWeight: "bold",
              boxShadow: "0 0 0 2px rgba(255,255,255,0.12)"
            }}>
              {unreadNotifications}
            </span>
          </NavLink>

          <NavLink to="/profile" aria-label="Profile" title="Profile" className="campusaid-avatar-link" style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            textDecoration: "none",
            borderRadius: "50%",
            padding: "3px"
          }}>
            <LetterAvatar user={profile || currentUser} size={42} />
          </NavLink>
        </div>
      </nav>

      <Routes>
        <Route path="/" element={<Auth />} />
        <Route path="/home" element={<Home />} />
        <Route path="/tasks" element={<Tasks />} />
        <Route path="/create-task" element={<CreateTask />} />
        <Route path="/mytasks" element={<MyTasks />} />
        <Route path="/applications" element={<MyApplications />} />
        <Route path="/my-applications" element={<MyApplications />} />
        <Route path="/messages" element={<Messages />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/admin" element={<Admin />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
