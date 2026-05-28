import { useState } from "react"

import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendEmailVerification
} from "firebase/auth"

import app from "../firebase"
import { ref, set } from "firebase/database"
import { database } from "../firebase"
import { useNavigate } from "react-router-dom"

const auth = getAuth(app)

function Auth() {
  const navigate = useNavigate()
  const [mode, setMode] = useState("login")
  const [email, setEmail] = useState("")
  const [fullName, setFullName] = useState("")
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [role, setRole] = useState("student")
  const [user, setUser] = useState(null)

  const register = async () => {
    try {
      const userCredential =
        await createUserWithEmailAndPassword(
          auth,
          email,
          password
        )

      setUser(userCredential.user)

      await sendEmailVerification(userCredential.user)

      await set(
        ref(database, "users/" + userCredential.user.uid),
        {
          fullName: fullName,
          username: username,
          email: email,
          role: role,
          photoURL: userCredential.user.photoURL || "",
          joinDate: new Date().toISOString()
        }
      )

      console.log("USER SAVED")

      alert("Verification email sent!")
      setMode("login")
    } catch (error) {
      alert(error.message)
    }
  }

  const login = async () => {
    try {
      const userCredential =
        await signInWithEmailAndPassword(
          auth,
          email,
          password
        )

      setUser(userCredential.user)

      alert("Login successful!")

      navigate("/home")
    } catch (error) {
      alert(error.message)
    }
  }

  const logout = async () => {
    await signOut(auth)
    setUser(null)
    alert("Logged out!")
    navigate("/")
  }

  const inputStyle = {
    width: "100%",
    padding: "18px",
    marginBottom: "18px",
    border: "1px solid #E2E8F0",
    borderRadius: "16px",
    background: "#F8FAFC",
    fontSize: "16px",
    outline: "none"
  }

  const primaryButtonStyle = {
    width: "100%",
    padding: "18px",
    border: "none",
    borderRadius: "16px",
    background: "#2563EB",
    color: "white",
    fontWeight: "bold",
    fontSize: "16px",
    cursor: "pointer",
    boxShadow: "0 14px 28px rgba(37,99,235,0.22)"
  }

  const switchMode = (nextMode) => {
    setMode(nextMode)
    setPassword("")
  }

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(135deg,rgba(15,23,42,0.82),rgba(37,99,235,0.48),rgba(56,189,248,0.32))",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      padding: "110px 20px 40px"
    }}>
      <div className="auth-card" style={{
        background: "rgba(255,255,255,0.88)",
        padding: "clamp(28px,5vw,48px)",
        borderRadius: "24px",
        width: "440px",
        maxWidth: "100%",
        boxShadow: "0 24px 70px rgba(15,23,42,0.22)",
        border: "1px solid rgba(255,255,255,0.7)",
        backdropFilter: "blur(18px)"
      }}>
        <div style={{
          textAlign: "center",
          marginBottom: "32px"
        }}>
          <p style={{
            color: "#2563EB",
            fontWeight: "bold",
            marginBottom: "10px"
          }}>
            CampusAid
          </p>
          <h1 style={{
            marginBottom: "10px",
            color: "#0F172A",
            fontSize: "34px"
          }}>
            {mode === "login" ? "Welcome back" : "Create your account"}
          </h1>
          <p style={{
            color: "#64748B",
            lineHeight: "1.6"
          }}>
            {mode === "login"
              ? "Log in to continue helping and collaborating on campus."
              : "Join CampusAid to post tasks, help students, and collaborate."}
          </p>
        </div>

        <div className="auth-form-panel" key={mode}>
          {mode === "register" && (
            <>
              <input
                type="text"
                placeholder="Full Name"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                style={inputStyle}
              />

              <input
                type="text"
                placeholder="Username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                style={inputStyle}
              />
            </>
          )}

          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            style={inputStyle}
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            style={inputStyle}
          />

          {mode === "register" && (
            <select
              value={role}
              onChange={(event) => setRole(event.target.value)}
              style={inputStyle}
            >
              <option value="student">Student</option>
              <option value="helper">Helper</option>
            </select>
          )}

          <button
            onClick={mode === "login" ? login : register}
            style={primaryButtonStyle}
          >
            {mode === "login" ? "Login" : "Register"}
          </button>
        </div>

        <p style={{
          marginTop: "24px",
          textAlign: "center",
          color: "#64748B"
        }}>
          {mode === "login" ? "Don't have an account? " : "Already have an account? "}
          <button
            type="button"
            onClick={() => switchMode(mode === "login" ? "register" : "login")}
            style={{
              border: "none",
              background: "transparent",
              color: "#2563EB",
              fontWeight: "bold",
              cursor: "pointer",
              padding: "0",
              fontSize: "16px"
            }}
          >
            {mode === "login" ? "Register" : "Login"}
          </button>
        </p>

        {user && (
          <div style={{
            marginTop: "24px",
            display: "grid",
            gap: "12px"
          }}>
            <p style={{
              textAlign: "center",
              color: "#16A34A",
              fontWeight: "bold"
            }}>
              Logged in as:
              <br />
              {user.email}
            </p>

            <button
              onClick={logout}
              style={{
                width: "100%",
                padding: "14px",
                border: "none",
                borderRadius: "14px",
                background: "#EF4444",
                color: "white",
                fontWeight: "bold",
                cursor: "pointer"
              }}
            >
              Logout
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default Auth
