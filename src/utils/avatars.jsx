export const avatarColors = ["#2563EB", "#38BDF8", "#7C3AED", "#0F766E", "#DB2777", "#EA580C"]

export const getDisplayName = (user) => {
  return user?.fullName || user?.displayName || user?.username || user?.email || "User"
}

export const getAvatarColor = (value = "") => {
  const total = value.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0)

  return avatarColors[total % avatarColors.length]
}

export function LetterAvatar({ user, name, size = 48 }) {
  const displayName = name || getDisplayName(user)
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
      flexShrink: 0
    }}>
      {firstLetter}
    </div>
  )
}
