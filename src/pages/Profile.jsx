import { useEffect, useState } from "react"
import { onAuthStateChanged, signOut } from "firebase/auth"
import { onValue, ref, update } from "firebase/database"
import { Link, useNavigate } from "react-router-dom"
import { auth, database } from "../firebase"

const avatarColors = ["#2563EB", "#0F766E", "#7C3AED", "#DB2777", "#EA580C", "#16A34A"]

const getDisplayName = (profile, user) => {
  return profile?.fullName || user?.displayName || profile?.username || user?.email || "User"
}

const getAvatarColor = (value = "") => {
  const total = value.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0)

  return avatarColors[total % avatarColors.length]
}

const formatDate = (value) => {
  if (!value) return "Not available"

  return new Date(value).toLocaleDateString([], {
    year: "numeric",
    month: "long",
    day: "numeric"
  })
}

function ProfileAvatar({ profile, user, size = 132 }) {
  const displayName = getDisplayName(profile, user)
  const photoURL = profile?.photoURL || user?.photoURL || ""
  const firstLetter = displayName.trim().charAt(0).toUpperCase() || "U"

  if (photoURL) {
    return (
      <img
        src={photoURL}
        alt={displayName}
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: "50%",
          objectFit: "cover",
          border: "5px solid white",
          boxShadow: "0 14px 32px rgba(15,23,42,0.18)"
        }}
      />
    )
  }

  return (
    <div style={{
      width: `${size}px`,
      height: `${size}px`,
      borderRadius: "50%",
      background: getAvatarColor(user?.uid || displayName),
      color: "white",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontSize: `${Math.round(size * 0.42)}px`,
      fontWeight: "bold",
      border: "5px solid white",
      boxShadow: "0 14px 32px rgba(15,23,42,0.18)"
    }}>
      {firstLetter}
    </div>
  )
}

function RatingSummary({ rating = 4.9, reviews = 12 }) {
  return (
    <div className="campusaid-dashboard-card campusaid-glass-card" style={{
      background: "white",
      borderRadius: "8px",
      padding: "28px",
      border: "1px solid #E2E8F0",
      boxShadow: "0 14px 34px rgba(15,23,42,0.07)"
    }}>
      <p style={{
        color: "#64748B",
        fontWeight: "bold",
        marginBottom: "10px"
      }}>
        Rating
      </p>
      <div style={{
        color: "#F59E0B",
        fontSize: "26px",
        letterSpacing: "0",
        marginBottom: "10px"
      }}>
        ★★★★★
      </div>
      <h2 style={{
        color: "#0F172A",
        fontSize: "32px",
        marginBottom: "6px"
      }}>
        Rating: {rating}
      </h2>
      <p style={{
        color: "#64748B"
      }}>
        Reviews: {reviews}
      </p>
    </div>
  )
}

function Profile() {
  const navigate = useNavigate()
  const [currentUser, setCurrentUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [messagesSent, setMessagesSent] = useState(0)
  const [totalApplications, setTotalApplications] = useState(0)
  const [averageRating, setAverageRating] = useState(0)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user)
      setProfile(null)
      setMessagesSent(0)
    })

    return unsubscribe
  }, [])

  useEffect(() => {
    if (!currentUser) return undefined

    const profileRef = ref(database, `users/${currentUser.uid}`)
    const unsubscribe = onValue(profileRef, (snapshot) => {
      setProfile(snapshot.val() || {})
    })

    return unsubscribe
  }, [currentUser])

  useEffect(() => {
    if (!currentUser) return undefined

    const applicationsRef = ref(database, "applications")
    const unsubscribe = onValue(applicationsRef, (snapshot) => {
      const data = snapshot.val() || {}
      setTotalApplications(Object.values(data).filter((app) => app.applicantId === currentUser.uid).length)
    })

    return unsubscribe
  }, [currentUser])

  useEffect(() => {
    if (!currentUser) return undefined

    const ratingsRef = ref(database, `ratings/${currentUser.uid}`)
    const unsubscribe = onValue(ratingsRef, (snapshot) => {
      const data = snapshot.val() || {}
      const ratings = Object.values(data).map((rating) => Number(rating.value)).filter(Boolean)
      const average = ratings.length
        ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length
        : 0
      setAverageRating(Number(average.toFixed(1)))
    })

    return unsubscribe
  }, [currentUser])

  useEffect(() => {
    if (!currentUser) return undefined

    const chatsRef = ref(database, "chats")
    const unsubscribe = onValue(chatsRef, (snapshot) => {
      const chats = snapshot.val()
      let count = 0

      if (chats) {
        Object.values(chats).forEach((chat) => {
          Object.values(chat.messages || {}).forEach((message) => {
            if (message.senderUid === currentUser.uid) count += 1
          })
        })
      }

      setMessagesSent(count)
    })

    return unsubscribe
  }, [currentUser])

  const handleLogout = async () => {
    await signOut(auth)
    navigate("/")
  }

  const toggleTheme = async () => {
    if (!currentUser) return
    const nextTheme = profile?.theme === "dark" ? "light" : "dark"
    await update(ref(database, `users/${currentUser.uid}`), { theme: nextTheme })
  }

  const resetAvatar = async () => {
    if (!currentUser) return
    await update(ref(database, `users/${currentUser.uid}`), {
      photoURL: "",
      avatarSeed: Date.now()
    })
  }

  if (!currentUser) {
    return (
      <main style={{
        minHeight: "100vh",
        background: "transparent",
        padding: "150px 24px 80px"
      }}>
        <section className="campusaid-glass-card" style={{
          maxWidth: "680px",
          margin: "0 auto",
          background: "white",
          borderRadius: "8px",
          padding: "40px",
          textAlign: "center",
          boxShadow: "0 18px 45px rgba(15,23,42,0.08)"
        }}>
          <h1 style={{
            color: "#0F172A",
            fontSize: "34px",
            marginBottom: "12px"
          }}>
            Profile unavailable
          </h1>
          <p style={{
            color: "#64748B",
            marginBottom: "24px"
          }}>
            Please log in to view your CampusAid profile.
          </p>
          <button
            onClick={() => navigate("/")}
            style={{
              border: "none",
              borderRadius: "8px",
              background: "#2563EB",
              color: "white",
              padding: "14px 22px",
              fontWeight: "bold",
              cursor: "pointer"
            }}
          >
            Go to Login
          </button>
        </section>
      </main>
    )
  }

  const displayName = getDisplayName(profile, currentUser)
  const username = profile?.username || "Not set"
  const joinDate = profile?.joinDate || currentUser.metadata?.creationTime
  const tasksCompleted = profile?.tasksCompleted || 10
  const rating = averageRating || profile?.rating || 4.9
  const reviews = profile?.reviews || 12
  const stats = [
    { label: "Tasks Posted", value: profile?.tasksPosted || 3 },
    { label: "Tasks Completed", value: tasksCompleted },
    { label: "Rating", value: rating },
    { label: "Messages Sent", value: messagesSent },
    { label: "Total Applications", value: totalApplications }
  ]
  const badges = [
    { icon: "🎓", label: profile?.role === "employer" ? "Employer" : "Student" },
    { icon: "⭐", label: "Top Helper" },
    { icon: "🏆", label: "10 Tasks Completed" }
  ]
  const activities = [
    "Completed Calculus tutoring",
    "Helped with Presentation Design",
    "Received 5-star review",
    "Accepted a new task"
  ]

  return (
    <main style={{
      minHeight: "100vh",
      background: "transparent",
      padding: "130px 24px 80px"
    }}>
      <section style={{
        maxWidth: "1180px",
        margin: "0 auto"
      }}>
        <div style={{
          background: "linear-gradient(135deg,#0F172A,#2563EB)",
          borderRadius: "8px",
          padding: "44px",
          color: "white",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "28px",
          flexWrap: "wrap"
        }}>
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: "28px",
            flexWrap: "wrap"
          }}>
            <ProfileAvatar profile={profile} user={currentUser} />

            <div>
              <p style={{
                color: "#BFDBFE",
                fontWeight: "bold",
                marginBottom: "8px"
              }}>
                CampusAid Profile
              </p>
              <h1 style={{
                fontSize: "42px",
                marginBottom: "10px"
              }}>
                {displayName}
              </h1>
              <p style={{
                color: "#DBEAFE",
                fontSize: "18px"
              }}>
                {profile?.role || "CampusAid user"}
              </p>
            </div>
          </div>

          <div style={{
            display: "flex",
            gap: "12px",
            flexWrap: "wrap"
          }}>
            <button className="campusaid-action-button" style={{
              border: "1px solid rgba(255,255,255,0.35)",
              borderRadius: "8px",
              background: "rgba(255,255,255,0.12)",
              color: "white",
              padding: "13px 18px",
              fontWeight: "bold",
              cursor: "pointer"
            }}>
              Edit Profile
            </button>
            <button onClick={resetAvatar} className="campusaid-action-button" style={{
              border: "none",
              borderRadius: "8px",
              background: "white",
              color: "#2563EB",
              padding: "13px 18px",
              fontWeight: "bold",
              cursor: "pointer"
            }}>
              Upload Profile Photo
            </button>
            <button onClick={toggleTheme} className="campusaid-action-button" style={{
              border: "1px solid rgba(255,255,255,0.35)",
              borderRadius: "8px",
              background: "rgba(255,255,255,0.12)",
              color: "white",
              padding: "13px 18px",
              fontWeight: "bold",
              cursor: "pointer"
            }}>
              {profile?.theme === "dark" ? "Light Mode" : "Dark Mode"}
            </button>
          </div>
        </div>

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))",
          gap: "18px",
          marginTop: "24px"
        }}>
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="campusaid-dashboard-card"
              style={{
                background: "white",
                borderRadius: "8px",
                padding: "24px",
                boxShadow: "0 14px 34px rgba(15,23,42,0.07)",
                border: "1px solid #E2E8F0"
              }}
            >
              <p style={{
                color: "#64748B",
                fontSize: "14px",
                fontWeight: "bold",
                marginBottom: "10px"
              }}>
                {stat.label}
              </p>
              <h2 style={{
                color: "#0F172A",
                fontSize: "34px"
              }}>
                {stat.value}
              </h2>
            </div>
          ))}
        </div>

        <div
          className="profile-content-grid"
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0,2fr) minmax(300px,1fr)",
            gap: "24px",
            marginTop: "24px"
          }}
        >
          <section className="campusaid-glass-card" style={{
            background: "white",
            borderRadius: "8px",
            padding: "32px",
            boxShadow: "0 14px 34px rgba(15,23,42,0.07)",
            border: "1px solid #E2E8F0"
          }}>
            <h2 style={{
              color: "#0F172A",
              fontSize: "28px",
              marginBottom: "24px"
            }}>
              Account Details
            </h2>

            {[
              ["Full Name", displayName],
              ["Username", username],
              ["Email", profile?.email || currentUser.email],
              ["Role", profile?.role || "Not set"],
              ["Join Date", formatDate(joinDate)],
              ["Tasks Completed", tasksCompleted],
              ["Rating", `⭐ ${rating}`],
              ["Total Applications", totalApplications]
            ].map(([label, value]) => (
              <div
                key={label}
                className="profile-detail-row"
                style={{
                  display: "grid",
                  gridTemplateColumns: "170px minmax(0,1fr)",
                  gap: "16px",
                  padding: "18px 0",
                  borderBottom: "1px solid #E2E8F0"
                }}
              >
                <span style={{
                  color: "#64748B",
                  fontWeight: "bold"
                }}>
                  {label}
                </span>
                <span style={{
                  color: "#0F172A",
                  wordBreak: "break-word"
                }}>
                  {value}
                </span>
              </div>
            ))}
          </section>

          <aside style={{
            display: "grid",
            gap: "24px"
          }}>
            <RatingSummary rating={rating} reviews={reviews} />

            <section className="campusaid-glass-card" style={{
              background: "white",
              borderRadius: "8px",
              padding: "28px",
              border: "1px solid #E2E8F0",
              boxShadow: "0 14px 34px rgba(15,23,42,0.07)"
            }}>
              <h2 style={{
                color: "#0F172A",
                fontSize: "24px",
                marginBottom: "18px"
              }}>
                Trust Score
              </h2>
              <div style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "16px",
                marginBottom: "16px"
              }}>
                <span style={{
                  color: "#64748B",
                  fontWeight: "bold"
                }}>
                  Trust Score
                </span>
                <strong style={{
                  color: "#2563EB",
                  fontSize: "28px"
                }}>
                  95%
                </strong>
              </div>
              <div style={{
                height: "10px",
                borderRadius: "999px",
                background: "#E2E8F0",
                overflow: "hidden",
                marginBottom: "18px"
              }}>
                <div style={{
                  width: "95%",
                  height: "100%",
                  background: "#2563EB"
                }} />
              </div>
              <span style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                borderRadius: "999px",
                padding: "9px 12px",
                background: currentUser.emailVerified ? "#DCFCE7" : "#FEF3C7",
                color: currentUser.emailVerified ? "#166534" : "#92400E",
                fontWeight: "bold"
              }}>
                Verified Email {currentUser.emailVerified ? "✅" : "Pending"}
              </span>
            </section>
          </aside>
        </div>

        <div
          className="profile-content-grid"
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)",
            gap: "24px",
            marginTop: "24px"
          }}
        >
          <section className="campusaid-glass-card" style={{
            background: "white",
            borderRadius: "8px",
            padding: "32px",
            boxShadow: "0 14px 34px rgba(15,23,42,0.07)",
            border: "1px solid #E2E8F0"
          }}>
            <h2 style={{
              color: "#0F172A",
              fontSize: "26px",
              marginBottom: "20px"
            }}>
              Badges
            </h2>
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))",
              gap: "14px"
            }}>
              {badges.map((badge) => (
                <div
                  key={badge.label}
                  className="campusaid-dashboard-card"
                  style={{
                    border: "1px solid #E2E8F0",
                    borderRadius: "8px",
                    padding: "18px",
                    background: "#F8FAFC"
                  }}
                >
                  <div style={{
                    fontSize: "28px",
                    marginBottom: "10px"
                  }}>
                    {badge.icon}
                  </div>
                  <strong style={{
                    color: "#0F172A"
                  }}>
                    {badge.label}
                  </strong>
                </div>
              ))}
            </div>
          </section>

          <section className="campusaid-glass-card" style={{
            background: "white",
            borderRadius: "8px",
            padding: "32px",
            boxShadow: "0 14px 34px rgba(15,23,42,0.07)",
            border: "1px solid #E2E8F0"
          }}>
            <h2 style={{
              color: "#0F172A",
              fontSize: "26px",
              marginBottom: "20px"
            }}>
              Recent Activity
            </h2>
            <div style={{
              display: "grid",
              gap: "16px"
            }}>
              {activities.map((activity) => (
                <div
                  key={activity}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "16px minmax(0,1fr)",
                    gap: "14px",
                    alignItems: "start"
                  }}
                >
                  <span style={{
                    width: "12px",
                    height: "12px",
                    borderRadius: "50%",
                    background: "#2563EB",
                    marginTop: "5px",
                    boxShadow: "0 0 0 5px #DBEAFE"
                  }} />
                  <p style={{
                    color: "#334155",
                    lineHeight: "1.6"
                  }}>
                    {activity}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>

        <section className="campusaid-glass-card" style={{
          background: "white",
          borderRadius: "8px",
          padding: "32px",
          boxShadow: "0 14px 34px rgba(15,23,42,0.07)",
          border: "1px solid #E2E8F0",
          marginTop: "24px"
        }}>
          <h2 style={{
            color: "#0F172A",
            fontSize: "24px",
            marginBottom: "14px"
          }}>
            Profile Actions
          </h2>
          <p style={{
            color: "#64748B",
            lineHeight: "1.7",
            marginBottom: "24px"
          }}>
            Manage your public details, task dashboard, and CampusAid account access.
          </p>
          <div style={{
            display: "flex",
            gap: "12px",
            flexWrap: "wrap"
          }}>
            <Link
              to="/mytasks"
              className="campusaid-action-button"
              style={{
                border: "none",
                borderRadius: "8px",
                background: "#2563EB",
                color: "white",
                padding: "15px 18px",
                fontWeight: "bold",
                cursor: "pointer",
                textDecoration: "none"
              }}
            >
              View My Tasks
            </Link>
            <button
              onClick={handleLogout}
              className="campusaid-action-button"
              style={{
                border: "none",
                borderRadius: "8px",
                background: "#0F172A",
                color: "white",
                padding: "15px 18px",
                fontWeight: "bold",
                cursor: "pointer"
              }}
            >
              Logout
            </button>
          </div>
        </section>
      </section>
    </main>
  )
}

export default Profile
