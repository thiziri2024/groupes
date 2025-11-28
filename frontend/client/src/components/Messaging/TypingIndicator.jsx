// components/TypingIndicator.jsx
export default function TypingIndicator({
  typingUsers,
  participants,
  currentUserId,
}) {
  if (!typingUsers || !typingUsers.length) return null;

  console.log(
    "🔔 TypingIndicator - Utilisateurs en train d'écrire:",
    typingUsers
  );
  console.log("🔔 TypingIndicator - Participants:", participants);

  // Obtenir les noms des utilisateurs qui tapent
  const getTypingUserNames = () => {
    return typingUsers.map((userId) => {
      // Trouver l'utilisateur dans les participants
      const user = participants.find((p) => p._id === userId);
      if (user) {
        return user.prénom || user.nom || "Quelqu'un";
      }
      return "Quelqu'un";
    });
  };

  const typingUserNames = getTypingUserNames();

  if (typingUserNames.length === 0) return null;

  return (
    <div className="flex items-center space-x-2 text-sm text-gray-500 italic px-4 py-2">
      <div className="flex space-x-1">
        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
        <div
          className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
          style={{ animationDelay: "0.1s" }}
        ></div>
        <div
          className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
          style={{ animationDelay: "0.2s" }}
        ></div>
      </div>
      <span className="animate-pulse">
        {typingUserNames.join(", ")}{" "}
        {typingUserNames.length === 1 ? "est" : "sont"} en train d'écrire...
      </span>
    </div>
  );
}
