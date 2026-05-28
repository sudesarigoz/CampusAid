import { useEffect, useMemo, useState } from "react"
import { onAuthStateChanged } from "firebase/auth"
import { onValue, push, ref, serverTimestamp } from "firebase/database"
import { auth, database } from "../firebase"
import { createNotification } from "../utils/notifications"

const createChatId = (firstUid, secondUid) => {
  return [firstUid, secondUid].sort().join("_")
}

const formatMessageTime = (createdAt) => {
  if (!createdAt) return ""

  return new Date(createdAt).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit"
  })
}

const avatarColors = ["#2563EB", "#0F766E", "#7C3AED", "#DB2777", "#EA580C", "#16A34A"]

const getDisplayName = (user) => {
  return user?.fullName || user?.username || user?.email || "User"
}

const getAvatarColor = (uid = "") => {
  const total = uid.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0)

  return avatarColors[total % avatarColors.length]
}

function UserAvatar({ user, size = 60 }) {
  const displayName = getDisplayName(user)
  const firstLetter = displayName.trim().charAt(0).toUpperCase() || "U"

  if (user?.photoURL) {
    return (
      <img
        src={user.photoURL}
        alt={displayName}
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: "50%",
          objectFit: "cover"
        }}
      />
    )
  }

  return (
    <div
      aria-label={displayName}
      style={{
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
        flexShrink: 0
      }}
    >
      {firstLetter}
    </div>
  )
}

function Messages() {
  const [currentUser, setCurrentUser] = useState(null)
  const [users, setUsers] = useState([])
  const [selectedUser, setSelectedUser] = useState(null)
  const [message, setMessage] = useState("")
  const [messages, setMessages] = useState([])
  const [searchTerm, setSearchTerm] = useState("")

  const chatId = useMemo(() => {
    if (!currentUser || !selectedUser) return null

    return createChatId(currentUser.uid, selectedUser.uid)
  }, [currentUser, selectedUser])

  const filteredUsers = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase()

    if (!normalizedSearch) return users

    return users.filter((user) => {
      return [user.fullName, user.username, user.role]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(normalizedSearch))
    })
  }, [searchTerm, users])

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user)
      setSelectedUser(null)
      setMessages([])
    })

    return unsubscribe
  }, [])

  useEffect(() => {
    if (!currentUser) {
      setUsers([])
      return undefined
    }

    const usersRef = ref(database, "users")

    const unsubscribe = onValue(usersRef, (snapshot) => {
      const data = snapshot.val()

      if (!data) {
        setUsers([])
        return
      }

      const loadedUsers = Object.entries(data)
        .map(([uid, user]) => ({
          uid,
          ...user
        }))
        .filter((user) => user.uid !== currentUser.uid)

      setUsers(loadedUsers)
    })

    return unsubscribe
  }, [currentUser])

  useEffect(() => {
    if (selectedUser || users.length === 0) return

    setSelectedUser(users[0])
  }, [selectedUser, users])

  useEffect(() => {
    if (!chatId) {
      setMessages([])
      return undefined
    }

    const messagesRef = ref(database, `chats/${chatId}/messages`)

    const unsubscribe = onValue(messagesRef, (snapshot) => {
      const data = snapshot.val()

      if (!data) {
        setMessages([])
        return
      }

      const loadedMessages = Object.entries(data)
        .map(([id, msg]) => ({
          id,
          ...msg
        }))
        .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0))

      setMessages(loadedMessages)
    })

    return unsubscribe
  }, [chatId])

  const sendMessage = async () => {
    const trimmedMessage = message.trim()

    if (!trimmedMessage || !currentUser || !selectedUser || !chatId) return

    const messagesRef = ref(database, `chats/${chatId}/messages`)

    await push(messagesRef, {
      text: trimmedMessage,
      senderUid: currentUser.uid,
      receiverUid: selectedUser.uid,
      createdAt: serverTimestamp()
    })

    await createNotification(selectedUser.uid, {
      type: "new_message",
      title: "New message",
      message: `New message received from ${currentUser.email}.`
    })

    setMessage("")
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    sendMessage()
  }

  return (
    <div className="campusaid-messages-shell" style={{
      height: "100vh",
      display: "flex",
      background: "rgba(248,250,252,0.76)",
      paddingTop: "85px"
    }}>
      <div className="campusaid-chat-panel" style={{
        width: "350px",
        background: "white",
        borderRight: "1px solid #E2E8F0",
        display: "flex",
        flexDirection: "column"
      }}>
        <div style={{
          padding: "30px"
        }}>
          <h1 style={{
            fontSize: "34px",
            color: "#0F172A",
            marginBottom: "25px"
          }}>
            Messages
          </h1>

          <input
            type="text"
            placeholder="Search by name, username, or role..."
            value={searchTerm}
            onChange={(event) => {
              setSearchTerm(event.target.value)
            }}
            style={{
              width: "100%",
              padding: "16px",
              border: "none",
              borderRadius: "16px",
              background: "#F1F5F9",
              outline: "none",
              fontSize: "16px"
            }}
          />
        </div>

        <div style={{
          flex: "1",
          overflowY: "auto",
          padding: "0 20px 20px 20px"
        }}>
          {!currentUser && (
            <p style={{
              color: "#64748B",
              padding: "18px"
            }}>
              Please log in to view messages.
            </p>
          )}

          {currentUser && users.length === 0 && (
            <p style={{
              color: "#64748B",
              padding: "18px"
            }}>
              No other users found.
            </p>
          )}

          {currentUser && users.length > 0 && filteredUsers.length === 0 && (
            <p style={{
              color: "#64748B",
              padding: "18px"
            }}>
              No users match your search.
            </p>
          )}

          {filteredUsers.map((user) => (
            <button
              className="campusaid-chat-user"
              key={user.uid}
              onClick={() => {
                setSelectedUser(user)
              }}
              style={{
                width: "100%",
                display: "flex",
                alignItems: "center",
                gap: "15px",
                padding: "18px",
                border: "none",
                borderRadius: "20px",
                marginBottom: "15px",
                cursor: "pointer",
                background: selectedUser?.uid === user.uid ? "#DBEAFE" : "white",
                textAlign: "left",
                transition: "0.3s"
              }}
            >
              <div style={{
                position: "relative"
              }}>
                <UserAvatar user={user} />

                {user.online && (
                  <div style={{
                    width: "14px",
                    height: "14px",
                    background: "#22C55E",
                    borderRadius: "50%",
                    position: "absolute",
                    right: "3px",
                    bottom: "3px",
                    border: "2px solid white"
                  }} />
                )}
              </div>

              <div style={{
                flex: "1",
                minWidth: 0
              }}>
                <div style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "6px"
                }}>
                  <h3 style={{
                    color: "#0F172A",
                    fontSize: "18px",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap"
                  }}>
                    {getDisplayName(user)}
                  </h3>
                </div>

                <p style={{
                  color: "#666",
                  fontSize: "14px"
                }}>
                  {user.online ? "Online" : "Offline"} · {user.role || "CampusAid user"}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="campusaid-chat-main" style={{
        flex: "1",
        display: "flex",
        flexDirection: "column"
      }}>
        <div className="campusaid-chat-header" style={{
          background: "white",
          padding: "22px 35px",
          display: "flex",
          alignItems: "center",
          gap: "18px",
          borderBottom: "1px solid #E2E8F0"
        }}>
          {selectedUser ? (
            <>
              <div style={{
                position: "relative"
              }}>
                <UserAvatar user={selectedUser} size={58} />

                {selectedUser.online && (
                  <div style={{
                    width: "14px",
                    height: "14px",
                    background: "#22C55E",
                    borderRadius: "50%",
                    position: "absolute",
                    right: "2px",
                    bottom: "2px",
                    border: "2px solid white"
                  }} />
                )}
              </div>

              <div>
                <h2 style={{
                  color: "#0F172A"
                }}>
                  {getDisplayName(selectedUser)}
                </h2>

                <p style={{
                  color: "#666"
                }}>
                  {selectedUser.online ? "Online" : "Offline"} {selectedUser.role ? `· ${selectedUser.role}` : ""}
                </p>
              </div>
            </>
          ) : (
            <div>
              <h2 style={{
                color: "#0F172A"
              }}>
                Select a user
              </h2>

              <p style={{
                color: "#666"
              }}>
                Choose someone from the list to start a private chat.
              </p>
            </div>
          )}
        </div>

        <div style={{
          flex: "1",
          overflowY: "auto",
          padding: "40px",
          display: "flex",
          flexDirection: "column",
          gap: "20px"
        }}>
          {selectedUser && messages.length === 0 && (
            <p style={{
              color: "#64748B",
              textAlign: "center",
              marginTop: "40px"
            }}>
              No messages yet.
            </p>
          )}

          {messages.map((msg) => {
            const isCurrentUserMessage = msg.senderUid === currentUser?.uid

            return (
              <div
                key={msg.id}
                className="campusaid-message-row"
                style={{
                  display: "flex",
                  justifyContent: isCurrentUserMessage ? "flex-end" : "flex-start"
                }}
              >
                <div className={isCurrentUserMessage ? "campusaid-message-bubble campusaid-message-bubble-own" : "campusaid-message-bubble campusaid-message-bubble-other"} style={{
                  maxWidth: "420px",
                  background: isCurrentUserMessage ? "#2563EB" : "white",
                  color: isCurrentUserMessage ? "white" : "#0F172A",
                  padding: "18px 22px",
                  borderRadius: "22px",
                  boxShadow: isCurrentUserMessage ? "none" : "0 5px 15px rgba(0,0,0,0.05)"
                }}>
                  <p style={{
                    marginBottom: "10px",
                    lineHeight: "1.6",
                    whiteSpace: "pre-wrap",
                    wordBreak: "break-word"
                  }}>
                    {msg.text}
                  </p>

                  <span style={{
                    fontSize: "12px",
                    opacity: "0.7"
                  }}>
                    {formatMessageTime(msg.createdAt)}
                  </span>
                </div>
              </div>
            )
          })}
        </div>

        <form
          className="campusaid-chat-composer"
          onSubmit={handleSubmit}
          style={{
            background: "white",
            padding: "25px",
            borderTop: "1px solid #E2E8F0",
            display: "flex",
            gap: "20px"
          }}
        >
          <input
            type="text"
            placeholder={selectedUser ? "Type a message..." : "Select a user to message"}
            value={message}
            disabled={!currentUser || !selectedUser}
            onChange={(event) => {
              setMessage(event.target.value)
            }}
            style={{
              flex: "1",
              padding: "18px",
              border: "none",
              borderRadius: "18px",
              background: "#F1F5F9",
              outline: "none",
              fontSize: "16px"
            }}
          />

          <button
            className="campusaid-action-button"
            type="submit"
            disabled={!currentUser || !selectedUser || message.trim() === ""}
            style={{
              padding: "18px 30px",
              border: "none",
              borderRadius: "18px",
              background: !currentUser || !selectedUser || message.trim() === "" ? "#94A3B8" : "#2563EB",
              color: "white",
              fontWeight: "bold",
              cursor: !currentUser || !selectedUser || message.trim() === "" ? "not-allowed" : "pointer"
            }}
          >
            Send
          </button>
        </form>
      </div>
    </div>
  )
}

export default Messages
